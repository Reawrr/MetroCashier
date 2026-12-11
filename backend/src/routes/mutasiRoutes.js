const express = require('express');
const pool = require('../db/db');
const router = express.Router();
const { getMutasi } = require('../controllers/mutasiController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, getMutasi);

module.exports = router;