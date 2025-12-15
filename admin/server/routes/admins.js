const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

// 获取管理员列表
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword, role, status } = req.query;
    const offset = (page - 1) * limit;
    let whereClauses = [];
    let params = [];

    if (keyword) {
      whereClauses.push('(username LIKE ? OR nickname LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (role) {
      whereClauses.push('role = ?');
      params.push(role);
    }
    if (status !== undefined) {
      whereClauses.push('status = ?');
      params.push(status);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const [countResult] = await query(`SELECT COUNT(*) as total FROM admins ${whereSQL}`, params);
    const admins = await query(`SELECT id, username, nickname, email, phone, avatar, role, status, last_login_time, last_login_ip, created_at FROM admins ${whereSQL} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, admins, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取管理员列表失败', 500);
  }
});

// 获取管理员详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [admin] = await query('SELECT id, username, nickname, email, phone, avatar, role, status, last_login_time, last_login_ip, created_at FROM admins WHERE id = ?', [req.params.id]);
    if (!admin) return Response.error(res, '管理员不存在', 404);
    Response.success(res, admin);
  } catch (error) {
    Response.error(res, '获取管理员详情失败', 500);
  }
});

// 创建管理员
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { username, password, nickname, email, phone, role } = req.body;
    if (!username || !password) return Response.error(res, '请填写用户名和密码', 400);

    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = `INSERT INTO admins (username, password, nickname, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)`;
    const result = await query(sql, [username, hashedPassword, nickname, email, phone, role || 'operator']);
    
    await Logger.operationLog(req.admin.id, '创建管理员', 'admin', `用户名: ${username}`, req.ip);
    Response.success(res, { id: result.insertId }, '管理员创建成功');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.error(res, '用户名已存在', 400);
    }
    Response.error(res, '创建管理员失败', 500);
  }
});

// 更新管理员
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['nickname', 'email', 'phone', 'avatar', 'role', 'status'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (req.body.password) {
      const hashedPassword = await bcrypt.hash(req.body.password, 10);
      updates.push('password = ?');
      params.push(hashedPassword);
    }

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE admins SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '管理员不存在', 404);

    await Logger.operationLog(req.admin.id, '更新管理员', 'admin', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '管理员更新成功');
  } catch (error) {
    Response.error(res, '更新管理员失败', 500);
  }
});

// 删除管理员
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    if (req.params.id == req.admin.id) {
      return Response.error(res, '不能删除自己', 400);
    }

    const result = await query('DELETE FROM admins WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '管理员不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除管理员', 'admin', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '管理员删除成功');
  } catch (error) {
    Response.error(res, '删除管理员失败', 500);
  }
});

module.exports = router;

