const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { getIO } = require('../sockets/socket');
const { deleteComplaint } = require('../services/complaintFiles');
const { complaintQuery } = require('../services/complaintQuery');
const { isValidObjectId } = require('../utils/validation');
const { sendError } = require('../utils/http');

exports.getAllComplaints = async (req, res) => {
  try {
    const { filter, page, limit, sort } = complaintQuery(req.query, { admin: true });
    const total = await Complaint.countDocuments(filter);
    const complaints = await Complaint.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('submittedBy', 'name email department')
      .populate('assignedAdmin', 'name email');

    res.json({ success: true, complaints, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getStats = async (req, res) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const activeEmergency = { priority: 'Emergency', status: { $ne: 'Resolved' } };
    const breakdown = field => [
      { $group: { _id: field, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ];
    const latest = (filter, sort) => Complaint.find(filter).sort(sort).limit(5).populate('submittedBy', 'name department');

    // Compute all chart counts from the same pass over the collection.
    const [[charts], recentComplaints, recentlyResolved, emergencyComplaints] = await Promise.all([
      Complaint.aggregate([
        { $facet: {
          monthly: [
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
          ],
          byCategory: breakdown('$category'),
          byPriority: breakdown('$priority'),
          byStatus: breakdown('$status'),
          byBuilding: [...breakdown('$building'), { $limit: 10 }],
          activeEmergencies: [{ $match: activeEmergency }, { $count: 'count' }],
        } },
      ]),
      latest({}, '-createdAt'),
      latest({ status: 'Resolved' }, '-updatedAt'),
      latest(activeEmergency, '-createdAt'),
    ]);
    const { byCategory, byPriority, byStatus, byBuilding, monthly, activeEmergencies } = charts;
    const counts = new Map(byStatus.map(item => [item._id, item.count]));

    res.json({
      success: true,
      stats: {
        total: byStatus.reduce((sum, item) => sum + item.count, 0),
        pending: counts.get('Pending') || 0,
        inProgress: counts.get('In Progress') || 0,
        resolved: counts.get('Resolved') || 0,
        emergency: activeEmergencies[0]?.count || 0,
      },
      monthly,
      byCategory,
      byPriority,
      byStatus,
      byBuilding,
      recentComplaints,
      recentlyResolved,
      emergencyComplaints,
    });
  } catch (err) {
    sendError(res, err);
  }
};

function updateField(field, submitterFields) {
  return async (req, res) => {
    try {
      const value = req.body[field];
      if (!Complaint.schema.path(field).enumValues.includes(value)) {
        return res.status(400).json({ success: false, message: 'Invalid ' + field + ' value' });
      }

      // Only the request that actually changes the value should notify the student.
      const changed = await Complaint.findOneAndUpdate(
        { _id: req.params.id, [field]: { $ne: value } },
        { $set: { [field]: value } },
        { new: true, runValidators: true }
      ).populate('submittedBy', submitterFields);

      const complaint = changed || await Complaint.findById(req.params.id).populate('submittedBy', submitterFields);
      if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

      if (changed && complaint.submittedBy) {
        const type = field + '_update';
        const recipient = complaint.submittedBy._id;
        try {
          await Notification.create({
            recipient,
            message: `Your complaint "${complaint.title}" ${field} changed to ${value}`,
            complaintId: complaint._id,
            type,
          });
          getIO().to(`user_${recipient}`).emit(type, {
            complaintId: complaint._id,
            [field]: value,
            title: complaint.title,
          });
        } catch (err) {
          console.error('Notification error (non-fatal):', err.message);
        }
      }
      res.json({ success: true, complaint });
    } catch (err) {
      sendError(res, err);
    }
  };
}

exports.updateStatus = updateField('status', 'name email');
exports.updatePriority = updateField('priority', 'name');

exports.assignComplaint = async (req, res) => {
  try {
    const { adminId } = req.body;
    if (!adminId) return res.status(400).json({ success: false, message: 'adminId is required' });
    if (!isValidObjectId(adminId)) return res.status(400).json({ success: false, message: 'Invalid adminId' });

    const admin = await User.findOne({ _id: adminId, role: 'admin' });
    if (!admin) return res.status(404).json({ success: false, message: 'Admin not found' });

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { assignedAdmin: adminId },
      { new: true }
    ).populate('assignedAdmin', 'name email');

    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
    res.json({ success: true, complaint });
  } catch (err) {
    sendError(res, err);
  }
};

exports.deleteComplaint = async (req, res) => {
  try {
    const deleted = await deleteComplaint({ _id: req.params.id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Complaint not found' });
    res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getHeatmapData = async (req, res) => {
  try {
    const complaints = await Complaint.find({
      'coordinates.lat': { $ne: null },
      'coordinates.lng': { $ne: null },
    }).select('coordinates building priority status title');
    res.json({ success: true, complaints });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'student' }).sort('-createdAt');
    res.json({ success: true, users });
  } catch (err) {
    sendError(res, err);
  }
};

exports.getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' }).select('name email').sort('name');
    res.json({ success: true, admins });
  } catch (err) {
    sendError(res, err);
  }
};
