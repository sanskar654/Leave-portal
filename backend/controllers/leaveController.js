const LeaveRequest = require('../models/LeaveRequest');
const Joi = require('joi');

const leaveRequestSchema = Joi.object({
  leaveType: Joi.string().valid('Sick', 'Vacation', 'Personal', 'Other').required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
  reason: Joi.string().required()
});

exports.createLeave = async (req, res) => {
  try {
    const { error } = leaveRequestSchema.validate(req.body);
    if (error) return res.status(400).json({ msg: error.details[0].message });

    const leave = new LeaveRequest({
      employee: req.user.id,
      employeeName: req.user.name,
      ...req.body
    });
    await leave.save();
    res.json(leave);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.getLeaves = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'employee') {
      query.employee = req.user.id;
    }

    const { search, status, leaveType, sortBy, page = 1, limit = 10 } = req.query;

    if (search) {
      query.employeeName = { $regex: search, $options: 'i' };
    }
    if (status) {
      query.status = status;
    }
    if (leaveType) {
      query.leaveType = leaveType;
    }

    let sortQuery = { createdAt: -1 };
    if (sortBy) {
      const [field, order] = sortBy.split(':');
      sortQuery = { [field]: order === 'desc' ? -1 : 1 };
    }

    const leaves = await LeaveRequest.find(query)
      .sort(sortQuery)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await LeaveRequest.countDocuments(query);

    res.json({
      leaves,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateLeave = async (req, res) => {
  try {
    let leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave request not found' });

    if (leave.employee.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    leave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(leave);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteLeave = async (req, res) => {
  try {
    let leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave request not found' });

    if (leave.employee.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await LeaveRequest.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Leave request deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateStatus = async (req, res) => {
  try {
    if (req.user.role !== 'manager') {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    let leave = await LeaveRequest.findById(req.params.id);
    if (!leave) return res.status(404).json({ msg: 'Leave request not found' });

    leave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    res.json(leave);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};
