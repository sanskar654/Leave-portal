const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['leave_submitted', 'leave_approved', 'leave_rejected', 'leave_pending'],
    required: true 
  },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  leaveId: { type: mongoose.Schema.Types.ObjectId, ref: 'LeaveRequest' },
  isRead:  { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: false });

module.exports = mongoose.model('Notification', notificationSchema);
