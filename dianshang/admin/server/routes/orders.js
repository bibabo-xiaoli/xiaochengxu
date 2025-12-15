const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 订单状态：数字 ←→ 字符串 的映射
const DB_STATUS = {
  PENDING: 0,
  PAID: 1,
  SHIPPED: 2,
  COMPLETED: 3,
  CANCELLED: 4
};

const statusStringToDb = (status) => {
  switch (status) {
    case 'pending':
      return DB_STATUS.PENDING;
    case 'paid':
      return DB_STATUS.PAID;
    case 'shipped':
      return DB_STATUS.SHIPPED;
    case 'completed':
      return DB_STATUS.COMPLETED;
    case 'cancelled':
      return DB_STATUS.CANCELLED;
    default:
      return undefined;
  }
};

const statusDbToString = (status) => {
  switch (status) {
    case DB_STATUS.PENDING:
      return 'pending';
    case DB_STATUS.PAID:
      return 'paid';
    case DB_STATUS.SHIPPED:
      return 'shipped';
    case DB_STATUS.COMPLETED:
      return 'completed';
    case DB_STATUS.CANCELLED:
      return 'cancelled';
    default:
      return 'pending';
  }
};

// @route   GET /api/orders
// @desc    获取订单列表（分页、搜索、筛选）
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      order_no,
      keyword,
      status,
      startDate,
      endDate,
      userId,
      user_id
    } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * pageSize;

    let whereClauses = [];
    let params = [];

    if (order_no || keyword) {
      whereClauses.push('o.order_no LIKE ?');
      params.push(`%${order_no || keyword}%`);
    }

    if (status && status !== '') {
      const dbStatus = statusStringToDb(status);
      if (dbStatus !== undefined) {
        whereClauses.push('o.status = ?');
        params.push(dbStatus);
      }
    }

    const filterUserId = userId || user_id;
    if (filterUserId) {
      whereClauses.push('o.user_id = ?');
      params.push(filterUserId);
    }

    if (startDate && endDate) {
      whereClauses.push('o.created_at BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    // 查询总数
    const countSQL = `SELECT COUNT(*) as total FROM orders o ${whereSQL}`;
    const [countResult] = await query(countSQL, params);
    const total = countResult.total;

    // 查询订单列表（使用小程序 orders/users 表结构）
    const sql = `
      SELECT
        o.order_id AS id,
        o.order_no,
        o.user_id,
        o.total_amount,
        o.pay_amount,
        o.status,
        o.created_at,
        u.nickname,
        u.phone,
        u.avatar_url AS avatar
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      ${whereSQL}
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const orders = await query(sql, [...params, pageSize, offset]);

    // 将数字状态转换成前端使用的字符串状态
    const normalized = orders.map(o => ({
      ...o,
      status: statusDbToString(o.status)
    }));

    return Response.paginate(res, normalized, pageNum, pageSize, total);
  } catch (error) {
    console.error('获取订单列表失败:', error);
    return Response.error(res, '获取订单列表失败', 500);
  }
});

// @route   POST /api/orders
// @desc    创建订单（这里主要给后台模拟使用，如需真实小程序下单建议用小程序端接口）
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const body = req.body || {};
    const {
      user_id,
      items,
      total_amount,
      pay_amount,
      receiver_name,
      receiver_phone,
      receiver_address
    } = body;

    if (!user_id || !items || !Array.isArray(items) || !items.length) {
      return Response.error(res, '请提供用户和商品信息', 400);
    }

    const totalAmountNum = Number(total_amount || 0);
    const payAmountNum = Number(pay_amount || totalAmountNum || 0);

    if (!(totalAmountNum >= 0) || !(payAmountNum >= 0)) {
      return Response.error(res, '订单金额不合法', 400);
    }

    if (!receiver_name || !receiver_phone || !receiver_address) {
      return Response.error(res, '请完善收货信息', 400);
    }

    const orderNo = generateOrderNo();

    const insertSql = `
      INSERT INTO orders (
        order_no,
        user_id,
        total_amount,
        pay_amount,
        status,
        receiver_name,
        receiver_phone,
        receiver_address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await query(insertSql, [
      orderNo,
      user_id,
      totalAmountNum,
      payAmountNum,
      DB_STATUS.PENDING,
      receiver_name,
      receiver_phone,
      receiver_address
    ]);

    try {
      await Logger.operationLog(
        req.admin && req.admin.id,
        '创建订单',
        'order',
        `订单号: ${orderNo}`,
        req.ip
      );
    } catch (logError) {
      console.error('记录创建订单操作日志失败:', logError);
    }

    return Response.success(
      res,
      {
        id: result.insertId,
        order_no: orderNo,
        status: 'pending',
        total_amount: totalAmountNum,
        pay_amount: payAmountNum
      },
      '订单创建成功'
    );
  } catch (error) {
    console.error('创建订单失败:', error);
    return Response.error(res, '创建订单失败', 500);
  }
});


// @route   GET /api/orders/:id
// @desc    获取订单详情
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT
        o.order_id AS id,
        o.order_no,
        o.user_id,
        o.total_amount,
        o.pay_amount,
        o.status,
        o.receiver_name,
        o.receiver_phone,
        o.receiver_address,
        o.created_at,
        o.updated_at,
        u.nickname,
        u.phone,
        u.avatar_url AS avatar
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      WHERE o.order_id = ?
    `;
    const [order] = await query(sql, [id]);

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }

    // 将数字状态转成字符串状态
    order.status = statusDbToString(order.status);

    return Response.success(res, order);
  } catch (error) {
    console.error('获取订单详情失败:', error);
    return Response.error(res, '获取订单详情失败', 500);
  }
});

// @route   PUT /api/orders/:id/status
// @desc    更新订单状态
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return Response.error(res, '请提供订单状态', 400);
    }

    const dbStatus = statusStringToDb(status);
    if (dbStatus === undefined) {
      return Response.error(res, '无效的订单状态', 400);
    }

    const sql = `UPDATE orders SET status = ? WHERE order_id = ?`;
    const result = await query(sql, [dbStatus, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '更新订单状态', 'order', `订单ID: ${id}, 状态: ${status}`, req.ip);
    } catch (logError) {
      console.error('记录更新订单状态操作日志失败:', logError);
    }

    return Response.success(res, null, '订单状态更新成功');
  } catch (error) {
    console.error('更新订单状态失败:', error);
    return Response.error(res, '更新订单状态失败', 500);
  }
});

// @route   PUT /api/orders/:id/amount
// @desc    修改待付款订单金额
// @access  Private
router.put('/:id/amount', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { newTotalAmount, reason } = req.body || {};

    const amountNum = Number(newTotalAmount);
    if (!(amountNum > 0)) {
      return Response.error(res, '请输入合法的订单金额', 400);
    }

    // 查询订单并校验状态
    const [order] = await query(
      `SELECT order_id, total_amount, pay_amount, status FROM orders WHERE order_id = ?`,
      [id]
    );

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }

    if (order.status !== DB_STATUS.PENDING) {
      return Response.error(res, '仅待付款订单可修改金额', 400);
    }

    const updateSql = `
      UPDATE orders
      SET total_amount = ?, pay_amount = ?
      WHERE order_id = ?
    `;

    const result = await query(updateSql, [amountNum, amountNum, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(
        req.admin && req.admin.id,
        '修改订单金额',
        'order',
        `订单ID: ${id}, 原金额: ${order.total_amount}, 新金额: ${amountNum}, 原因: ${reason || ''}`,
        req.ip
      );
    } catch (logError) {
      console.error('记录修改订单金额操作日志失败:', logError);
    }

    return Response.success(res, null, '订单金额修改成功');
  } catch (error) {
    console.error('修改订单金额失败:', error);
    return Response.error(res, '修改订单金额失败', 500);
  }
});

// @route   PUT /api/orders/:id/ship
// @desc    后台发货（简化版：仅更新状态，不真正对接物流系统）
// @access  Private
router.put('/:id/ship', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const sql = `UPDATE orders SET status = ? WHERE order_id = ?`;
    const result = await query(sql, [DB_STATUS.SHIPPED, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '订单发货', 'order', `订单ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录订单发货操作日志失败:', logError);
    }

    return Response.success(res, null, '发货成功');
  } catch (error) {
    console.error('更新物流信息失败:', error);
    return Response.error(res, '更新物流信息失败', 500);
  }
});

// @route   PUT /api/orders/:id/cancel
// @desc    取消订单
// @access  Private
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const sql = `UPDATE orders SET status = ? WHERE order_id = ?`;
    const result = await query(sql, [DB_STATUS.CANCELLED, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '取消订单', 'order', `订单ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录取消订单操作日志失败:', logError);
    }

    return Response.success(res, null, '订单已取消');
  } catch (error) {
    console.error('取消订单失败:', error);
    return Response.error(res, '取消订单失败', 500);
  }
});

// @route   PUT /api/orders/:id/refund
// @desc    处理退款（当前表结构未包含退款字段，这里仅示意）
// @access  Private
router.put('/:id/refund', protect, async (req, res) => {
  try {
    const { id } = req.params;

    // 简化：直接把状态改回已取消
    const sql = `UPDATE orders SET status = ? WHERE order_id = ?`;
    const result = await query(sql, [DB_STATUS.CANCELLED, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '订单退款', 'order', `订单ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录订单退款操作日志失败:', logError);
    }

    return Response.success(res, null, '退款处理成功');
  } catch (error) {
    console.error('处理退款失败:', error);
    return Response.error(res, '处理退款失败', 500);
  }
});

// @route   DELETE /api/orders/:id
// @desc    删除订单
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const sql = 'DELETE FROM orders WHERE order_id = ?';
    const result = await query(sql, [id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '订单不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '删除订单', 'order', `订单ID: ${id}`, req.ip);
    } catch (logError) {
      console.error('记录删除订单操作日志失败:', logError);
    }

    return Response.success(res, null, '订单删除成功');
  } catch (error) {
    console.error('删除订单失败:', error);
    return Response.error(res, '删除订单失败', 500);
  }
});

function generateOrderNo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `${y}${m}${d}${h}${mi}${s}${rand}`;
}


module.exports = router;

