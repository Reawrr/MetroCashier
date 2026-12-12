require('dotenv').config();

const { Pool } = require('pg');

const rawDatabaseUrl = String(process.env.DATABASE_URL || '')
    .trim()
    .replace(/^["']|["']$/g, '');

const poolConfig = rawDatabaseUrl
    ? {
        connectionString: rawDatabaseUrl,
        ssl: rawDatabaseUrl.includes('localhost') || rawDatabaseUrl.includes('127.0.0.1')
            ? false
            : { rejectUnauthorized: false }
    }
    : {
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        database: process.env.DB_NAME
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
    console.error('Unexpected database error:', err);
});

module.exports = pool;
