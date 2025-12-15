const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

// 获取角色列表
router.get('/', protect, async (req, res) => {
  try {
    const roles = await query('SELECT * FROM roles ORDER BY created_at DESC');
    roles.forEach(role => {
      if (role.permissions) role.permissions = JSON.parse(role.permissions);
    });
    Response.success(res, roles);
  } catch (error) {
    Response.error(res, '获取角色列表失败', 500);
  }
});

// 获取角色详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [role] = await query('SELECT * FROM roles WHERE id = ?', [req.params.id]);
    if (!role) return Response.error(res, '角色不存在', 404);
    if (role.permissions) role.permissions = JSON.parse(role.permissions);
    Response.success(res, role);
  } catch (error) {
    Response.error(res, '获取角色详情失败', 500);
  }
});

// 创建角色
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, code, description, permissions } = req.body;
    if (!name || !code) return Response.error(res, '请填写角色名称和代码', 400);

    const sql = `INSERT INTO roles (name, code, description, permissions) VALUES (?, ?, ?, ?)`;
    const result = await query(sql, [name, code, description, JSON.stringify(permissions || [])]);
    
    await Logger.operationLog(req.admin.id, '创建角色', 'role', `角色: ${name}`, req.ip);
    Response.success(res, { id: result.insertId }, '角色创建成功');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.error(res, '角色代码已存在', 400);
    }
    Response.error(res, '创建角色失败', 500);
  }
});

// 更新角色
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['name', 'description', 'status'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (req.body.permissions !== undefined) {
      updates.push('permissions = ?');
      params.push(JSON.stringify(req.body.permissions));
    }

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE roles SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '角色不存在', 404);

    await Logger.operationLog(req.admin.id, '更新角色', 'role', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '角色更新成功');
  } catch (error) {
    Response.error(res, '更新角色失败', 500);
  }
});

// 删除角色
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    // 检查是否有管理员使用此角色
    const [role] = await query('SELECT code FROM roles WHERE id = ?', [req.params.id]);
    if (!role) return Response.error(res, '角色不存在', 404);

    const [adminCount] = await query('SELECT COUNT(*) as count FROM admins WHERE role = ?', [role.code]);
    if (adminCount.count > 0) {
      return Response.error(res, '该角色下有管理员，无法删除', 400);
    }

    await query('DELETE FROM roles WHERE id = ?', [req.params.id]);
    
    await Logger.operationLog(req.admin.id, '删除角色', 'role', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '角色删除成功');
  } catch (error) {
    Response.error(res, '删除角色失败', 500);
  }
});

module.exports = router;

