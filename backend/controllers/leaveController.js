const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');
const Joi = require('joi');
const { notifyManagers, notifyEmployee } = require('./notificationController');

const leaveRequestSchema = Joi.object({
  leaveType: Joi.string().valid(
    'Earned Leave', 'Casual Leave', 'Sick Leave',
    'Maternity Leave', 'Paternity Leave', 'Unpaid Leave'
  ).required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
  reason: Joi.string().required(),
  contactPhone: Joi.string().allow('').optional(),
  handoverPartner: Joi.string().allow('').optional()
});

const calculateLeaveDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  let count = 0;
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) count++;
  }
  return count;
};

exports.createLeave = async (req, res) => {
  try {
    const { error } = leaveRequestSchema.validate(req.body);
    if (error) return res.status(400).json({ msg: error.details[0].message });

    const durationDays = calculateLeaveDays(req.body.startDate, req.body.endDate);
    if (durationDays <= 0) {
      return res.status(400).json({ msg: 'Leave must include at least 1 working day' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const leave = new LeaveRequest({
      employee: req.user.id,
      employeeName: user.name,
      employeeCode: user.employeeCode,
      ...req.body,
      durationDays
    });

    await leave.save();
    // Notify all managers about the new request
    notifyManagers(leave).catch(() => {}); // non-blocking
    res.status(201).json(leave);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Employee: Get only MY leave requests
exports.getLeaves = async (req, res) => {
  try {
    const leaves = await LeaveRequest.find({ employee: req.user.id })
      .sort({ createdAt: -1 });

    const user = await User.findById(req.user.id)
      .select('name employeeCode leaveBalances leaveEntitlement');

    res.json({ leaves, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Manager: Get ALL employee leave requests with filtering, pagination & stats
exports.getAllLeaves = async (req, res) => {
  try {
    if (req.user.role !== 'manager') {
      return res.status(403).json({ msg: 'Manager access only' });
    }

    const page      = parseInt(req.query.page)      || 1;
    const limit     = parseInt(req.query.limit)     || 10;
    const skip      = (page - 1) * limit;
    const search    = req.query.search    || '';
    const status    = req.query.status    || '';
    const leaveType = req.query.leaveType || '';
    const sortRaw   = req.query.sort      || 'createdAt:desc';
    const [sortField, sortDir] = sortRaw.split(':');
    const sortObj = { [sortField]: sortDir === 'asc' ? 1 : -1 };

    // Build filter query — exclude managers' own leave requests
    const query = {};
    if (status)    query.status    = status;
    if (leaveType) query.leaveType = leaveType;
    if (search)    query.employeeName = { $regex: search, $options: 'i' };

    const [leaves, total] = await Promise.all([
      LeaveRequest.find(query).sort(sortObj).skip(skip).limit(limit),
      LeaveRequest.countDocuments(query)
    ]);

    // Org-wide stats (unfiltered totals for dashboard cards)
    const allLeaves = await LeaveRequest.find({});
    const statusCounts = { Pending: 0, Approved: 0, Rejected: 0 };
    const leaveTypeCounts = {};
    allLeaves.forEach(l => {
      if (statusCounts[l.status] !== undefined) statusCounts[l.status]++;
      leaveTypeCounts[l.leaveType] = (leaveTypeCounts[l.leaveType] || 0) + 1;
    });

    res.json({
      leaves,
      totalPages: Math.ceil(total / limit),
      total,
      stats: { statusCounts, leaveTypeCounts }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};


exports.updateLeave = async (req, res) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave not found' });
    if (leave.employee.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    const updateData = { ...req.body };
    if (req.body.startDate && req.body.endDate) {
      updateData.durationDays = calculateLeaveDays(req.body.startDate, req.body.endDate);
    }

    const updated = await LeaveRequest.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.deleteLeave = async (req, res) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave not found' });
    if (leave.employee.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await LeaveRequest.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Leave request cancelled' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Update Status + Deduct Balance (Most Important)
exports.updateStatus = async (req, res) => {
  try {
    if (req.user.role !== 'manager') {
      return res.status(401).json({ msg: 'Manager access only' });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave not found' });

    const updatedLeave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { 
        status: req.body.status,
        comments: req.body.comments || ''
      },
      { new: true }
    );

    // Deduct balance when approved
    if (req.body.status === 'Approved') {
      const user = await User.findById(leave.employee);
      if (user) {
        let field = null;

        switch (leave.leaveType) {
          case 'Earned Leave': field = 'earnedLeave'; break;
          case 'Casual Leave': field = 'casualLeave'; break;
          case 'Sick Leave': field = 'sickLeave'; break;
          case 'Maternity Leave': field = 'maternityLeave'; break;
          case 'Paternity Leave': field = 'paternityLeave'; break;
        }

        if (field && user.leaveBalances[field] !== undefined) {
          const balance = user.leaveBalances[field];
          if (balance >= leave.durationDays) {
            user.leaveBalances[field] -= leave.durationDays;
          } else {
            const excess = leave.durationDays - balance;
            user.leaveBalances[field] = 0;
            if (field !== 'earnedLeave') {
              const elBalance = user.leaveBalances.earnedLeave;
              if (elBalance >= excess) {
                user.leaveBalances.earnedLeave -= excess;
              } else {
                const unpaidExcess = excess - elBalance;
                user.leaveBalances.earnedLeave = 0;
                user.leaveBalances.unpaidLeave = (user.leaveBalances.unpaidLeave || 0) + unpaidExcess;
              }
            } else {
              user.leaveBalances.unpaidLeave = (user.leaveBalances.unpaidLeave || 0) + excess;
            }
          }
          await user.save();
        }
        // Notify employee of approval/rejection
        notifyEmployee(leave, req.body.status, req.body.comments || '').catch(() => {});
      }
    }

    res.json(updatedLeave);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};