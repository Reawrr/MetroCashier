const express = require('express');
const router = express.Router();
const {
    getMe,
    getDashboard,
    getAdminDashboard,
    getAdminMonthlyReport
} = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, getDashboard);
router.get('/me', authMiddleware, getMe);
router.get('/admin', authMiddleware, getAdminDashboard);
router.get('/admin/monthly', authMiddleware, getAdminMonthlyReport);

module.exports = router;