const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// @route   GET /api/users
// @desc    获取用户列表（分页、搜索、筛选）
// @access  Private
router.get('/', protect, async (req, res) => {
  const {
    page = 1,
    limit = 10,
    keyword,
    status,
    level,
    startDate,
    endDate,
  } = req.query;

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;
  const offset = (pageNum - 1) * limitNum;

  let whereClauses = [];
  let params = [];

  if (keyword) {
    whereClauses.push('(nickname LIKE ? OR phone LIKE ? OR email LIKE ?)');
    const searchTerm = `%${keyword}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (status !== undefined && status !== '') {
    whereClauses.push('status = ?');
    params.push(status);
  }

  if (level && level !== '') {
    whereClauses.push('level = ?');
    params.push(level);
  }

  if (startDate && endDate) {
    whereClauses.push('register_time BETWEEN ? AND ?');
    params.push(startDate, endDate);
  }

  const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  try {
    const countSQL = `SELECT COUNT(*) as total FROM users ${whereSQL}`;
    const [countResult] = await query(countSQL, params);
    const total = countResult.total;

    const sql = `
      SELECT id, openid, nickname, avatar, phone, email, gender, birthday,
             points, balance, level, status, register_time, last_login_time,
             total_orders, total_spent, created_at
      FROM users ${whereSQL}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    const users = await query(sql, [...params, limitNum, offset]);

    return Response.paginate(res, users, pageNum, limitNum, total);
  } catch (error) {
    console.error('获取用户列表失败:', error);

    // 兼容小程序用户表结构（users: user_id / wx_openid / wx_unionid / nickname / avatar_url 等）
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      try {
        // 兼容模式下只支持按昵称/手机号关键字搜索，其它筛选条件先忽略
        let legacyWhereClauses = [];
        let legacyParams = [];

        if (keyword) {
          legacyWhereClauses.push('(nickname LIKE ? OR phone LIKE ?)');
          const searchTerm = `%${keyword}%`;
          legacyParams.push(searchTerm, searchTerm);
        }

        const legacyWhereSQL =
          legacyWhereClauses.length > 0 ? 'WHERE ' + legacyWhereClauses.join(' AND ') : '';

        const legacyCountSQL = `SELECT COUNT(*) as total FROM users ${legacyWhereSQL}`;
        const [legacyCountResult] = await query(legacyCountSQL, legacyParams);
        const legacyTotal = legacyCountResult.total;

        const legacySql = `
          SELECT
            user_id      AS id,
            wx_openid    AS openid,
            nickname,
            avatar_url   AS avatar,
            phone,
            gender,
            created_at
          FROM users
          ${legacyWhereSQL}
          ORDER BY created_at DESC
          LIMIT ? OFFSET ?
        `;
        const legacyUsers = await query(legacySql, [...legacyParams, limitNum, offset]);

        const normalized = legacyUsers.map((user) => ({
          ...user,
          // 这些字段在小程序库中没有，补默认值防止前端取值报错
          points: 0,
          balance: 0,
          level: 1,
          status: 1,
          register_time: user.created_at,
          last_login_time: null,
          total_orders: 0,
          total_spent: 0,
          email: user.email || '',
        }));

        return Response.paginate(res, normalized, pageNum, limitNum, legacyTotal);
      } catch (fallbackError) {
        console.error('获取用户列表失败（降级查询失败）:', fallbackError);
      }
    }

    return Response.error(res, '获取用户列表失败', 500);
  }
});

// @route   GET /api/users/:id
// @desc    获取用户详情
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const userSql = `
      SELECT id, openid, nickname, avatar, phone, email, gender, birthday,
             points, balance, level, status, register_time, last_login_time,
             total_orders, total_spent, created_at
      FROM users
      WHERE id = ?
    `;
    const [user] = await query(userSql, [id]);

    if (!user) {
      return Response.error(res, '用户不存在', 404);
    }

    const ordersSql = `
      SELECT id, order_no, total_amount, final_amount, status, created_at
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `;
    const orders = await query(ordersSql, [id]);

    Response.success(res, { user, orders }, '获取成功');
  } catch (error) {
    console.error('获取用户详情失败:', error);
    Response.error(res, '获取用户详情失败', 500);
  }
});

// @route   POST /api/users
// @desc    创建用户（后台手动添加）
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const {
      openid,
      nickname,
      avatar,
      phone,
      email,
      gender,
      birthday,
      level = 1,
      status = 1,
    } = req.body;

    if (!nickname && !phone && !email) {
      return Response.error(res, '请至少填写昵称、手机号或邮箱中的一项', 400);
    }

    const sql = `
      INSERT INTO users (
        openid, nickname, avatar, phone, email, gender, birthday,
        points, balance, level, status, register_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, NOW())
    `;

    const result = await query(sql, [
      openid || null,
      nickname || '',
      avatar || '',
      phone || '',
      email || '',
      gender || null,
      birthday || null,
      level,
      status,
    ]);

    await Logger.operationLog(req.admin.id, '创建用户', 'user', `用户ID: ${result.insertId}`, req.ip);

    Response.success(res, { id: result.insertId }, '用户创建成功');
  } catch (error) {
    console.error('创建用户失败:', error);
    Response.error(res, '创建用户失败', 500);
  }
});

// @route   PUT /api/users/:id
// @desc    更新用户信息
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const allowedFields = [
      'nickname', 'avatar', 'phone', 'email', 'gender', 'birthday',
      'level', 'status'
    ];

    const updates = [];
    const params = [];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(id);
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    const result = await query(sql, params);

    if (result.affectedRows === 0) {
      return Response.error(res, '用户不存在', 404);
    }

    await Logger.operationLog(req.admin.id, '更新用户信息', 'user', `用户ID: ${id}`, req.ip);

    Response.success(res, null, '用户更新成功');
  } catch (error) {
    console.error('更新用户信息失败:', error);
    Response.error(res, '更新用户信息失败', 500);
  }
});

// @route   PUT /api/users/:id/status
// @desc    更新用户状态
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status === undefined) {
      return Response.error(res, '请提供用户状态', 400);
    }

    const sql = 'UPDATE users SET status = ? WHERE id = ?';
    const result = await query(sql, [status, id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '用户不存在', 404);
    }

    await Logger.operationLog(req.admin.id, '更新用户状态', 'user', `用户ID: ${id}, 状态: ${status}`, req.ip);

    Response.success(res, null, '用户状态更新成功');
  } catch (error) {
    console.error('更新用户状态失败:', error);
    Response.error(res, '更新用户状态失败', 500);
  }
});

// @route   PUT /api/users/:id/points
// @desc    调整用户积分
// @access  Private
router.put('/:id/points', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { type, points, reason } = req.body;

    const pointsNum = Number(points);

    if (!type || !['add', 'subtract'].includes(type)) {
      return Response.error(res, '积分调整类型不合法', 400);
    }

    if (!pointsNum || pointsNum <= 0) {
      return Response.error(res, '积分数量必须大于0', 400);
    }

    const userSql = 'SELECT id, points FROM users WHERE id = ?';
    const [user] = await query(userSql, [id]);

    if (!user) {
      return Response.error(res, '用户不存在', 404);
    }

    let newPoints = user.points;
    if (type === 'add') {
      newPoints += pointsNum;
    } else {
      newPoints -= pointsNum;
      if (newPoints < 0) newPoints = 0;
    }

    const updateSql = 'UPDATE users SET points = ? WHERE id = ?';
    await query(updateSql, [newPoints, id]);

    await Logger.operationLog(
      req.admin.id,
      '调整用户积分',
      'user',
      `用户ID: ${id}, 类型: ${type}, 积分: ${pointsNum}, 原因: ${reason || ''}`,
      req.ip
    );

    Response.success(res, { points: newPoints }, '用户积分调整成功');
  } catch (error) {
    console.error('调整用户积分失败:', error);
    Response.error(res, '调整用户积分失败', 500);
  }
});

// @route   GET /api/users/:id/orders
// @desc    获取用户订单历史
// @access  Private
router.get('/:id/orders', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    const countSql = 'SELECT COUNT(*) as total FROM orders WHERE user_id = ?';
    const [countResult] = await query(countSql, [id]);
    const total = countResult.total;

    const sql = `
      SELECT id, order_no, total_amount, final_amount, status, created_at
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    const orders = await query(sql, [id, limitNum, offset]);

    Response.paginate(res, orders, pageNum, limitNum, total);
  } catch (error) {
    console.error('获取用户订单历史失败:', error);
    Response.error(res, '获取用户订单历史失败', 500);
  }
});

// @route   DELETE /api/users/:id
// @desc    删除用户
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const sql = 'DELETE FROM users WHERE id = ?';
    const result = await query(sql, [id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '用户不存在', 404);
    }

    await Logger.operationLog(req.admin.id, '删除用户', 'user', `用户ID: ${id}`, req.ip);

    Response.success(res, null, '用户删除成功');
  } catch (error) {
    console.error('删除用户失败:', error);
    Response.error(res, '删除用户失败', 500);
  }
});

module.exports = router;

