const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取优惠券列表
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
    const [countResult] = await query(`SELECT COUNT(*) as total FROM coupons ${whereSQL}`, params);
    const coupons = await query(`SELECT * FROM coupons ${whereSQL} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, coupons, page, limit, countResult.total);
  } catch (error) {
    console.error(error);
    Response.error(res, '获取优惠券列表失败', 500);
  }
});

// 获取优惠券详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [coupon] = await query('SELECT * FROM coupons WHERE id = ?', [req.params.id]);
    if (!coupon) return Response.error(res, '优惠券不存在', 404);
    Response.success(res, coupon);
  } catch (error) {
    Response.error(res, '获取优惠券详情失败', 500);
  }
});

// 创建优惠券
router.post('/', protect, async (req, res) => {
  try {
    const { name, code, type, value, min_amount, max_discount, total_quantity, per_user_limit, start_time, end_time, description } = req.body;
    if (!name || !type || !value) return Response.error(res, '请填写必填字段', 400);

    const sql = `INSERT INTO coupons (name, code, type, value, min_amount, max_discount, total_quantity, per_user_limit, start_time, end_time, description) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const result = await query(sql, [name, code, type, value, min_amount || 0, max_discount, total_quantity || 0, per_user_limit || 1, start_time, end_time, description]);
    
    await Logger.operationLog(req.admin.id, '创建优惠券', 'coupon', `优惠券: ${name}`, req.ip);
    Response.success(res, { id: result.insertId }, '优惠券创建成功');
  } catch (error) {
    console.error(error);
    Response.error(res, '创建优惠券失败', 500);
  }
});

// 更新优惠券
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['name', 'code', 'type', 'value', 'min_amount', 'max_discount', 'total_quantity', 'per_user_limit', 'start_time', 'end_time', 'status', 'description'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE coupons SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '优惠券不存在', 404);

    await Logger.operationLog(req.admin.id, '更新优惠券', 'coupon', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '优惠券更新成功');
  } catch (error) {
    Response.error(res, '更新优惠券失败', 500);
  }
});

// 删除优惠券
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM coupons WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '优惠券不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除优惠券', 'coupon', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '优惠券删除成功');
  } catch (error) {
    Response.error(res, '删除优惠券失败', 500);
  }
});

module.exports = router;

