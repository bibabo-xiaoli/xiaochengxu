const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取积分商品列表
router.get('/products', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;
    const whereSQL = status !== undefined ? 'WHERE status = ?' : '';
    const params = status !== undefined ? [status] : [];

    const [countResult] = await query(`SELECT COUNT(*) as total FROM points_products ${whereSQL}`, params);
    const products = await query(`SELECT * FROM points_products ${whereSQL} ORDER BY sort DESC, created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, products, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取积分商品列表失败', 500);
  }
});

// 获取积分商品详情
router.get('/products/:id', protect, async (req, res) => {
  try {
    const [product] = await query('SELECT * FROM points_products WHERE id = ?', [req.params.id]);
    if (!product) return Response.error(res, '积分商品不存在', 404);
    Response.success(res, product);
  } catch (error) {
    Response.error(res, '获取积分商品详情失败', 500);
  }
});

// 创建积分商品
router.post('/products', protect, async (req, res) => {
  try {
    const { name, description, image, points, stock, sort } = req.body;
    if (!name || !points) return Response.error(res, '请填写商品名称和所需积分', 400);

    const sql = `INSERT INTO points_products (name, description, image, points, stock, sort) VALUES (?, ?, ?, ?, ?, ?)`;
    const result = await query(sql, [name, description, image, points, stock || 0, sort || 0]);
    
    await Logger.operationLog(req.admin.id, '创建积分商品', 'points', `商品: ${name}`, req.ip);
    Response.success(res, { id: result.insertId }, '积分商品创建成功');
  } catch (error) {
    Response.error(res, '创建积分商品失败', 500);
  }
});

// 更新积分商品
router.put('/products/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['name', 'description', 'image', 'points', 'stock', 'status', 'sort'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE points_products SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '积分商品不存在', 404);

    await Logger.operationLog(req.admin.id, '更新积分商品', 'points', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '积分商品更新成功');
  } catch (error) {
    Response.error(res, '更新积分商品失败', 500);
  }
});

// 删除积分商品
router.delete('/products/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM points_products WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '积分商品不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除积分商品', 'points', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '积分商品删除成功');
  } catch (error) {
    Response.error(res, '删除积分商品失败', 500);
  }
});

module.exports = router;

