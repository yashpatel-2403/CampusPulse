const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { getIO } = require('../sockets/socket');
const { validatePin } = require('../services/campus');
const { complaintQuery } = require('../services/complaintQuery');
const { writeWithImage, removeImage, deleteComplaint } = require('../services/complaintFiles');
const { badRequest, sendError } = require('../utils/http');

function complaintFields(body, partial = false) {
  const fields = {};
  for (const key of ['title', 'description', 'building', 'category']) {
    const value = body[key];
    if (partial && value === undefined) continue;
    if (typeof value !== 'string' || !value.trim()) throw badRequest('Invalid or missing ' + key);
    fields[key] = value.trim();
    const { maxlength } = Complaint.schema.path(key).options;
    if (maxlength && fields[key].length > maxlength) throw badRequest(key + ' exceeds ' + maxlength + ' characters');
  }
  if (fields.building === 'Unknown') throw badRequest('A valid building is required');
  if (fields.category && !Complaint.schema.path('category').enumValues.includes(fields.category)) {
    throw badRequest('Invalid category');
  }
  return fields;
}

// The authenticated owner is already loaded. Avoid another lookup after the write.
function withSubmitter(complaint, { _id, name, email, department }) {
  return { ...complaint.toObject(), submittedBy: { _id, name, email, department } };
}

exports.createComplaint = async (req, res) => {
  try {
    const fields = complaintFields(req.body);
    const coordinates = await validatePin(req.body.lat, req.body.lng);
    const saved = await writeWithImage(req.file, image => Complaint.create({
      ...fields, coordinates, ...image, submittedBy: req.user._id,
    }));
    const complaint = withSubmitter(saved, req.user);

    try {
      const admins = await User.find({ role: 'admin' }).select('_id');
      if (admins.length) {
        await Notification.insertMany(admins.map((admin) => ({
          recipient: admin._id,
          message: `New complaint: "${complaint.title}" from ${req.user.name}`,
          complaintId: complaint._id,
          type: 'new_complaint',
        })));
        getIO().to('admins').emit('new_complaint', { complaint });
      }
    } catch (notificationError) {
      console.error('Notification error (non-fatal):', notificationError.message);
    }

    res.status(201).json({ success: true, complaint });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getMyComplaints = async (req, res) => {
  try {
    const { filter, page, limit, sort } = complaintQuery(req.query);
    filter.submittedBy = req.user._id;
    const [total, complaints, statusCounts] = await Promise.all([
      Complaint.countDocuments(filter),
      Complaint.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('submittedBy', 'name department'),
      Complaint.aggregate([
        { $match: { submittedBy: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);
    const stats = statusCounts.reduce((acc, item) => {
      acc.total += item.count;
      if (item._id === 'Pending') acc.pending = item.count;
      if (item._id === 'In Progress') acc.inProgress = item.count;
      if (item._id === 'Resolved') acc.resolved = item.count;
      return acc;
    }, { total: 0, pending: 0, inProgress: 0, resolved: 0 });

    res.json({ success: true, complaints, total, pages: Math.ceil(total / limit), stats });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('submittedBy', 'name email department')
      .populate('assignedAdmin', 'name email')
      .populate('comments.author', 'name role');
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
    if (req.user.role !== 'admin' && complaint.submittedBy?._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    res.json({ success: true, complaint });
  } catch (err) {
    sendError(res, err);
  }
};

function checkPending(complaint, userId) {
  if (!complaint) throw Object.assign(new Error('Complaint not found'), { status: 404 });
  if (!complaint.submittedBy?.equals(userId)) throw Object.assign(new Error('Not authorized'), { status: 403 });
  if (complaint.status !== 'Pending') throw badRequest('Only pending complaints can be edited or deleted');
}

exports.updateComplaint = async (req, res) => {
  try {
    const current = await Complaint.findById(req.params.id).select('submittedBy status coordinates imagePublicId');
    checkPending(current, req.user._id);

    const fields = complaintFields(req.body, true);
    const { lat, lng } = req.body;
    if (lat !== undefined || lng !== undefined) {
      fields.coordinates = await validatePin(lat, lng, current.coordinates);
    }

    // Recheck ownership and status at write time, including after a slow upload.
    const filter = { _id: current._id, submittedBy: req.user._id, status: 'Pending' };
    if (req.body.removeImage !== undefined && !['string', 'boolean'].includes(typeof req.body.removeImage)) {
      throw badRequest('Invalid removeImage value');
    }
    const clearImage = !req.file && String(req.body.removeImage).toLowerCase() === 'true';
    if (req.file || clearImage) {
      filter.imagePublicId = current.imagePublicId || { $in: ['', null] };
    }
    if (clearImage) Object.assign(fields, { imageUrl: '', imagePublicId: '' });

    const saved = await writeWithImage(req.file, image => Complaint.findOneAndUpdate(
      filter, { $set: { ...fields, ...image } }, { new: true, runValidators: true }
    ));
    if (!saved) {
      return res.status(409).json({ success: false, message: 'Complaint changed. Refresh and try again.' });
    }
    if ((req.file || clearImage) && current.imagePublicId !== saved.imagePublicId) {
      await removeImage(current.imagePublicId);
    }
    res.json({ success: true, complaint: withSubmitter(saved, req.user) });
  } catch (err) {
    sendError(res, err);
  }
};

exports.deleteComplaint = async (req, res) => {
  try {
    const deleted = await deleteComplaint({ _id: req.params.id, submittedBy: req.user._id, status: 'Pending' });
    if (!deleted) {
      const current = await Complaint.findById(req.params.id).select('submittedBy status');
      checkPending(current, req.user._id);
      return res.status(409).json({ success: false, message: 'Complaint changed. Refresh and try again.' });
    }
    res.json({ success: true, message: 'Complaint deleted' });
  } catch (err) {
    sendError(res, err);
  }
};

exports.addComment = async (req, res) => {
  try {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ success: false, message: 'Comment text is required' });
    if (text.length > 500) return res.status(400).json({ success: false, message: 'Comment cannot exceed 500 characters' });

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
    if (req.user.role !== 'admin' && complaint.submittedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    complaint.comments.push({ author: req.user._id, text });
    await complaint.save();
    await complaint.populate('comments.author', 'name role');
    res.json({ success: true, comments: complaint.comments });
  } catch (err) {
    sendError(res, err);
  }
};
