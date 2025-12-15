const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 首页服务条配置接口
// 用于管理小程序首页顶部的“平台资质公示”及下方服务标签文案

// 获取首页服务配置列表（对小程序公开，不需要登录）
router.get('/', async (req, res) => {
  try {
    const { status, type } = req.query;
    const whereClauses = [];
    const params = [];

    if (status !== undefined) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (type) {
      whereClauses.push('type = ?');
      params.push(type);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const sql = `
      SELECT
        id,
        type,
        title,
        description,
        icon,
        link,
        link_type,
        sort,
        status
      FROM home_services
      ${whereSQL}
      ORDER BY type ASC, sort DESC, id ASC
    `;

    const items = await query(sql, params);
    return Response.success(res, items);
  } catch (error) {
    console.error('获取首页服务配置失败:', error);
    return Response.error(res, '获取首页服务配置失败', 500);
  }
});

// 创建首页服务项（仅后台管理端，需登录）
router.post('/', protect, async (req, res) => {
  try {
    const { type, title, description, icon, link, link_type, sort, status } = req.body;

    if (!type || !title) {
      return Response.error(res, '请填写类型和标题', 400);
    }

    const sql = `
      INSERT INTO home_services (type, title, description, icon, link, link_type, sort, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await query(sql, [
      type,
      title,
      description || null,
      icon || null,
      link || null,
      link_type || 'none',
      sort || 0,
      status !== undefined ? status : 1
    ]);

    try {
      await Logger.operationLog(
        req.admin && req.admin.id,
        '创建首页服务项',
        'home_service',
        `标题: ${title}`,
        req.ip
      );
    } catch (logError) {
      console.error('记录创建首页服务项操作日志失败:', logError);
    }

    return Response.success(res, { id: result.insertId }, '首页服务项创建成功');
  } catch (error) {
    console.error('创建首页服务项失败:', error);
    return Response.error(res, '创建首页服务项失败', 500);
  }
});

// 更新首页服务项（仅后台管理端，需登录）
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['type', 'title', 'description', 'icon', 'link', 'link_type', 'sort', 'status'];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(req.params.id);
    const sql = `UPDATE home_services SET ${updates.join(', ')} WHERE id = ?`;
    const result = await query(sql, params);

    if (result.affectedRows === 0) {
      return Response.error(res, '首页服务项不存在', 404);
    }

    try {
      await Logger.operationLog(
        req.admin && req.admin.id,
        '更新首页服务项',
        'home_service',
        `ID: ${req.params.id}`,
        req.ip
      );
    } catch (logError) {
      console.error('记录更新首页服务项操作日志失败:', logError);
    }

    return Response.success(res, null, '首页服务项更新成功');
  } catch (error) {
    console.error('更新首页服务项失败:', error);
    return Response.error(res, '更新首页服务项失败', 500);
  }
});

// 删除首页服务项（仅后台管理端，需登录）
router.delete('/:id', protect, async (req, res) => {
  try {
    const sql = 'DELETE FROM home_services WHERE id = ?';
    const result = await query(sql, [req.params.id]);

    if (result.affectedRows === 0) {
      return Response.error(res, '首页服务项不存在', 404);
    }

    try {
      await Logger.operationLog(
        req.admin && req.admin.id,
        '删除首页服务项',
        'home_service',
        `ID: ${req.params.id}`,
        req.ip
      );
    } catch (logError) {
      console.error('记录删除首页服务项操作日志失败:', logError);
    }

    return Response.success(res, null, '首页服务项删除成功');
  } catch (error) {
    console.error('删除首页服务项失败:', error);
    return Response.error(res, '删除首页服务项失败', 500);
  }
});

module.exports = router;

