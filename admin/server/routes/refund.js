const express = require('express');
const router = express.Router();

const { query } = require('../config/database');
const Response = require('../utils/response');
const { userProtect, protect } = require('../middleware/auth');

// 退款状态枚举
const REFUND_STATUS = {
  PENDING: 0,      // 待审核
  APPROVED: 1,     // 已同意
  REJECTED: 2,     // 已拒绝
  COMPLETED: 3     // 已完成退款
};

// 订单状态枚举
const ORDER_STATUS = {
  PENDING: 0,
  PAID: 1,
  SHIPPED: 2,
  COMPLETED: 3,
  CANCELLED: 4
};

// @route   POST /api/refund/apply
// @desc    用户申请退款
// @access  Private (用户登录)
router.post('/apply', userProtect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderId, reason, refundAmount, images } = req.body;

    if (!orderId) {
      return Response.error(res, '缺少订单ID', 400);
    }
    if (!reason) {
      return Response.error(res, '请填写退款原因', 400);
    }

    // 查询订单
    const [order] = await query(
      'SELECT order_id, order_no, user_id, pay_amount, status FROM orders WHERE order_id = ?',
      [orderId]
    );

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }
    if (order.user_id !== userId) {
      return Response.error(res, '无权操作此订单', 403);
    }

    // 只有已支付、已发货、已完成的订单才能申请退款
    if (order.status < ORDER_STATUS.PAID) {
      return Response.error(res, '订单未支付，无需退款', 400);
    }
    if (order.status === ORDER_STATUS.CANCELLED) {
      return Response.error(res, '订单已取消，无法申请退款', 400);
    }

    // 检查是否已有待处理的退款申请
    const [existingRefund] = await query(
      'SELECT id FROM refund_requests WHERE order_id = ? AND status = ?',
      [orderId, REFUND_STATUS.PENDING]
    );
    if (existingRefund) {
      return Response.error(res, '该订单已有待处理的退款申请', 400);
    }

    // 退款金额校验
    const amount = refundAmount ? parseFloat(refundAmount) : order.pay_amount;
    if (amount <= 0 || amount > order.pay_amount) {
      return Response.error(res, '退款金额不合法', 400);
    }

    // 创建退款申请
    const insertSql = `
      INSERT INTO refund_requests (
        order_id, user_id, refund_amount, reason, images, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, NOW())
    `;
    const result = await query(insertSql, [
      orderId,
      userId,
      amount,
      reason,
      images ? JSON.stringify(images) : null,
      REFUND_STATUS.PENDING
    ]);

    return Response.success(res, {
      refundId: result.insertId,
      orderId: orderId,
      refundAmount: amount,
      status: 'pending'
    }, '退款申请提交成功');

  } catch (error) {
    console.error('申请退款失败:', error);
    return Response.error(res, '申请退款失败', 500);
  }
});

// @route   GET /api/refund/my
// @desc    获取用户的退款申请列表
// @access  Private (用户登录)
router.get('/my', userProtect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    const [countResult] = await query(
      'SELECT COUNT(*) AS total FROM refund_requests WHERE user_id = ?',
      [userId]
    );
    const total = countResult.total || 0;

    const sql = `
      SELECT r.*, o.order_no, o.pay_amount AS order_amount
      FROM refund_requests r
      LEFT JOIN orders o ON r.order_id = o.order_id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const list = await query(sql, [userId, parseInt(pageSize), offset]);

    const statusMap = { 0: 'pending', 1: 'approved', 2: 'rejected', 3: 'completed' };
    const formatted = list.map(item => ({
      id: item.id,
      orderId: item.order_id,
      orderNo: item.order_no,
      orderAmount: item.order_amount,
      refundAmount: item.refund_amount,
      reason: item.reason,
      status: statusMap[item.status] || 'pending',
      statusText: ['待审核', '已同意', '已拒绝', '退款完成'][item.status] || '待审核',
      rejectReason: item.reject_reason,
      createdAt: item.created_at,
      updatedAt: item.updated_at
    }));

    return Response.paginate(res, formatted, page, pageSize, total);
  } catch (error) {
    console.error('获取退款列表失败:', error);
    return Response.error(res, '获取退款列表失败', 500);
  }
});

// @route   GET /api/refund/order/:orderId
// @desc    获取订单的退款申请状态
// @access  Private (用户登录)
router.get('/order/:orderId', userProtect, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    const [refund] = await query(
      `SELECT r.*, o.order_no
       FROM refund_requests r
       LEFT JOIN orders o ON r.order_id = o.order_id
       WHERE r.order_id = ? AND r.user_id = ?
       ORDER BY r.created_at DESC LIMIT 1`,
      [orderId, userId]
    );

    if (!refund) {
      return Response.success(res, { hasRefund: false });
    }

    const statusMap = { 0: 'pending', 1: 'approved', 2: 'rejected', 3: 'completed' };
    return Response.success(res, {
      hasRefund: true,
      refund: {
        id: refund.id,
        orderId: refund.order_id,
        orderNo: refund.order_no,
        refundAmount: refund.refund_amount,
        reason: refund.reason,
        status: statusMap[refund.status] || 'pending',
        statusText: ['待审核', '已同意', '已拒绝', '退款完成'][refund.status] || '待审核',
        rejectReason: refund.reject_reason,
        createdAt: refund.created_at
      }
    });
  } catch (error) {
    console.error('获取退款状态失败:', error);
    return Response.error(res, '获取退款状态失败', 500);
  }
});

// @route   POST /api/refund/cancel/:refundId
// @desc    用户取消退款申请
// @access  Private (用户登录)
router.post('/cancel/:refundId', userProtect, async (req, res) => {
  try {
    const { refundId } = req.params;
    const userId = req.user.id;

    const [refund] = await query(
      'SELECT id, user_id, status FROM refund_requests WHERE id = ?',
      [refundId]
    );

    if (!refund) {
      return Response.error(res, '退款申请不存在', 404);
    }
    if (refund.user_id !== userId) {
      return Response.error(res, '无权操作', 403);
    }
    if (refund.status !== REFUND_STATUS.PENDING) {
      return Response.error(res, '只能取消待审核的退款申请', 400);
    }

    await query('DELETE FROM refund_requests WHERE id = ?', [refundId]);

    return Response.success(res, null, '退款申请已取消');
  } catch (error) {
    console.error('取消退款申请失败:', error);
    return Response.error(res, '取消退款申请失败', 500);
  }
});

// ================ 管理员接口 ================

// @route   GET /api/refund/list
// @desc    管理员获取所有退款申请
// @access  Private (管理员)
router.get('/list', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereSql = '';
    const params = [];
    if (status !== undefined && status !== '') {
      whereSql = 'WHERE r.status = ?';
      params.push(parseInt(status));
    }

    const [countResult] = await query(
      `SELECT COUNT(*) AS total FROM refund_requests r ${whereSql}`,
      params
    );
    const total = countResult.total || 0;

    const sql = `
      SELECT r.*, o.order_no, o.pay_amount AS order_amount, u.nickname, u.phone
      FROM refund_requests r
      LEFT JOIN orders o ON r.order_id = o.order_id
      LEFT JOIN users u ON r.user_id = u.id
      ${whereSql}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const list = await query(sql, [...params, parseInt(limit), offset]);

    const statusMap = { 0: 'pending', 1: 'approved', 2: 'rejected', 3: 'completed' };
    const formatted = list.map(item => ({
      id: item.id,
      orderId: item.order_id,
      orderNo: item.order_no,
      userId: item.user_id,
      userName: item.nickname || '',
      userPhone: item.phone || '',
      orderAmount: item.order_amount,
      refundAmount: item.refund_amount,
      reason: item.reason,
      images: item.images ? JSON.parse(item.images) : [],
      status: statusMap[item.status] || 'pending',
      statusText: ['待审核', '已同意', '已拒绝', '退款完成'][item.status] || '待审核',
      rejectReason: item.reject_reason,
      createdAt: item.created_at,
      updatedAt: item.updated_at
    }));

    return Response.paginate(res, formatted, page, limit, total);
  } catch (error) {
    console.error('获取退款列表失败:', error);
    return Response.error(res, '获取退款列表失败', 500);
  }
});

// @route   PUT /api/refund/:id/approve
// @desc    管理员同意退款
// @access  Private (管理员)
router.put('/:id/approve', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const [refund] = await query('SELECT * FROM refund_requests WHERE id = ?', [id]);
    if (!refund) {
      return Response.error(res, '退款申请不存在', 404);
    }
    if (refund.status !== REFUND_STATUS.PENDING) {
      return Response.error(res, '该申请已处理', 400);
    }

    await query(
      'UPDATE refund_requests SET status = ?, updated_at = NOW() WHERE id = ?',
      [REFUND_STATUS.APPROVED, id]
    );

    // 更新订单状态（可选：标记为退款中）
    await query(
      'UPDATE orders SET refund_status = 1 WHERE order_id = ?',
      [refund.order_id]
    );

    return Response.success(res, null, '已同意退款申请');
  } catch (error) {
    console.error('同意退款失败:', error);
    return Response.error(res, '操作失败', 500);
  }
});

// @route   PUT /api/refund/:id/reject
// @desc    管理员拒绝退款
// @access  Private (管理员)
router.put('/:id/reject', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectReason } = req.body;

    const [refund] = await query('SELECT * FROM refund_requests WHERE id = ?', [id]);
    if (!refund) {
      return Response.error(res, '退款申请不存在', 404);
    }
    if (refund.status !== REFUND_STATUS.PENDING) {
      return Response.error(res, '该申请已处理', 400);
    }

    await query(
      'UPDATE refund_requests SET status = ?, reject_reason = ?, updated_at = NOW() WHERE id = ?',
      [REFUND_STATUS.REJECTED, rejectReason || '', id]
    );

    return Response.success(res, null, '已拒绝退款申请');
  } catch (error) {
    console.error('拒绝退款失败:', error);
    return Response.error(res, '操作失败', 500);
  }
});

module.exports = router;

