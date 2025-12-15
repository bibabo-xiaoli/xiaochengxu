const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取公告列表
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
    const [countResult] = await query(`SELECT COUNT(*) as total FROM announcements ${whereSQL}`, params);
    const announcements = await query(`SELECT * FROM announcements ${whereSQL} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, announcements, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取公告列表失败', 500);
  }
});

// 获取公告详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [announcement] = await query('SELECT * FROM announcements WHERE id = ?', [req.params.id]);
    if (!announcement) return Response.error(res, '公告不存在', 404);
    
    // 增加浏览量
    await query('UPDATE announcements SET views = views + 1 WHERE id = ?', [req.params.id]);
    
    Response.success(res, announcement);
  } catch (error) {
    Response.error(res, '获取公告详情失败', 500);
  }
});

// 创建公告
router.post('/', protect, async (req, res) => {
  try {
    const { title, content, type, publish_time } = req.body;
    if (!title || !content) return Response.error(res, '请填写公告标题和内容', 400);

    const sql = `INSERT INTO announcements (title, content, type, publish_time) VALUES (?, ?, ?, ?)`;
    const result = await query(sql, [title, content, type || 'notice', publish_time || new Date()]);
    
    await Logger.operationLog(req.admin.id, '创建公告', 'announcement', `标题: ${title}`, req.ip);
    Response.success(res, { id: result.insertId }, '公告创建成功');
  } catch (error) {
    Response.error(res, '创建公告失败', 500);
  }
});

// 更新公告
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['title', 'content', 'type', 'status', 'publish_time'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE announcements SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '公告不存在', 404);

    await Logger.operationLog(req.admin.id, '更新公告', 'announcement', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '公告更新成功');
  } catch (error) {
    Response.error(res, '更新公告失败', 500);
  }
});

// 删除公告
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM announcements WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '公告不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除公告', 'announcement', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '公告删除成功');
  } catch (error) {
    Response.error(res, '删除公告失败', 500);
  }
});

module.exports = router;

