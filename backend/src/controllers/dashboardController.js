const pool = require('../db/db');

const getJakartaDate = () => {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta'
    }).format(new Date());
};

const getTargetDate = (requestedDate) => {
    return /^\d{4}-\d{2}-\d{2}$/.test(requestedDate || '')
        ? requestedDate
        : getJakartaDate();
};

const getTargetMonth = (requestedMonth) => {
    return /^\d{4}-\d{2}$/.test(requestedMonth || '')
        ? requestedMonth
        : getJakartaDate().slice(0, 7);
};

const buildLast7DaysDates = (endDateStr) => {
    const [year, month, day] = endDateStr.split('-').map(Number);
    const dates = [];
    for (let offset = 6; offset >= 0; offset--) {
        const d = new Date(Date.UTC(year, month - 1, day - offset));
        dates.push(d.toISOString().slice(0, 10));
    }
    return dates;
};

const buildMonthDates = (monthStr) => {
    const [year, month] = monthStr.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const dates = [];
    for (let day = 1; day <= daysInMonth; day++) {
        dates.push({
            date: `${monthStr}-${String(day).padStart(2, '0')}`,
            dayNumber: day
        });
    }
    return dates;
};

const verifyAdminUser = async (userId) => {
    const authResult = await pool.query(
        `
        SELECT id_user, username, role
        FROM users
        WHERE id_user = $1
        `,
        [userId]
    );
    const currentUser = authResult.rows[0];
    if (!currentUser || String(currentUser.role || '').trim().toLowerCase() !== 'admin') {
        return null;
    }
    return {
        id_user: currentUser.id_user,
        username: String(currentUser.username || '').trim(),
        role: String(currentUser.role || '').trim()
    };
};

const aggregateEmployeeSummary = (employees) => {
    return employees.reduce(
        (acc, emp) => {
            acc.totalIncome += emp.totalIncome;
            acc.qrisIncome += emp.qrisIncome;
            acc.tunaiIncome += emp.tunaiIncome;
            acc.totalTransactions += emp.totalTransactions;
            acc.totalItemsSold += emp.totalItemsSold;
            if (emp.totalTransactions > 0) {
                acc.activeEmployees += 1;
            }
            return acc;
        },
        {
            totalIncome: 0,
            qrisIncome: 0,
            tunaiIncome: 0,
            totalTransactions: 0,
            totalItemsSold: 0,
            totalEmployees: employees.length,
            activeEmployees: 0
        }
    );
};

const getMe = async (req, res) => {
    try {
        const userId = req.user.userId;
        const result = await pool.query(
            `
            SELECT id_user, username, role
            FROM users
            WHERE id_user = $1
            `,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = result.rows[0];
        res.status(200).json({
            id_user: user.id_user,
            username: String(user.username || '').trim(),
            role: String(user.role || 'pegawai').trim()
        });
    } catch (error) {
        console.error('getMe error:', error);
        res.status(500).json({ message: 'Failed', error: error.message });
    }
};

const getDashboard = async (req, res) => {
    try {
        const userId = req.user.userId;
        const targetDate = getTargetDate(req.query.date);
        const last7Dates = buildLast7DaysDates(targetDate);
        const trendStartDate = last7Dates[0];

        const [
            todaySummaryResult,
            allTimeResult,
            dailyTrendResult,
            topProductsResult,
            userResult
        ] = await Promise.all([
            pool.query(
                `
                SELECT
                    COALESCE(SUM(CASE WHEN payment = 'QRIS' THEN total ELSE 0 END), 0) AS qris_income,
                    COALESCE(SUM(CASE WHEN payment = 'Tunai' THEN total ELSE 0 END), 0) AS tunai_income,
                    COALESCE(SUM(total), 0) AS total_income,
                    COUNT(*) AS total_transactions
                FROM sales
                WHERE id_user = $1
                  AND time >= $2::date
                  AND time < ($2::date + INTERVAL '1 day')
                `,
                [userId, targetDate]
            ),
            pool.query(
                `
                SELECT
                    COALESCE(SUM(total), 0) AS all_time_income,
                    COUNT(*) AS all_time_transactions
                FROM sales
                WHERE id_user = $1
                `,
                [userId]
            ),
            pool.query(
                `
                SELECT
                    TO_CHAR(time::date, 'YYYY-MM-DD') AS date,
                    COALESCE(SUM(total), 0) AS total,
                    COUNT(id_sales) AS transactions
                FROM sales
                WHERE id_user = $1
                  AND time >= $2::date
                  AND time < ($3::date + INTERVAL '1 day')
                GROUP BY time::date
                ORDER BY time::date ASC
                `,
                [userId, trendStartDate, targetDate]
            ),
            pool.query(
                `
                SELECT
                    p.id_product,
                    p.name,
                    COALESCE(SUM(s.quantity), 0) AS total_sold,
                    COALESCE(SUM(s.total), 0) AS total_revenue
                FROM sales s
                JOIN product p ON p.id_product = s.id_product
                WHERE s.id_user = $1
                  AND s.time >= $2::date
                  AND s.time < ($2::date + INTERVAL '1 day')
                GROUP BY p.id_product, p.name
                ORDER BY total_sold DESC, total_revenue DESC
                LIMIT 5
                `,
                [userId, targetDate]
            ),
            pool.query(
                `
                SELECT username, role FROM users
                WHERE id_user = $1
                `,
                [userId]
            )
        ]);

        const todaySummary = todaySummaryResult.rows[0];
        const allTime = allTimeResult.rows[0];
        const trendMap = new Map(
            dailyTrendResult.rows.map((row) => [
                row.date,
                {
                    total: Number(row.total),
                    transactions: Number(row.transactions)
                }
            ])
        );

        res.status(200).json({
            activeDate: targetDate,
            qrisIncome: Number(todaySummary.qris_income),
            tunaiIncome: Number(todaySummary.tunai_income),
            totalIncome: Number(todaySummary.total_income),
            totalTransactions: Number(todaySummary.total_transactions),
            allTimeIncome: Number(allTime.all_time_income),
            allTimeTransactions: Number(allTime.all_time_transactions),
            dailyTrend: last7Dates.map((date) => ({
                date,
                total: trendMap.get(date)?.total || 0,
                transactions: trendMap.get(date)?.transactions || 0
            })),
            topProducts: topProductsResult.rows.map((row) => ({
                id_product: row.id_product,
                name: row.name,
                totalSold: Number(row.total_sold),
                totalRevenue: Number(row.total_revenue)
            })),
            username: String(userResult.rows[0]?.username || 'Kasir').trim(),
            role: String(userResult.rows[0]?.role || 'pegawai').trim()
        });

    } catch (error) {
        console.error('getDashboard error:', error);

        res.status(500).json({
            message: 'Failed',
            error: error.message
        });
    }
};

const getAdminDashboard = async (req, res) => {
    try {
        const userId = req.user.userId;
        const targetDate = getTargetDate(req.query.date);
        const employeeIdParam = req.query.employeeId;
        const employeeId =
            employeeIdParam && /^\d+$/.test(String(employeeIdParam))
                ? Number(employeeIdParam)
                : null;

        const currentUser = await verifyAdminUser(userId);
        if (!currentUser) {
            return res.status(403).json({
                message: 'Akses ditolak. Halaman ini khusus Admin.'
            });
        }

        const salesFilterValues = employeeId
            ? [targetDate, employeeId]
            : [targetDate];
        const employeeCondition = employeeId ? 'AND s.id_user = $2' : '';

        const [
            employeesResult,
            recentSalesResult,
            topProductsResult
        ] = await Promise.all([
            pool.query(
                `
                SELECT
                    u.id_user,
                    TRIM(u.username) AS username,
                    TRIM(u.role) AS role,
                    COUNT(s.id_sales) AS total_transactions,
                    COALESCE(SUM(s.quantity), 0) AS total_items_sold,
                    COALESCE(SUM(CASE WHEN s.payment = 'QRIS' THEN s.total ELSE 0 END), 0) AS qris_income,
                    COALESCE(SUM(CASE WHEN s.payment = 'Tunai' THEN s.total ELSE 0 END), 0) AS tunai_income,
                    COALESCE(SUM(s.total), 0) AS total_income,
                    MAX(s.time) AS last_transaction_at
                FROM users u
                LEFT JOIN sales s
                    ON s.id_user = u.id_user
                    AND s.time >= $1::date
                    AND s.time < ($1::date + INTERVAL '1 day')
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                GROUP BY u.id_user, u.username, u.role
                ORDER BY total_income DESC, u.username ASC
                `,
                [targetDate]
            ),
            pool.query(
                `
                SELECT
                    s.id_sales,
                    s.id_product,
                    p.name AS product_name,
                    s.id_user,
                    TRIM(u.username) AS cashier_name,
                    s.quantity,
                    s.total,
                    s.payment,
                    s.time
                FROM sales s
                JOIN users u ON u.id_user = s.id_user
                JOIN product p ON p.id_product = s.id_product
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                  AND s.time >= $1::date
                  AND s.time < ($1::date + INTERVAL '1 day')
                  ${employeeCondition}
                ORDER BY s.time DESC
                LIMIT 50
                `,
                salesFilterValues
            ),
            pool.query(
                `
                SELECT
                    p.id_product,
                    p.name,
                    COALESCE(SUM(s.quantity), 0) AS total_sold,
                    COALESCE(SUM(s.total), 0) AS total_revenue
                FROM sales s
                JOIN users u ON u.id_user = s.id_user
                JOIN product p ON p.id_product = s.id_product
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                  AND s.time >= $1::date
                  AND s.time < ($1::date + INTERVAL '1 day')
                GROUP BY p.id_product, p.name
                ORDER BY total_sold DESC, total_revenue DESC
                LIMIT 5
                `,
                [targetDate]
            )
        ]);

        const employees = employeesResult.rows.map((row) => ({
            id_user: row.id_user,
            username: row.username,
            role: row.role,
            totalTransactions: Number(row.total_transactions),
            totalItemsSold: Number(row.total_items_sold),
            qrisIncome: Number(row.qris_income),
            tunaiIncome: Number(row.tunai_income),
            totalIncome: Number(row.total_income),
            lastTransactionAt: row.last_transaction_at
        }));

        const summary = aggregateEmployeeSummary(employees);

        res.status(200).json({
            activeDate: targetDate,
            adminUsername: currentUser.username,
            summary,
            employees,
            recentSales: recentSalesResult.rows.map((row) => ({
                id_sales: row.id_sales,
                id_product: row.id_product,
                product_name: row.product_name,
                id_user: row.id_user,
                cashier_name: row.cashier_name,
                quantity: Number(row.quantity),
                total: Number(row.total),
                payment: row.payment,
                time: row.time
            })),
            topProducts: topProductsResult.rows.map((row) => ({
                id_product: row.id_product,
                name: row.name,
                totalSold: Number(row.total_sold),
                totalRevenue: Number(row.total_revenue)
            }))
        });
    } catch (error) {
        console.error('getAdminDashboard error:', error);
        res.status(500).json({
            message: 'Failed to load admin dashboard',
            error: error.message
        });
    }
};

const getAdminMonthlyReport = async (req, res) => {
    try {
        const userId = req.user.userId;
        const targetMonth = getTargetMonth(req.query.month);
        const monthStart = `${targetMonth}-01`;
        const monthDates = buildMonthDates(targetMonth);

        const currentUser = await verifyAdminUser(userId);
        if (!currentUser) {
            return res.status(403).json({
                message: 'Akses ditolak. Halaman ini khusus Admin.'
            });
        }

        const [
            employeesResult,
            dailyBreakdownResult,
            topProductsResult
        ] = await Promise.all([
            pool.query(
                `
                SELECT
                    u.id_user,
                    TRIM(u.username) AS username,
                    TRIM(u.role) AS role,
                    COUNT(s.id_sales) AS total_transactions,
                    COALESCE(SUM(s.quantity), 0) AS total_items_sold,
                    COALESCE(SUM(CASE WHEN s.payment = 'QRIS' THEN s.total ELSE 0 END), 0) AS qris_income,
                    COALESCE(SUM(CASE WHEN s.payment = 'Tunai' THEN s.total ELSE 0 END), 0) AS tunai_income,
                    COALESCE(SUM(s.total), 0) AS total_income,
                    COUNT(DISTINCT s.time::date) AS active_days
                FROM users u
                LEFT JOIN sales s
                    ON s.id_user = u.id_user
                    AND s.time >= $1::date
                    AND s.time < ($1::date + INTERVAL '1 month')
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                GROUP BY u.id_user, u.username, u.role
                ORDER BY total_income DESC, u.username ASC
                `,
                [monthStart]
            ),
            pool.query(
                `
                SELECT
                    TO_CHAR(s.time::date, 'YYYY-MM-DD') AS date,
                    COALESCE(SUM(s.total), 0) AS total,
                    COALESCE(SUM(CASE WHEN s.payment = 'QRIS' THEN s.total ELSE 0 END), 0) AS qris,
                    COALESCE(SUM(CASE WHEN s.payment = 'Tunai' THEN s.total ELSE 0 END), 0) AS tunai,
                    COUNT(s.id_sales) AS transactions
                FROM sales s
                JOIN users u ON u.id_user = s.id_user
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                  AND s.time >= $1::date
                  AND s.time < ($1::date + INTERVAL '1 month')
                GROUP BY s.time::date
                ORDER BY s.time::date ASC
                `,
                [monthStart]
            ),
            pool.query(
                `
                SELECT
                    p.id_product,
                    p.name,
                    COALESCE(SUM(s.quantity), 0) AS total_sold,
                    COALESCE(SUM(s.total), 0) AS total_revenue
                FROM sales s
                JOIN users u ON u.id_user = s.id_user
                JOIN product p ON p.id_product = s.id_product
                WHERE LOWER(TRIM(u.role)) = 'pegawai'
                  AND s.time >= $1::date
                  AND s.time < ($1::date + INTERVAL '1 month')
                GROUP BY p.id_product, p.name
                ORDER BY total_sold DESC, total_revenue DESC
                LIMIT 5
                `,
                [monthStart]
            )
        ]);

        const employees = employeesResult.rows.map((row) => ({
            id_user: row.id_user,
            username: row.username,
            role: row.role,
            totalTransactions: Number(row.total_transactions),
            totalItemsSold: Number(row.total_items_sold),
            qrisIncome: Number(row.qris_income),
            tunaiIncome: Number(row.tunai_income),
            totalIncome: Number(row.total_income),
            activeDays: Number(row.active_days)
        }));

        const dailyMap = new Map(
            dailyBreakdownResult.rows.map((row) => [
                row.date,
                {
                    total: Number(row.total),
                    qris: Number(row.qris),
                    tunai: Number(row.tunai),
                    transactions: Number(row.transactions)
                }
            ])
        );

        const dailyBreakdown = monthDates.map(({ date, dayNumber }) => ({
            date,
            dayNumber,
            total: dailyMap.get(date)?.total || 0,
            qris: dailyMap.get(date)?.qris || 0,
            tunai: dailyMap.get(date)?.tunai || 0,
            transactions: dailyMap.get(date)?.transactions || 0
        }));

        const baseSummary = aggregateEmployeeSummary(employees);
        const activeDays = dailyBreakdown.filter((d) => d.transactions > 0).length;
        const avgDailyIncome =
            activeDays > 0 ? Math.round(baseSummary.totalIncome / activeDays) : 0;

        res.status(200).json({
            activeMonth: targetMonth,
            adminUsername: currentUser.username,
            summary: {
                ...baseSummary,
                activeDays,
                avgDailyIncome,
                totalDaysInMonth: dailyBreakdown.length
            },
            dailyBreakdown,
            employees,
            topProducts: topProductsResult.rows.map((row) => ({
                id_product: row.id_product,
                name: row.name,
                totalSold: Number(row.total_sold),
                totalRevenue: Number(row.total_revenue)
            }))
        });
    } catch (error) {
        console.error('getAdminMonthlyReport error:', error);
        res.status(500).json({
            message: 'Failed to load monthly admin report',
            error: error.message
        });
    }
};

module.exports = { getMe, getDashboard, getAdminDashboard, getAdminMonthlyReport };
