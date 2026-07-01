const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  createLeave,
  getLeaves,
  updateLeave,
  deleteLeave,
  updateStatus
} = require('../controllers/leaveController');

router.post('/leave', auth, createLeave);
router.get('/leave', auth, getLeaves);
router.put('/leave/:id', auth, updateLeave);
router.delete('/leave/:id', auth, deleteLeave);
router.patch('/leave/:id/status', auth, updateStatus);

module.exports = router;
