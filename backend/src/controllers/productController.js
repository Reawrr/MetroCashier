const pool = require('../db/db');
//GET
const getProduct = async (req, res) => {
    try {
        const { search = '', page = 1, limit = 10 } = req.query;

        const currentPage = Math.max(parseInt(page) || 1, 1);
        const perPage = Math.max(parseInt(limit) || 10, 1);
        const offset = (currentPage - 1) * perPage;

        const searchQuery = `%${search}%`;

        // Ambil data product
        const result = await pool.query(
            `
            SELECT *
            FROM product
            WHERE name ILIKE $1
            ORDER BY id_product DESC
            LIMIT $2 OFFSET $3
            `,
            [searchQuery, perPage, offset]
        );

        // Hitung total product
        const countResult = await pool.query(
            `
            SELECT COUNT(*) AS total
            FROM product
            WHERE name ILIKE $1
            `,
            [searchQuery]
        );

        const total = Number(countResult.rows[0].total);
        const totalPages = Math.ceil(total / perPage);

        res.status(200).json({
            data: result.rows,
            pagination: {
                page: currentPage,
                limit: perPage,
                total,
                totalPages
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: error.message
        });
    }
};

const getProductById = async (req, res) => {
    try {
        const {id} = req.params;

        const result = await pool.query(
            `
            SELECT * FROM product
            WHERE id_product = $1
            `,[id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }

        res.json(result.rows[0]);
    } catch(error){
        res.status(500).json({
            error: error.message
        });
    }
}

//PUT (UPDATE)

const updateProductById = async (req, res) => {
    try {
        const {id} = req.params;
        const {name, price, stock} = req.body;

        const result = await pool.query(
            `
            UPDATE product
            SET name = $1, price = $2, stock = $3
            WHERE id_product = $4
            RETURNING *
            `, [name, price, stock, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }

        res.json(result.rows[0]);
    } catch(error) {
        console.error(error);

        res.status(500).json({
            error: error.message
        });
    }
}

//POST
const createProduct = async (req, res) => {
    try {
        const {name, price, stock} = req.body;

        const existingProduct =
            await pool.query(
                `
                SELECT id_product
                FROM product
                WHERE name = $1
                `,
                [name]
        );

        if (existingProduct.rows.length > 0) {
            return res.status(400).json({
                error: 'Product sudah ada'
            });
        }

        const result = await pool.query(
            `
            INSERT INTO product (name, price, stock, created_at)
            VALUES ($1, $2, $3, NOW())
            RETURNING id_product, name, price, stock
            `, [name, price, stock]
        );

        res.status(201).json({
            message: 'Product berhasil ditambahkan',
            product: result.rows[0]
        });

    } catch(error){
        res.status(500).json({
            error: error.message
        });
    }
}

//DELETE
const deleteProductById = async (req, res) => {
    try {
        const {id} = req.params;

        const result = await pool.query(
            `
            DELETE FROM product
            WHERE id_product = $1
            RETURNING *
            `, [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }

        res.json({
            message: 'Product deleted successfully'
        });

    } catch(error) {
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
}

const addStock = async (req, res) => {
    const client = await pool.connect();

    try{
        const userId = req.user.userId;
        const {id_product} = req.params;
        const qty = Number(req.body.quantity);

        if (!Number.isInteger(qty) || qty <= 0) {
            return res.status(400).json({
                message: 'Jumlah stok harus berupa bilangan bulat lebih dari 0'
            });
        }

        await client.query('BEGIN');

        const productResult = await client.query(
            `
            SELECT stock FROM product
            WHERE id_product = $1
            FOR UPDATE
            `,[id_product]
        );

        if(productResult.rowCount === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const stockBefore = Number(productResult.rows[0].stock);
        const stockAfter = stockBefore + qty;

        await client.query(
            `
            UPDATE product
            SET stock = stock + $1
            WHERE id_product = $2
            `,[qty, id_product]
        );

        await client.query(
            `
            INSERT INTO mutasi (id_product, id_user, type, quantity, stock_before, stock_after, description)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            `,[id_product, userId, 'IN', qty, stockBefore, stockAfter, 'Restock']
        );

        await client.query('COMMIT');

        res.status(200).json({
            message: 'Stock added successfully',
            stockBefore,
            stockAfter
        });


    } catch(error) {
        await client.query('ROLLBACK');

        res.status(500).json({
            error: error.message
        });
    } finally {
        client.release();
    }
}

module.exports = {
    getProduct,
    createProduct,
    updateProductById,
    getProductById,
    deleteProductById,
    addStock
};