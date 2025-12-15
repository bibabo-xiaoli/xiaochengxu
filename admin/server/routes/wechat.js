const express = require('express');
const https = require('https');
const jwt = require('jsonwebtoken');
const router = express.Router();

const { query } = require('../config/database');
const Response = require('../utils/response');

// 从数据库或环境变量获取微信小程序配置
async function getWeChatConfig() {
  const envAppId = process.env.WECHAT_APPID;
  const envSecret = process.env.WECHAT_SECRET;

  if (envAppId && envSecret) {
    return { appid: envAppId, secret: envSecret };
  }

  // 回退到 system_config 表
  try {
    const rows = await query(
      'SELECT config_key, config_value FROM system_config WHERE config_key IN (?, ?)',
      ['wechat_appid', 'wechat_appsecret']
    );

    const map = {};
    rows.forEach((row) => {
      map[row.config_key] = row.config_value;
    });

    const appid = map.wechat_appid;
    const secret = map.wechat_appsecret;

    if (!appid || !secret) {
      return null;
    }

    return { appid, secret };
  } catch (e) {
    console.error('查询 system_config 获取微信配置失败:', e);
    return null;
  }
}

// 调用微信 jscode2session 接口
function jscode2session(appid, secret, code) {
  return new Promise((resolve, reject) => {
    const url =
      'https://api.weixin.qq.com/sns/jscode2session?appid=' +
      encodeURIComponent(appid) +
      '&secret=' +
      encodeURIComponent(secret) +
      '&js_code=' +
      encodeURIComponent(code) +
      '&grant_type=authorization_code';

    https
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const json = JSON.parse(data || '{}');
            if (json.errcode) {
              return reject(new Error(json.errmsg || 'WeChat API error: ' + json.errcode));
            }
            resolve(json);
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', (err) => {
        reject(err);
      });
  });
}

// 规范化用户信息（无论是新表结构还是小程序旧表结构）
function normalizeUser(raw, fallbackOpenId) {
  if (!raw) return null;

  const openid = raw.openid || raw.wx_openid || fallbackOpenId || '';

  return {
    id: raw.id || raw.user_id,
    openid,
    nickname: raw.nickname || raw.name || '微信用户',
    avatar: raw.avatar || raw.avatar_url || '',
    phone: raw.phone || '',
    gender: raw.gender != null ? raw.gender : 0,
    created_at: raw.created_at || raw.register_time || null,
    // 一些字段可能只在新结构中存在，这里做兼容处理
    points: raw.points != null ? raw.points : 0,
    balance: raw.balance != null ? raw.balance : 0,
    level: raw.level != null ? raw.level : 1,
    status: raw.status != null ? raw.status : 1,
  };
}

// @route   POST /api/wechat/login
// @desc    微信小程序登录：code -> openid -> users 表
// @access  Public
router.post('/login', async (req, res) => {
	try {
		const { code, userInfo } = req.body || {};
	
		if (!code) {
			return Response.error(res, '缺少登录凭证 code', 400);
		}
	
		// 支持本地开发时的 mock 登录，避免依赖真实微信配置
		let openid;
		let unionid = null;
	
		if (process.env.WECHAT_MOCK_LOGIN === 'true') {
			openid = 'mock_' + String(code || 'test');
		} else {
			const config = await getWeChatConfig();
			if (!config) {
				return Response.error(res, '微信小程序 AppID 或密钥未配置', 500);
			}
	
			const { appid, secret } = config;
	
			// 1. 调用微信接口换取 openid
			let sessionData;
			try {
				sessionData = await jscode2session(appid, secret, code);
			} catch (err) {
				console.error('调用微信 jscode2session 失败:', err);
				return Response.error(res, '微信登录失败，请稍后重试', 500);
			}
	
			openid = sessionData.openid;
			unionid = sessionData.unionid || null;
	
			if (!openid) {
				return Response.error(res, '微信登录失败：未获取到 openid', 500);
			}
		}
	
			// 2. 在 users 表中查找或创建用户
			let user = null;
			
			// 优先按新用户表结构处理（有 id / openid 等字段）
			try {
				const rows = await query(
					'SELECT id, openid, nickname, avatar, phone, email, gender, birthday, points, balance, level, status, register_time, last_login_time, total_orders, total_spent, created_at FROM users WHERE openid = ?',
					[openid]
				);
			
				if (rows && rows.length > 0) {
					user = rows[0];
				} else {
					const nickname = (userInfo && (userInfo.nickname || userInfo.nickName)) || '微信用户';
					const avatar =
						(userInfo && (userInfo.avatar || userInfo.avatarUrl)) || '';
					const gender = userInfo && userInfo.gender != null ? userInfo.gender : 0;
				
					const insertSql = `
					  INSERT INTO users (
					    openid, nickname, avatar, phone, email, gender, birthday,
					    points, balance, level, status, register_time, total_orders, total_spent, created_at
					  ) VALUES (?, ?, ?, '', '', ?, NULL, 0, 0, 1, 1, NOW(), 0, 0, NOW())
					`;
					
					const result = await query(insertSql, [openid, nickname, avatar, gender]);
					const insertedRows = await query(
						'SELECT id, openid, nickname, avatar, phone, email, gender, birthday, points, balance, level, status, register_time, last_login_time, total_orders, total_spent, created_at FROM users WHERE id = ?',
						[result.insertId]
					);
					user = insertedRows && insertedRows[0];
				}
			} catch (error) {
			// 如果是字段不存在，说明是小程序旧表结构，走兼容逻辑
				if (error.code === 'ER_BAD_FIELD_ERROR') {
					try {
						const legacyRows = await query(
							'SELECT user_id, wx_openid, wx_unionid, nickname, avatar_url, phone, gender, created_at FROM users WHERE wx_openid = ?',
							[openid]
						);
					
						if (legacyRows && legacyRows.length > 0) {
							user = legacyRows[0];
						} else {
							const nickname = (userInfo && (userInfo.nickname || userInfo.nickName)) || '微信用户';
							const avatar =
								(userInfo && (userInfo.avatar || userInfo.avatarUrl)) || '';
							const gender = userInfo && userInfo.gender != null ? userInfo.gender : 0;
						
								const insertLegacySql = `
								  INSERT INTO users (
								    wx_openid, wx_unionid, nickname, avatar_url, phone, gender, created_at, updated_at
								  ) VALUES (?, ?, ?, ?, NULL, ?, NOW(), NOW())
								`;
						
							const result = await query(insertLegacySql, [
								openid,
								unionid,
								nickname,
								avatar,
								gender,
							]);
						
							const insertedLegacyRows = await query(
								'SELECT user_id, wx_openid, wx_unionid, nickname, avatar_url, phone, gender, created_at FROM users WHERE user_id = ?',
								[result.insertId]
							);
							user = insertedLegacyRows && insertedLegacyRows[0];
						}
					} catch (legacyError) {
					console.error('兼容小程序用户表结构处理失败:', legacyError);
					return Response.error(res, '用户信息处理失败', 500);
				}
			} else {
				console.error('查询或创建用户失败:', error);
				return Response.error(res, '用户信息处理失败', 500);
			}
		}
	
		if (!user) {
			return Response.error(res, '用户信息处理失败', 500);
		}
	
		const normalizedUser = normalizeUser(user, openid);
	
		// 3. 生成用户 JWT（与管理员区分开）
		const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
		const tokenPayload = {
			type: 'user',
			userId: normalizedUser.id,
			openid: normalizedUser.openid,
		};
	
		let token;
		try {
			token = jwt.sign(tokenPayload, jwtSecret, {
				expiresIn: process.env.USER_JWT_EXPIRE || '30d',
			});
		} catch (err) {
			console.error('生成用户 Token 失败:', err);
			return Response.error(res, '登录凭证生成失败', 500);
		}
	
		return Response.success(
			res,
			{
				token,
				user: normalizedUser,
			},
			'登录成功'
		);
	} catch (e) {
		console.error('微信小程序登录接口异常:', e);
		return Response.error(res, '微信登录异常', 500);
	}
});

module.exports = router;

