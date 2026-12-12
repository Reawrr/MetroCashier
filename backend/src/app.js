require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./db/db');

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "https://metro-cashier.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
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

// Alias /api/* agar kompatibel jika VITE_API_URL diakhiri /api
app.use('/api/auth', authRoutes);
app.use('/api/product', productRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/mutasi', mutasiRoutes);

app.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT NOW()'
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Database healthcheck error:', error);

    res.status(500).json({
      error: 'Database error',
      details: error.code || error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});