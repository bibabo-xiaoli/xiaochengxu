const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取帮助文章列表
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category } = req.query;
    const offset = (page - 1) * limit;
    let whereClauses = [];
    let params = [];

    if (status !== undefined) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (category) {
      whereClauses.push('category = ?');
      params.push(category);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const [countResult] = await query(`SELECT COUNT(*) as total FROM help_articles ${whereSQL}`, params);
    const articles = await query(`SELECT * FROM help_articles ${whereSQL} ORDER BY sort DESC, created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, articles, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取帮助文章列表失败', 500);
  }
});

// 获取帮助文章详情
router.get('/:id', protect, async (req, res) => {
  try {
    const [article] = await query('SELECT * FROM help_articles WHERE id = ?', [req.params.id]);
    if (!article) return Response.error(res, '帮助文章不存在', 404);
    
    // 增加浏览量
    await query('UPDATE help_articles SET views = views + 1 WHERE id = ?', [req.params.id]);
    
    Response.success(res, article);
  } catch (error) {
    Response.error(res, '获取帮助文章详情失败', 500);
  }
});

// 创建帮助文章
router.post('/', protect, async (req, res) => {
  try {
    const { question, answer, category, sort } = req.body;
    if (!question || !answer) return Response.error(res, '请填写问题和答案', 400);

    const sql = `INSERT INTO help_articles (question, answer, category, sort) VALUES (?, ?, ?, ?)`;
    const result = await query(sql, [question, answer, category || 'other', sort || 0]);
    
    await Logger.operationLog(req.admin.id, '创建帮助文章', 'help', `问题: ${question}`, req.ip);
    Response.success(res, { id: result.insertId }, '帮助文章创建成功');
  } catch (error) {
    Response.error(res, '创建帮助文章失败', 500);
  }
});

// 更新帮助文章
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const fields = ['question', 'answer', 'category', 'status', 'sort'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    params.push(req.params.id);
    const result = await query(`UPDATE help_articles SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return Response.error(res, '帮助文章不存在', 404);

    await Logger.operationLog(req.admin.id, '更新帮助文章', 'help', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '帮助文章更新成功');
  } catch (error) {
    Response.error(res, '更新帮助文章失败', 500);
  }
});

// 删除帮助文章
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await query('DELETE FROM help_articles WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return Response.error(res, '帮助文章不存在', 404);
    
    await Logger.operationLog(req.admin.id, '删除帮助文章', 'help', `ID: ${req.params.id}`, req.ip);
    Response.success(res, null, '帮助文章删除成功');
  } catch (error) {
    Response.error(res, '删除帮助文章失败', 500);
  }
});

module.exports = router;

