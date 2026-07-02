const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  createLeave,
  getLeaves,
  getAllLeaves,
  updateLeave,
  deleteLeave,
  updateStatus
} = require('../controllers/leaveController');

// Employee routes
router.post('/leave', auth, createLeave);
router.get('/leave', auth, getLeaves);          // Employee: own leaves only
router.put('/leave/:id', auth, updateLeave);
router.delete('/leave/:id', auth, deleteLeave);

// Manager routes
router.get('/leaves/all', auth, getAllLeaves);  // Manager: all org leaves
router.patch('/leave/:id/status', auth, updateStatus);

module.exports = router;
