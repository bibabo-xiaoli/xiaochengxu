const express = require('express');
const router = express.Router();

const { query, transaction } = require('../config/database');
const Response = require('../utils/response');
const { userProtect } = require('../middleware/auth');

// 订单状态：数据库枚举值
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

// 创建订单（小程序用户，多商品）
router.post('/', userProtect, async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const body = req.body || {};
    const items = body.items || [];

    if (!userId) {
      return Response.error(res, '用户未登录', 401);
    }
    if (!Array.isArray(items) || items.length === 0) {
      return Response.error(res, '请提供订单商品信息', 400);
    }

    const receiverName = body.receiver_name || body.receiverName;
    const receiverPhone = body.receiver_phone || body.receiverPhone;
    const receiverAddress = body.receiver_address || body.receiverAddress;

    if (!receiverName || !receiverPhone || !receiverAddress) {
      return Response.error(res, '请完善收货信息', 400);
    }

    // 规范化商品明细并计算金额
    let totalAmount = 0;
    const normalizedItems = [];

    for (const raw of items) {
      if (!raw) continue;
      const productId = raw.productId || raw.product_id;
      const productName = raw.productName || raw.product_name || '';
      const productImage = raw.productImage || raw.product_image || '';
      const priceNum = Number(raw.price || raw.product_price || 0);
      const qtyNum = parseInt(raw.quantity, 10) || 0;

      if (!productId || qtyNum <= 0 || !(priceNum >= 0)) {
        return Response.error(res, '商品信息不合法', 400);
      }

      const subtotal = priceNum * qtyNum;
      totalAmount += subtotal;

      normalizedItems.push({
        productId,
        productName,
        productImage,
        price: priceNum,
        quantity: qtyNum,
        subtotal
      });
    }

    if (!(totalAmount > 0)) {
      return Response.error(res, '订单金额不合法', 400);
    }

    const payAmount = totalAmount;
    const orderNo = generateOrderNo();

    const result = await transaction(async (conn) => {
      const [orderResult] = await conn.query(
        `INSERT INTO orders (
           order_no, user_id, total_amount, pay_amount, status,
           receiver_name, receiver_phone, receiver_address
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)` ,
        [
          orderNo,
          userId,
          totalAmount,
          payAmount,
          DB_STATUS.PENDING,
          receiverName,
          receiverPhone,
          receiverAddress
        ]
      );

      const orderId = orderResult.insertId;

      const insertItemSql = `INSERT INTO order_items (
        order_id, product_id, product_name, product_image,
        product_price, quantity, subtotal_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`;

      for (const item of normalizedItems) {
        await conn.query(insertItemSql, [
          orderId,
          item.productId,
          item.productName,
          item.productImage,
          item.price,
          item.quantity,
          item.subtotal
        ]);
      }

      return { orderId, orderNo, totalAmount, payAmount };
    });

    const data = {
      orderId: result.orderId,
      id: result.orderId,
      orderNo: result.orderNo,
      totalAmount: result.totalAmount,
      payAmount: result.payAmount,
      finalAmount: result.payAmount,
      status: statusDbToString(DB_STATUS.PENDING),
      receiverName,
      receiverPhone,
      receiverAddress
    };

    return Response.success(res, data, '订单创建成功');
  } catch (error) {
    console.error('创建用户订单失败:', error);
    return Response.error(res, '创建订单失败', 500);
  }
});

// 获取当前登录用户的订单列表
router.get('/', userProtect, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status, startDate, endDate } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const limit = parseInt(pageSize, 10) || 10;
    const offset = (pageNum - 1) * limit;

    const whereClauses = ['o.user_id = ?'];
    const params = [req.user.id];

    if (status && status !== '') {
      const dbStatus = statusStringToDb(status);
      if (dbStatus !== undefined) {
        whereClauses.push('o.status = ?');
        params.push(dbStatus);
      }
    }
    if (startDate && endDate) {
      whereClauses.push('o.created_at BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSQL = `SELECT COUNT(*) AS total FROM orders o ${whereSQL}`;
    const [countResult] = await query(countSQL, params);
    const total = (countResult && countResult.total) || 0;

    const sql = `
      SELECT
        o.order_id AS id,
        o.order_no,
        o.total_amount,
        o.pay_amount,
        o.status,
        o.receiver_name,
        o.receiver_phone,
        o.receiver_address,
        o.created_at,
        MIN(oi.product_name) AS first_product_name,
        MIN(oi.product_image) AS first_product_image,
        SUM(oi.quantity) AS total_quantity
      FROM orders o
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      ${whereSQL}
      GROUP BY o.order_id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const orders = await query(sql, [...params, limit, offset]);

    const list = (orders || []).map((o) => ({
      id: o.id,
      order_no: o.order_no,
      total_amount: o.total_amount,
      pay_amount: o.pay_amount,
      final_amount: o.pay_amount || o.total_amount,
      status: statusDbToString(o.status),
      receiver_name: o.receiver_name,
      receiver_phone: o.receiver_phone,
      receiver_address: o.receiver_address,
      created_at: o.created_at,
      first_product_name: o.first_product_name || '',
      first_product_image: o.first_product_image || '',
      total_quantity: o.total_quantity || 0
    }));

    return Response.paginate(res, list, pageNum, limit, total, '获取订单列表成功');
  } catch (error) {
    console.error('获取用户订单列表失败:', error);
    return Response.error(res, '获取订单列表失败', 500);
  }
});

// 获取订单详情
router.get('/:id', userProtect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const orderSql = `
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
        o.updated_at
      FROM orders o
      WHERE o.order_id = ?
    `;

    const [order] = await query(orderSql, [id]);

    if (!order) {
      return Response.error(res, '订单不存在', 404);
    }
    if (order.user_id !== userId) {
      return Response.error(res, '无权查看该订单', 403);
    }

    const itemsSql = `
      SELECT
        oi.order_item_id AS id,
        oi.product_id,
        oi.product_name,
        oi.product_image,
        oi.product_price,
        oi.quantity,
        oi.subtotal_amount
      FROM order_items oi
      WHERE oi.order_id = ?
    `;

    const items = await query(itemsSql, [id]);

    const data = {
      id: order.id,
      orderNo: order.order_no,
      status: statusDbToString(order.status),
      totalAmount: order.total_amount,
      payAmount: order.pay_amount,
      finalAmount: order.pay_amount || order.total_amount,
      receiverName: order.receiver_name,
      receiverPhone: order.receiver_phone,
      receiverAddress: order.receiver_address,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      items: (items || []).map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        productImage: item.product_image,
        price: item.product_price,
        quantity: item.quantity,
        subtotalAmount: item.subtotal_amount
      }))
    };

    return Response.success(res, data, '获取订单详情成功');
  } catch (error) {
    console.error('获取用户订单详情失败:', error);
    return Response.error(res, '获取订单详情失败', 500);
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

