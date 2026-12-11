const pool = require('../db/db');

const getMutasi = async (req, res) => {
    try{
        const userId = req.user.userId;

        const {
        page = 1,
        limit = 10,
        search = '',
        date,
        start_date,
        end_date
        } = req.query;

        const pageNumber = Math.max(parseInt(page) || 1, 1);
        const limitNumber = Math.min(
        Math.max(parseInt(limit) || 10, 1),
        100
        );

        const offset = (pageNumber - 1) * limitNumber;

        const values = [userId];
        const conditions = ['m.id_user = $1'];

        let paramIndex = 2;

        // Search
        if (search) {
        conditions.push(`
                (
                    CAST(m.id_mutasi AS TEXT) ILIKE $${paramIndex}
                    OR CAST(m.id_product AS TEXT) ILIKE $${paramIndex}
                    OR m.type $${paramIndex}
                    OR p.name ILIKE $${paramIndex}
                )
            `);

        values.push(`%${search}%`);
        paramIndex++;
        }

        // Exact date
        if (date) {
        conditions.push(`
            m.time >= $${paramIndex}::date
            AND m.time < ($${paramIndex}::date + INTERVAL '1 day')
        `);

        values.push(date);
        paramIndex++;
        }

        // Start date
        if (start_date) {
        conditions.push(`
            m.time >= $${paramIndex}::date
        `);

        values.push(start_date);
        paramIndex++;
        }

        // End date
        if (end_date) {
        conditions.push(`
            m.time < ($${paramIndex}::date + INTERVAL '1 day')
        `);

        values.push(end_date);
        paramIndex++;
        }

        const whereClause = conditions.join(' AND ');


        const result = await pool.query(
        `
        SELECT
            m.id_mutasi,
            m.id_product,
            p.name AS product_name,
            m.id_user,
            m.type,
            m.quantity,
            m.stock_before,
            m.stock_after,
            m.description,
            m.time
        FROM mutasi m
        JOIN product p
            ON p.id_product = m.id_product
        WHERE ${whereClause}
        ORDER BY m.time DESC
        LIMIT $${paramIndex}
        OFFSET $${paramIndex + 1}
        `,
        [...values, limitNumber, offset]
        );

        // Hitung total data
        const countResult = await pool.query(
            `
            SELECT COUNT(*) AS total
            FROM mutasi m
            JOIN product p
                ON p.id_product = m.id_product
            WHERE ${whereClause}
            `,
            values
        );

        const total = Number(countResult.rows[0].total);
        const totalPages = Math.ceil(total / limitNumber);

        res.status(200).json({
        data: result.rows,

        pagination: {
            page: pageNumber,
            limit: limitNumber,
            total,
            totalPages,
            hasNextPage: pageNumber < totalPages,
            hasPreviousPage: pageNumber > 1
        }
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
}

module.exports = { getMutasi };