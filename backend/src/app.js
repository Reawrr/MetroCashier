require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./db/db');

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://metro-cashier.vercel.app"
  ],
  credentials: true
}));

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const salesRoutes = require('./routes/salesRoutes');
const mutasiRoutes = require('./routes/mutasiRoutes');

app.use(express.json());
app.use('/auth', authRoutes);
app.use('/product', productRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/sales', salesRoutes);
app.use('/mutasi', mutasiRoutes);

app.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT NOW()'
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: 'Database error'
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});