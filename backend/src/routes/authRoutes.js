const express = require('express');
const pool = require('../db/db');
const jwt = require('jsonwebtoken');

const router = express.Router();
//Register User
router.post('/register', async (req, res) => {
  try {

    const {
      username,
      password,
      role
    } = req.body;

    const existingUser =
      await pool.query(
        `
        SELECT id_user
        FROM users
        WHERE username = $1
        `,
        [username]
      );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        error: 'Username sudah digunakan'
      });
    }

    const result =
      await pool.query(
        `
        INSERT INTO users (
          username,
          password,
          role
        )
        VALUES ($1, $2, $3)
        RETURNING id_user, username, role
        `,
        [
          username,
          password,
          role
        ]
      );

    res.status(201).json({
      message: 'Register berhasil',
      user: result.rows[0]
    });

  } catch (error) {

    res.status(500).json({
      error: error.message
    });

  }
});

//Login
    router.post('/login', async (req, res) => {
        try {
            const cleanUsername = String(req.body?.username ?? '').trim();
            const inputPassword = String(req.body?.password ?? '');

            if (!cleanUsername || !inputPassword) {
                return res.status(400).json({
                    error: 'Username dan password wajib diisi'
                });
            }

            const result = await pool.query(
                `
                SELECT *
                FROM users
                WHERE TRIM(username) = $1
                `,
                [cleanUsername]
            );

            if (result.rows.length === 0) {
                return res.status(401).json({
                    error: 'Username atau password salah'
                });
            }

            const user = result.rows[0];
            const dbPassword = String(user.password ?? '').replace(/\s+$/, '');

            if (inputPassword !== dbPassword && inputPassword.trim() !== dbPassword.trim()) {
                return res.status(401).json({
                    error: 'Username atau password salah'
                });
            }

            const cleanRole = String(user.role ?? 'pegawai').trim();
            const cleanName = String(user.username ?? cleanUsername).trim();

            const token = jwt.sign(
                {
                    userId: user.id_user,
                    role: cleanRole
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: '1d'
                }
            );

            res.json({
                token,
                user: {
                    id_user: user.id_user,
                    username: cleanName,
                    role: cleanRole
                }
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({
                error: error.message
            });
        }
    });

module.exports = router;