const Notification = require('../models/Notification');
const User = require('../models/User');

// Helper: create notification(s) for all managers when an employee submits leave
exports.notifyManagers = async (leaveRequest) => {
  try {
    const managers = await User.find({ role: 'manager' }).select('_id');
    if (!managers.length) return;

    const notifications = managers.map(mgr => ({
      recipient: mgr._id,
      type: 'leave_submitted',
      title: 'New Leave Request',
      message: `${leaveRequest.employeeName} submitted a ${leaveRequest.leaveType} request for ${leaveRequest.durationDays} day(s).`,
      leaveId: leaveRequest._id
    }));

    await Notification.insertMany(notifications);
  } catch (err) {
    console.error('❌ Notify managers error:', err.message);
  }
};

// Helper: notify the employee when their leave status changes
exports.notifyEmployee = async (leaveRequest, status, managerComment) => {
  try {
    const statusEmoji = status === 'Approved' ? '✅' : '❌';
    await Notification.create({
      recipient: leaveRequest.employee,
      type: status === 'Approved' ? 'leave_approved' : 'leave_rejected',
      title: `Leave ${status}`,
      message: `Your ${leaveRequest.leaveType} request (${leaveRequest.durationDays} day(s)) has been ${status.toLowerCase()}.${managerComment ? ` Manager note: "${managerComment}"` : ''}`,
      leaveId: leaveRequest._id
    });
  } catch (err) {
    console.error('❌ Notify employee error:', err.message);
  }
};

// GET /api/notifications — fetch user's notifications (latest 30)
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);
    const unreadCount = await Notification.countDocuments({ recipient: req.user.id, isRead: false });
    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

// PATCH /api/notifications/read-all — mark all as read
exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
    res.json({ msg: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

// PATCH /api/notifications/:id/read — mark single as read
exports.markRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id },
      { isRead: true }
    );
    res.json({ msg: 'Notification marked as read' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};
