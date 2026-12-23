const Notification = require('../models/Notification');
const { sendError } = require('../utils/http');

exports.getMyNotifications = async (req, res) => {
  try {
    const recipient = req.user._id;
    const [notifications, unread] = await Promise.all([
      Notification.find({ recipient }).sort('-createdAt').limit(30).populate('complaintId', 'title status'),
      Notification.countDocuments({ recipient, read: false }),
    ]);
    res.json({ success: true, notifications, unread });
  } catch (err) {
    sendError(res, err);
  }
};

exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, read: false }, { $set: { read: true } });
    res.json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
};
