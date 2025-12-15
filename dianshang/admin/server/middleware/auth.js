const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const Response = require('../utils/response');

// 管理员 Token 验证
const protect = async (req, res, next) => {
  let token;

  // 从请求头获取 token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 检查 token 是否存在
  if (!token) {
    return Response.error(res, '未授权，请先登录', 401);
  }

  try {
    // 验证 token
    const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, jwtSecret);

    // 查询管理员信息
    const sql = 'SELECT id, username, nickname, email, phone, avatar, role, status FROM admins WHERE id = ?';
    const [admin] = await query(sql, [decoded.id]);

    if (!admin) {
      return Response.error(res, '用户不存在', 401);
    }

    if (!admin.status) {
      return Response.error(res, '账号已被禁用', 403);
    }

    // 将管理员信息添加到请求对象
    req.admin = admin;
    next();
  } catch (error) {
    console.error('Token 验证失败:', error);
    return Response.error(res, 'Token 无效或已过期', 401);
  }
};

// 小程序用户 Token 验证
// 从 Authorization: Bearer <userToken> 中解析 JWT；
// 校验 type: 'user'，根据 userId 查询 users 表中的用户；
// 将规范化后的用户信息挂载到 req.user 上。
const userProtect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return Response.error(res, '未授权，请先登录', 401);
  }

  try {
    const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, jwtSecret);

    // 仅接受通过 /api/wechat/login 颁发的用户 Token
    if (!decoded || decoded.type !== 'user' || !decoded.userId) {
      return Response.error(res, '无效的用户凭证', 401);
    }

    const userId = decoded.userId;
    let user = null;

	    // 优先按「新用户表结构」查询（id / openid 等字段）
	    try {
	      const rows = await query(
	        'SELECT id, openid, nickname, avatar, phone, gender, status FROM users WHERE id = ?',
	        [userId]
	      );
	
	      if (rows && rows.length > 0) {
	        const u = rows[0];
	        user = {
	          id: u.id,
	          openid: u.openid,
	          nickname: u.nickname,
	          avatar: u.avatar,
	          phone: u.phone,
	          gender: u.gender,
	          status: u.status != null ? u.status : 1
	        };
	      }
	    } catch (error) {
      // 如果是字段不存在，说明当前使用的是小程序专用 users 表结构（user_id / wx_openid 等），走兼容逻辑
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        console.error('查询用户失败:', error);
        return Response.error(res, '用户信息查询失败', 500);
      }
    }

	    // 兼容小程序用户表结构：user_id / wx_openid / avatar_url 等
	    if (!user) {
	      try {
	        const rows = await query(
	          'SELECT user_id, wx_openid, nickname, avatar_url, phone, gender FROM users WHERE user_id = ?',
	          [userId]
	        );
	
	        if (rows && rows.length > 0) {
	          const u = rows[0];
	          user = {
	            id: u.user_id,
	            openid: u.wx_openid,
	            nickname: u.nickname,
	            avatar: u.avatar_url,
	            phone: u.phone,
	            gender: u.gender,
	            // 旧表结构没有 status 字段，默认视为启用
	            status: 1
	          };
	        }
	      } catch (legacyError) {
        console.error('查询小程序用户失败:', legacyError);
        return Response.error(res, '用户信息查询失败', 500);
      }
    }

    if (!user) {
      return Response.error(res, '用户不存在', 401);
    }

    if (user.status === 0) {
      return Response.error(res, '账号已被禁用', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('用户 Token 验证失败:', error);
    return Response.error(res, '登录状态已失效，请重新登录', 401);
  }
};

// 角色权限验证（管理员）
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.admin.role)) {
      return Response.error(res, '权限不足', 403);
    }
    next();
  };
};

// 检查特定权限（管理员）
const checkPermission = (permission) => {
  return async (req, res, next) => {
    try {
      // 超级管理员拥有所有权限
      if (req.admin.role === 'admin') {
        return next();
      }

      // 查询角色权限
      const sql = 'SELECT permissions FROM roles WHERE code = ?';
      const [role] = await query(sql, [req.admin.role]);

      if (!role) {
        return Response.error(res, '角色不存在', 403);
      }

      const permissions = JSON.parse(role.permissions || '[]');
      
      if (!permissions.includes(permission)) {
        return Response.error(res, '权限不足', 403);
      }

      next();
    } catch (error) {
      console.error('权限检查失败:', error);
      return Response.error(res, '权限检查失败', 500);
    }
  };
};

module.exports = {
  protect,
  authorize,
  checkPermission,
  userProtect
};

