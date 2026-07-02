const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');

// ─── GET /api/analytics ─── Manager Only
router.get('/analytics', auth, async (req, res) => {
  try {
    if (req.user.role !== 'manager') {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    const [
      totalRequests,
      statusAgg,
      typeAgg,
      monthlyAgg,
      topEmployees,
      avgDuration
    ] = await Promise.all([
      // Total count
      LeaveRequest.countDocuments({}),

      // Status breakdown
      LeaveRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // Leave type breakdown
      LeaveRequest.aggregate([
        { $group: { _id: '$leaveType', count: { $sum: 1 }, totalDays: { $sum: '$durationDays' } } },
        { $sort: { count: -1 } }
      ]),

      // Monthly trend (last 6 months)
      LeaveRequest.aggregate([
        {
          $match: {
            createdAt: { $gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] } }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 6 }
      ]),

      // Top employees by leave requests
      LeaveRequest.aggregate([
        { $group: { _id: '$employeeName', count: { $sum: 1 }, totalDays: { $sum: '$durationDays' } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]),

      // Average leave duration
      LeaveRequest.aggregate([
        { $group: { _id: null, avgDays: { $avg: '$durationDays' } } }
      ])
    ]);

    const statusMap = { Pending: 0, Approved: 0, Rejected: 0 };
    statusAgg.forEach(s => { if (s._id in statusMap) statusMap[s._id] = s.count; });

    const approvalRate = totalRequests > 0
      ? Math.round((statusMap.Approved / totalRequests) * 100)
      : 0;

    // Format monthly data
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthly = monthlyAgg.map(m => ({
      month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
      total: m.count,
      approved: m.approved
    }));

    res.json({
      success: true,
      data: {
        overview: {
          totalRequests,
          statusCounts: statusMap,
          approvalRate,
          avgDurationDays: avgDuration.length > 0 ? Math.round(avgDuration[0].avgDays * 10) / 10 : 0
        },
        typeBreakdown: typeAgg.map(t => ({
          name: t._id,
          count: t.count,
          totalDays: t.totalDays || 0
        })),
        monthly,
        topEmployees: topEmployees.map(e => ({
          name: e._id,
          count: e.count,
          totalDays: e.totalDays || 0
        }))
      }
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
