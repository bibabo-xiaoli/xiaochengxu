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

// 获取系统信息（对小程序前台和管理后台都开放）
router.get('/info', async (req, res) => {
	try {
	  let configMap = {};

	  try {
	    const rows = await query('SELECT config_key, config_value FROM system_config');
	    rows.forEach((item) => {
	      configMap[item.config_key] = item.config_value;
	    });
	  } catch (err) {
	    console.error('加载系统配置失败:', err);
	  }

	  const contactPhone =
	    configMap.contact_phone ||
	    configMap.service_phone ||
	    '';

	  const systemName = configMap.site_name || '小程序商城';

	  const info = {
	    systemName,
	    version: '1.0.0',
	    systemVersion: '1.0.0',
	    contactPhone,
	    contact_phone: contactPhone,
	    servicePhone: contactPhone,
	    service_phone: contactPhone,
	    nodeVersion: process.version,
	    platform: process.platform,
	    uptime: process.uptime(),
	    memory: process.memoryUsage()
	  };
	  Response.success(res, info);
	} catch (error) {
	  console.error('获取系统信息失败:', error);
	  Response.error(res, '获取系统信息失败', 500);
	}
});

module.exports = router;

