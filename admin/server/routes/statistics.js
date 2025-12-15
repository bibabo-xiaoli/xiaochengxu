const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const { protect } = require('../middleware/auth');

// 获取概览统计
router.get('/overview', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [userCount] = await query('SELECT COUNT(*) as total FROM users');
    const [orderCount] = await query('SELECT COUNT(*) as total FROM orders');
    const [productCount] = await query('SELECT COUNT(*) as total FROM products');
    const [todayOrderCount] = await query('SELECT COUNT(*) as total FROM orders WHERE created_at >= ?', [today]);

    const [totalRevenue] = await query(`SELECT SUM(final_amount) as total FROM orders WHERE status IN ('paid', 'shipped', 'completed')`);
    const [todayRevenue] = await query(`SELECT SUM(final_amount) as total FROM orders WHERE status IN ('paid', 'shipped', 'completed') AND created_at >= ?`, [today]);

    Response.success(res, {
      totalUsers: userCount.total,
      totalOrders: orderCount.total,
      totalProducts: productCount.total,
      todayOrders: todayOrderCount.total,
      totalRevenue: totalRevenue.total || 0,
      todayRevenue: todayRevenue.total || 0
    });
  } catch (error) {
    console.error(error);
    Response.error(res, '获取统计数据失败', 500);
  }
});

// 获取销售数据统计
router.get('/sales', protect, async (req, res) => {
  try {
    const { startDate, endDate, type = 'day' } = req.query;
    
    let dateFormat;
    if (type === 'day') dateFormat = '%Y-%m-%d';
    else if (type === 'month') dateFormat = '%Y-%m';
    else dateFormat = '%Y';

    let whereSQL = `WHERE status IN ('paid', 'shipped', 'completed')`;
    const params = [];

    if (startDate && endDate) {
      whereSQL += ' AND created_at BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    const sql = `
      SELECT 
        DATE_FORMAT(created_at, ?) as date,
        SUM(final_amount) as totalAmount,
        COUNT(*) as orderCount,
        AVG(final_amount) as avgAmount
      FROM orders
      ${whereSQL}
      GROUP BY DATE_FORMAT(created_at, ?)
      ORDER BY date ASC
    `;

    const salesData = await query(sql, [dateFormat, ...params, dateFormat]);
    Response.success(res, salesData);
  } catch (error) {
    console.error(error);
    Response.error(res, '获取销售统计失败', 500);
  }
});

// 获取商品销售排行
router.get('/products/ranking', protect, async (req, res) => {
  try {
    const { limit = 10, type = 'sales' } = req.query; // type: sales(销量) / revenue(销售额)

    const sql = `
      SELECT 
        p.id,
        p.name,
        p.price,
        p.sales,
        p.stock,
        c.name as category_name,
        COALESCE(SUM(oi.quantity), 0) as total_sales,
        COALESCE(SUM(oi.subtotal), 0) as total_revenue
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN (
        SELECT 
          JSON_UNQUOTE(JSON_EXTRACT(items, CONCAT('$[', idx, '].productId'))) as product_id,
          JSON_UNQUOTE(JSON_EXTRACT(items, CONCAT('$[', idx, '].quantity'))) as quantity,
          JSON_UNQUOTE(JSON_EXTRACT(items, CONCAT('$[', idx, '].subtotal'))) as subtotal
        FROM orders o
        CROSS JOIN (SELECT 0 as idx UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) nums
        WHERE status IN ('paid', 'shipped', 'completed')
        AND JSON_LENGTH(items) > nums.idx
      ) oi ON p.id = oi.product_id
      GROUP BY p.id
      ORDER BY ${type === 'revenue' ? 'total_revenue' : 'total_sales'} DESC
      LIMIT ?
    `;

    const ranking = await query(sql, [parseInt(limit)]);
    Response.success(res, ranking);
  } catch (error) {
    console.error(error);
    Response.error(res, '获取商品排行失败', 500);
  }
});

// 获取用户数据统计
router.get('/users', protect, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let whereSQL = '';
    const params = [];

    if (startDate && endDate) {
      whereSQL = 'WHERE register_time BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    const sql = `
      SELECT 
        DATE_FORMAT(register_time, '%Y-%m-%d') as date,
        COUNT(*) as count
      FROM users
      ${whereSQL}
      GROUP BY DATE_FORMAT(register_time, '%Y-%m-%d')
      ORDER BY date ASC
    `;

    const newUsers = await query(sql, params);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const [activeUsers] = await query('SELECT COUNT(*) as count FROM users WHERE last_login_time >= ?', [thirtyDaysAgo]);

    Response.success(res, { newUsers, activeUsers: activeUsers.count });
  } catch (error) {
    console.error(error);
    Response.error(res, '获取用户统计失败', 500);
  }
});

module.exports = router;

