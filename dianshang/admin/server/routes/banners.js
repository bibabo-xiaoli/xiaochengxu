const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取轮播图列表（对前台小程序开放，不需要登录）
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const whereSQL = status !== undefined ? 'WHERE status = ?' : '';
    const params = status !== undefined ? [status] : [];

    // 兼容小程序 banners 表结构（banner_id/image_url）
    const sql = `
      SELECT
        banner_id AS id,
        title,
        image_url AS image,
        status,
        created_at,
        updated_at
      FROM banners
      ${whereSQL}
      ORDER BY banner_id DESC
    `;
    const banners = await query(sql, params);
    return Response.success(res, banners);
  } catch (error) {
    console.error('获取轮播图列表失败:', error);
    return Response.error(res, '获取轮播图列表失败', 500);
  }
});

// 获取轮播图详情
router.get('/:id', protect, async (req, res) => {
  try {
    const sql = `
      SELECT
        banner_id AS id,
        title,
        image_url AS image,
        status,
        created_at,
        updated_at
      FROM banners
      WHERE banner_id = ?
    `;
    const [banner] = await query(sql, [req.params.id]);
    if (!banner) return Response.error(res, '轮播图不存在', 404);
    return Response.success(res, banner);
  } catch (error) {
    console.error('获取轮播图详情失败:', error);
    return Response.error(res, '获取轮播图详情失败', 500);
  }
});

// 创建轮播图
router.post('/', protect, async (req, res) => {
  try {
    const { title, image, status = 1 } = req.body;
    if (!image) return Response.error(res, '请上传轮播图图片', 400);

    const sql = `INSERT INTO banners (title, image_url, status) VALUES (?, ?, ?)`;
    const result = await query(sql, [title || '', image, status]);

    try {
      await Logger.operationLog(req.admin.id, '创建轮播图', 'banner', `标题: ${title}`, req.ip);
    } catch (logError) {
      console.error('记录创建轮播图操作日志失败:', logError);
    }

    return Response.success(res, { id: result.insertId }, '轮播图创建成功');
  } catch (error) {
    console.error('创建轮播图失败:', error);
    return Response.error(res, '创建轮播图失败', 500);
  }
});

// 更新轮播图
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];

    if (req.body.title !== undefined) {
      updates.push('title = ?');
      params.push(req.body.title);
    }
    if (req.body.image !== undefined) {
      updates.push('image_url = ?');
      params.push(req.body.image);
    }
    if (req.body.status !== undefined) {
      updates.push('status = ?');
      params.push(req.body.status);
    }

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(req.params.id);
    const sql = `UPDATE banners SET ${updates.join(', ')} WHERE banner_id = ?`;
    const result = await query(sql, params);
    if (result.affectedRows === 0) {
      return Response.error(res, '轮播图不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '更新轮播图', 'banner', `ID: ${req.params.id}`, req.ip);
    } catch (logError) {
      console.error('记录更新轮播图操作日志失败:', logError);
    }

    return Response.success(res, null, '轮播图更新成功');
  } catch (error) {
    console.error('更新轮播图失败:', error);
    return Response.error(res, '更新轮播图失败', 500);
  }
});

// 删除轮播图
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM banners WHERE banner_id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return Response.error(res, '轮播图不存在', 404);
    }

    try {
      await Logger.operationLog(req.admin.id, '删除轮播图', 'banner', `ID: ${req.params.id}`, req.ip);
    } catch (logError) {
      console.error('记录删除轮播图操作日志失败:', logError);
    }

    return Response.success(res, null, '轮播图删除成功');
  } catch (error) {
    console.error('删除轮播图失败:', error);
    return Response.error(res, '删除轮播图失败', 500);
  }
});

module.exports = router;

