const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getNotifications, markAllRead, markRead } = require('../controllers/notificationController');

router.get('/notifications', auth, getNotifications);
router.patch('/notifications/read-all', auth, markAllRead);
router.patch('/notifications/:id/read', auth, markRead);

module.exports = router;
