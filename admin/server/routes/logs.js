const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const { protect } = require('../middleware/auth');

// 获取操作日志列表
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, module, action, user_id, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    let whereClauses = [];
    let params = [];

    if (module) {
      whereClauses.push('module = ?');
      params.push(module);
    }
    if (action) {
      whereClauses.push('action LIKE ?');
      params.push(`%${action}%`);
    }
    if (user_id) {
      whereClauses.push('user_id = ?');
      params.push(user_id);
    }
    if (startDate && endDate) {
      whereClauses.push('created_at BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    const [countResult] = await query(`SELECT COUNT(*) as total FROM operation_logs ${whereSQL}`, params);
    const logs = await query(`SELECT * FROM operation_logs ${whereSQL} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);

    Response.paginate(res, logs, page, limit, countResult.total);
  } catch (error) {
    Response.error(res, '获取日志列表失败', 500);
  }
});

// 清除旧日志
router.delete('/clear', protect, async (req, res) => {
  try {
    const { days = 30 } = req.body;
    const date = new Date();
    date.setDate(date.getDate() - days);

    await query('DELETE FROM operation_logs WHERE created_at < ?', [date]);
    await query('DELETE FROM login_logs WHERE created_at < ?', [date]);

    Response.success(res, null, '日志清除成功');
  } catch (error) {
    Response.error(res, '清除日志失败', 500);
  }
});

module.exports = router;

