const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

// 获取系统配置
router.get('/config', protect, async (req, res) => {
  try {
    const configs = await query('SELECT * FROM system_config');
    const configObj = {};
    configs.forEach(config => {
      configObj[config.config_key] = config.config_value;
    });
    Response.success(res, configObj);
  } catch (error) {
    Response.error(res, '获取系统配置失败', 500);
  }
});

// 更新系统配置
router.put('/config', protect, authorize('admin'), async (req, res) => {
  try {
    const { configs } = req.body; // configs 是一个对象 { key: value }
    
    for (const [key, value] of Object.entries(configs)) {
      await query(
        'INSERT INTO system_config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = ?',
        [key, value, value]
      );
    }

    await Logger.operationLog(req.admin.id, '更新系统配置', 'system', '更新系统配置', req.ip);
    Response.success(res, null, '系统配置更新成功');
  } catch (error) {
    Response.error(res, '更新系统配置失败', 500);
  }
});

// 获取系统信息
router.get('/info', protect, async (req, res) => {
  try {
    const info = {
      version: '1.0.0',
      nodeVersion: process.version,
      platform: process.platform,
      uptime: process.uptime(),
      memory: process.memoryUsage()
    };
    Response.success(res, info);
  } catch (error) {
    Response.error(res, '获取系统信息失败', 500);
  }
});

module.exports = router;

