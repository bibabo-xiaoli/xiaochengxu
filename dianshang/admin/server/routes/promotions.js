const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取促销活动列表
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type } = req.query;
    const offset = (page - 1) * limit;
    let whereClauses = [];
    let params = [];

    if (status !== undefined) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (type) {
      whereClauses.push('type = ?');
      params.push(type);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const [countResult] = await query(`SELECT COUNT(*) as total FROM promotions ${whereSQL}`, params);
    const promotions = await query(
      `SELECT * FROM promotions ${whereSQL} ORDER BY sort DESC, created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset],
    );

    promotions.forEach((promo) => {
      // MySQL JSON 字段在 mysql2 中已经会自动解析为对象/数组，这里需要避免重复 JSON.parse
      if (promo.products && typeof promo.products === 'string') {
        try {
          promo.products = JSON.parse(promo.products);
        } catch {
          // 如果解析失败，保持原值，避免直接导致接口 500
        }
      }
      if (promo.rules && typeof promo.rules === 'string') {
        try {
          promo.rules = JSON.parse(promo.rules);
        } catch {
          // 同上，解析失败时不影响接口返回
        }
      }
    });

    Response.paginate(res, promotions, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取促销活动列表失败', 500);
  }
});

// 获取促销活动详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [promotion] = await query('SELECT * FROM promotions WHERE id = ?', [req.params.id]);
    if (!promotion) return Response.error(res, '促销活动不存在', 404);

    if (promotion.products && typeof promotion.products === 'string') {
      try {
        promotion.products = JSON.parse(promotion.products);
      } catch {
        // 忽略解析错误
      }
    }
    if (promotion.rules && typeof promotion.rules === 'string') {
      try {
        promotion.rules = JSON.parse(promotion.rules);
      } catch {
        // 忽略解析错误
      }
    }

    Response.success(res, promotion);
  } catch (error) {
    Response.error(res, '获取促销活动详情失败', 500);
  }
});

// 创建促销活动
router.post('/', protect, async (req, res) => {
  try {
    const { name, type, description, banner, products, rules, start_time, end_time, sort } = req.body;
    if (!name || !type) return Response.error(res, '请填写活动名称和类型', 400);

    const sql = `INSERT INTO promotions (name, type, description, banner, products, rules, start_time, end_time, sort) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const result = await query(sql, [name, type, description, banner, JSON.stringify(products || []), JSON.stringify(rules || {}), start_time, end_time, sort || 0]);
    
    await Logger.operationLog(req.admin.id, '创建促销活动', 'promotion', `活动: ${name}`, req.ip);
    Response.success(res, { id: result.insertId }, '促销活动创建成功');
  } catch (error) {
    Response.error(res, '创建促销活动失败', 500);
  }
});

// 更新促销活动
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['name', 'type', 'description', 'banner', 'start_time', 'end_time', 'status', 'sort'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (req.body.products !== undefined) {
      updates.push('products = ?');
      params.push(JSON.stringify(req.body.products));
    }
    if (req.body.rules !== undefined) {
      updates.push('rules = ?');
      params.push(JSON.stringify(req.body.rules));
    }

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE promotions SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '促销活动不存在', 404);

    await Logger.operationLog(req.admin.id, '更新促销活动', 'promotion', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '促销活动更新成功');
  } catch (error) {
    Response.error(res, '更新促销活动失败', 500);
  }
});

// 删除促销活动
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM promotions WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '促销活动不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除促销活动', 'promotion', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '促销活动删除成功');
  } catch (error) {
    Response.error(res, '删除促销活动失败', 500);
  }
});

module.exports = router;

