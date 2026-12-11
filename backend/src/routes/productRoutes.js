const express = require('express');
const pool = require('../db/db');
const router = express.Router();
const {getProduct, createProduct, updateProductById, deleteProductById, getProductById, addStock} = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, getProduct);
router.post('/', authMiddleware, createProduct);
router.get('/:id', authMiddleware, getProductById);
router.put('/:id', authMiddleware, updateProductById);
router.delete('/:id', authMiddleware, deleteProductById);
router.post('/stock/:id_product', authMiddleware, addStock);

module.exports = router;