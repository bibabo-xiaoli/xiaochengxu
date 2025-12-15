const express = require('express');
const router = express.Router();
const { query, transaction } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取库存记录列表
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, product_id, type, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    let whereClauses = [];
    let params = [];

    if (product_id) {
      whereClauses.push('ir.product_id = ?');
      params.push(product_id);
    }
    if (type) {
      whereClauses.push('ir.type = ?');
      params.push(type);
    }
    if (startDate && endDate) {
      whereClauses.push('ir.created_at BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const [countResult] = await query(`SELECT COUNT(*) as total FROM inventory_records ir ${whereSQL}`, params);
    
    const sql = `
      SELECT ir.*, p.name as product_name
      FROM inventory_records ir
      LEFT JOIN products p ON ir.product_id = p.id
      ${whereSQL}
      ORDER BY ir.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const records = await query(sql, [...params, parseInt(limit), offset]);

    Response.paginate(res, records, page, limit, countResult.total);
  } catch (error) {
    console.error(error);
    Response.error(res, '获取库存记录失败', 500);
  }
});

// 入库操作
router.post('/in', protect, async (req, res) => {
  try {
    const { product_id, quantity, reason, remark } = req.body;
    
    if (!product_id || !quantity) {
      return Response.error(res, '请提供商品ID和数量', 400);
    }

    await transaction(async (conn) => {
      // 查询当前库存
      const [product] = await conn.execute('SELECT stock FROM products WHERE id = ? FOR UPDATE', [product_id]);
      if (!product) throw new Error('商品不存在');

      const beforeStock = product.stock;
      const afterStock = beforeStock + parseInt(quantity);

      // 更新商品库存
      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [afterStock, product_id]);

      // 记录库存变动
      await conn.execute(
        'INSERT INTO inventory_records (product_id, type, quantity, before_stock, after_stock, reason, operator, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [product_id, 'in', quantity, beforeStock, afterStock, reason, req.admin.username, remark]
      );
    });

    await Logger.operationLog(req.admin.id, '商品入库', 'inventory', `商品ID: ${product_id}, 数量: ${quantity}`, req.ip);
    Response.success(res, null, '入库成功');
  } catch (error) {
    console.error(error);
    Response.error(res, error.message || '入库失败', 500);
  }
});

// 出库操作
router.post('/out', protect, async (req, res) => {
  try {
    const { product_id, quantity, reason, remark } = req.body;
    
    if (!product_id || !quantity) {
      return Response.error(res, '请提供商品ID和数量', 400);
    }

    await transaction(async (conn) => {
      // 查询当前库存
      const [product] = await conn.execute('SELECT stock FROM products WHERE id = ? FOR UPDATE', [product_id]);
      if (!product) throw new Error('商品不存在');

      const beforeStock = product.stock;
      const afterStock = beforeStock - parseInt(quantity);

      if (afterStock < 0) {
        throw new Error('库存不足');
      }

      // 更新商品库存
      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [afterStock, product_id]);

      // 记录库存变动
      await conn.execute(
        'INSERT INTO inventory_records (product_id, type, quantity, before_stock, after_stock, reason, operator, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [product_id, 'out', quantity, beforeStock, afterStock, reason, req.admin.username, remark]
      );
    });

    await Logger.operationLog(req.admin.id, '商品出库', 'inventory', `商品ID: ${product_id}, 数量: ${quantity}`, req.ip);
    Response.success(res, null, '出库成功');
  } catch (error) {
    console.error(error);
    Response.error(res, error.message || '出库失败', 500);
  }
});

// 盘点操作
router.post('/check', protect, async (req, res) => {
  try {
    const { product_id, actual_stock, remark } = req.body;
    
    if (!product_id || actual_stock === undefined) {
      return Response.error(res, '请提供商品ID和实际库存', 400);
    }

    await transaction(async (conn) => {
      // 查询当前库存
      const [product] = await conn.execute('SELECT stock FROM products WHERE id = ? FOR UPDATE', [product_id]);
      if (!product) throw new Error('商品不存在');

      const beforeStock = product.stock;
      const afterStock = parseInt(actual_stock);
      const quantity = afterStock - beforeStock;

      // 更新商品库存
      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [afterStock, product_id]);

      // 记录库存变动
      await conn.execute(
        'INSERT INTO inventory_records (product_id, type, quantity, before_stock, after_stock, reason, operator, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [product_id, 'check', quantity, beforeStock, afterStock, '库存盘点', req.admin.username, remark]
      );
    });

    await Logger.operationLog(req.admin.id, '库存盘点', 'inventory', `商品ID: ${product_id}, 实际库存: ${actual_stock}`, req.ip);
    Response.success(res, null, '盘点成功');
  } catch (error) {
    console.error(error);
    Response.error(res, error.message || '盘点失败', 500);
  }
});

// 获取低库存商品
router.get('/alert', protect, async (req, res) => {
  try {
    const { threshold = 10 } = req.query;
    
    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.stock <= ? AND p.status = 'on_sale'
      ORDER BY p.stock ASC
    `;
    const products = await query(sql, [threshold]);

    Response.success(res, products);
  } catch (error) {
    Response.error(res, '获取低库存商品失败', 500);
  }
});

module.exports = router;

