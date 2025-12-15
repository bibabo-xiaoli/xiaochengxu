const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// 获取关于我们信息
router.get('/', protect, async (req, res) => {
  try {
    const [about] = await query('SELECT * FROM about LIMIT 1');
    
    if (!about) {
      // 如果不存在，创建默认记录
      await query('INSERT INTO about (company_name) VALUES (?)', ['公司名称']);
      const [newAbout] = await query('SELECT * FROM about LIMIT 1');
      return Response.success(res, newAbout);
    }

    if (about.images) about.images = JSON.parse(about.images);
    Response.success(res, about);
  } catch (error) {
    Response.error(res, '获取关于我们信息失败', 500);
  }
});

// 更新关于我们信息
router.put('/', protect, async (req, res) => {
  try {
    const { company_name, description, address, phone, email, wechat, business_hours, logo } = req.body;
    
    const updates = [];
    const params = [];
    const fields = ['company_name', 'description', 'address', 'phone', 'email', 'wechat', 'business_hours', 'logo'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (req.body.images !== undefined) {
      updates.push('images = ?');
      params.push(JSON.stringify(req.body.images));
    }

    if (updates.length === 0) return Response.error(res, '没有要更新的字段', 400);

    // 检查是否存在记录
    const [existing] = await query('SELECT id FROM about LIMIT 1');
    
    if (existing) {
      await query(`UPDATE about SET ${updates.join(', ')} WHERE id = ?`, [...params, existing.id]);
    } else {
      // 如果不存在，创建新记录
      const insertFields = fields.filter(f => req.body[f] !== undefined);
      const insertValues = insertFields.map(f => req.body[f]);
      await query(`INSERT INTO about (${insertFields.join(', ')}) VALUES (${insertFields.map(() => '?').join(', ')})`, insertValues);
    }

    await Logger.operationLog(req.admin.id, '更新关于我们', 'about', '更新关于我们信息', req.ip);
    Response.success(res, null, '关于我们信息更新成功');
  } catch (error) {
    console.error(error);
    Response.error(res, '更新关于我们信息失败', 500);
  }
});

module.exports = router;

