const pool = require('../db/db');

//GET
const getSales = async (req, res) => {
  try {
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
    const conditions = ['s.id_user = $1'];

    let paramIndex = 2;

    // Search
    if (search) {
      conditions.push(`
            (
                CAST(s.id_sales AS TEXT) ILIKE $${paramIndex}
                OR CAST(s.id_product AS TEXT) ILIKE $${paramIndex}
                OR s.payment ILIKE $${paramIndex}
                OR p.name ILIKE $${paramIndex}
            )
        `);

      values.push(`%${search}%`);
      paramIndex++;
    }

    // Exact date
    if (date) {
      conditions.push(`
        s.time >= $${paramIndex}::date
        AND s.time < ($${paramIndex}::date + INTERVAL '1 day')
      `);

      values.push(date);
      paramIndex++;
    }

    // Start date
    if (start_date) {
      conditions.push(`
        s.time >= $${paramIndex}::date
      `);

      values.push(start_date);
      paramIndex++;
    }

    // End date
    if (end_date) {
      conditions.push(`
        s.time < ($${paramIndex}::date + INTERVAL '1 day')
      `);

      values.push(end_date);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    // Ambil data
    const result = await pool.query(
        `
        SELECT
            s.id_sales,
            s.id_product,
            p.name AS product_name,
            s.id_user,
            s.quantity,
            s.total,
            s.payment,
            s.time
        FROM sales s
        JOIN product p
            ON p.id_product = s.id_product
        WHERE ${whereClause}
        ORDER BY s.time DESC
        LIMIT $${paramIndex}
        OFFSET $${paramIndex + 1}
        `,
        [...values, limitNumber, offset]
    );

    // Hitung total data
    const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM sales s
        JOIN product p
            ON p.id_product = s.id_product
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
    console.error(error);

    res.status(500).json({
      error: error.message
    });
  }
};

const getSalesById = async (req, res) => {
    try{
        const userId = req.user.userId;
        const {id} = req.params;

        const result = await pool.query(
            `
            SELECT * FROM sales
            WHERE id_user = $1
            AND id_sales = $2
            `,[userId, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }

        res.json(result.rows[0]);

    } catch(error) {
        res.status(500).json({
            error: error.message
        });
    }
}

//POST
const createSales = async (req, res) => {
    const client = await pool.connect();

    try {
        const userId = req.user.userId;
        const { id_product, quantity, payment } = req.body;

        if (!id_product || !quantity || !payment) {
            return res.status(400).json({
                message: "id_product, quantity, dan payment wajib diisi"
            });
        }

        if (quantity <= 0) {
            return res.status(400).json({
                message: "Quantity harus lebih dari 0"
            });
        }

        if (!["QRIS", "Tunai"].includes(payment)) {
            return res.status(400).json({
                message: "Metode pembayaran tidak valid"
            });
        }

        await client.query("BEGIN");

        const productResult = await client.query(
            `
            SELECT price, stock
            FROM product
            WHERE id_product = $1
            FOR UPDATE
            `,
            [id_product]
        );

        if (productResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Product not found"
            });
        }

        const product = productResult.rows[0];

        const oldStock = Number(product.stock);
        const price = Number(product.price);
        const qty = Number(quantity);

        if (oldStock < qty) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Stok tidak cukup"
            });
        }

        const newStock = oldStock - qty;
        const total = price * qty;

        const result = await client.query(
            `
            INSERT INTO sales
            (id_product, id_user, quantity, total, payment, time)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING *
            `,
            [id_product, userId, qty, total, payment]
        );

        await client.query(
            `
            INSERT INTO mutasi
            (id_product, id_user, type, quantity, stock_before, stock_after, description)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            `,
            [
                id_product,
                userId,
                "OUT",
                qty,
                oldStock,
                newStock,
                "Penjualan"
            ]
        );

        await client.query(
            `
            UPDATE product
            SET stock = stock - $1
            WHERE id_product = $2
            `,
            [qty, id_product]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Sales added",
            sales: result.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error(error);

        res.status(500).json({
            error: error.message
        });
    } finally {
        client.release();
    }
};

//PUT
const updateSalesById = async (req, res) => {
    try{
        const userId = req.user.userId;
        const {id_product, quantity, payment} = req.body;
        const {id} = req.params;

        const products = await pool.query(
            `
            SELECT price from product
            WHERE id_product = $1
            `,[id_product]
        )

        const price = products[0].price;

        const total = price * quantity;

        const result = await pool.query(
            `
            UPDATE sales
            SET id_product = $1, quantity = $2, total = $3, payment = $4
            WHERE id_sales = $5 AND id_user = $6
            RETURNING *
            `,[id_product, quantity, total, payment, id, userId]
        );

        res.status(201).json({
            message: 'Sales changed',
            sales: result.rows[0]
        });
    } catch(error) {
        res.status(500).json({
            error: error.message
        })

    }
}

const deleteSalesById = async (req, res) => {
    try{
        const {id} = req.params;
        const userId = req.user.userId;

        const result = await pool.query(
            `
            DELETE FROM sales
            WHERE id_sales = $1
            AND id_user = $2
            RETURNING *
            `,[id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Sales not found'
            });
        }

        res.json({
            message: 'Sales deleted successfully'
        });
    } catch(error) {
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
    

}

module.exports = {
    getSales,
    getSalesById,
    createSales,
    updateSalesById,
    deleteSalesById
};