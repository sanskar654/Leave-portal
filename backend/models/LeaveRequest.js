const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  employeeName: { type: String, required: true },
  employeeCode: { type: String, required: true },
  leaveType: {
    type: String,
    enum: [
      'Earned Leave',
      'Casual Leave',
      'Sick Leave',
      'Maternity Leave',
      'Paternity Leave',
      'Unpaid Leave'
    ],
    required: true
  },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  durationDays: { type: Number, default: 1 },
  reason: { type: String, required: true },
  contactPhone: { type: String, default: '' },
  handoverPartner: { type: String, default: '' },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  comments: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);
