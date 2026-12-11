const express = require('express');
const pool = require('../db/db');
const router = express.Router();
const {getSales, getSalesById, createSales, updateSalesById, deleteSalesById} = require('../controllers/salesController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, getSales);
router.get('/:id', authMiddleware, getSalesById);
router.post('/', authMiddleware, createSales);
router.put('/:id', authMiddleware, updateSalesById);
router.delete('/:id', authMiddleware, deleteSalesById);

module.exports = router;