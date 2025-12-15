const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const Response = require('../utils/response');
const Logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

// @route   POST /api/auth/login
// @desc    管理员登录
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return Response.error(res, '请输入用户名和密码', 400);
    }

    // 查询管理员
    const sql = 'SELECT * FROM admins WHERE username = ?';
    let admin;
    try {
      [admin] = await query(sql, [username]);
    } catch (dbError) {
      console.error('查询管理员失败:', dbError);
      return Response.error(res, '数据库查询失败，请检查数据库连接', 500);
    }

    if (!admin) {
      // 记录登录失败日志，但不影响响应
      Logger.loginLog(null, username, req.ip || 'unknown', 'failed').catch(err => {
        console.error('记录登录日志失败:', err);
      });
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 验证密码
    let isMatch;
    try {
      isMatch = await bcrypt.compare(password, admin.password);
    } catch (bcryptError) {
      console.error('密码验证失败:', bcryptError);
      return Response.error(res, '密码验证失败', 500);
    }

    if (!isMatch) {
      // 记录登录失败日志，但不影响响应
      Logger.loginLog(admin.id, username, req.ip || 'unknown', 'failed').catch(err => {
        console.error('记录登录日志失败:', err);
      });
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 检查账号状态
    if (!admin.status) {
      return Response.error(res, '账号已被禁用', 403);
    }

    // 生成 JWT Token
    const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    if (!process.env.JWT_SECRET) {
      console.warn('⚠️  警告: JWT_SECRET 未设置，使用默认密钥（生产环境请设置环境变量）');
    }

    let token;
    try {
      token = jwt.sign(
        { id: admin.id, username: admin.username, role: admin.role },
        jwtSecret,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );
    } catch (jwtError) {
      console.error('生成Token失败:', jwtError);
      return Response.error(res, 'Token生成失败', 500);
    }

    // 更新最后登录时间和IP（失败不影响登录）
    query(
      'UPDATE admins SET last_login_time = NOW(), last_login_ip = ? WHERE id = ?',
      [req.ip || 'unknown', admin.id]
    ).catch(err => {
      console.error('更新登录时间失败:', err);
    });

    // 记录登录日志（失败不影响登录）
    Logger.loginLog(admin.id, username, req.ip || 'unknown', 'success').catch(err => {
      console.error('记录登录日志失败:', err);
    });

    // 返回用户信息和 token
    Response.success(res, {
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        nickname: admin.nickname,
        email: admin.email,
        phone: admin.phone,
        avatar: admin.avatar,
        role: admin.role
      }
    }, '登录成功');
  } catch (error) {
    console.error('登录失败:', error);
    console.error('错误详情:', error.message);
    console.error('错误堆栈:', error.stack);
    Response.error(res, error.message || '登录失败，请稍后重试', 500);
  }
});

// @route   POST /api/auth/logout
// @desc    管理员登出
// @access  Private
router.post('/logout', protect, async (req, res) => {
  try {
    await Logger.operationLog(req.admin.id, '登出', 'auth', '管理员登出系统', req.ip);
    Response.success(res, null, '登出成功');
  } catch (error) {
    console.error('登出失败:', error);
    Response.error(res, '登出失败', 500);
  }
});

// @route   GET /api/auth/info
// @desc    获取当前登录管理员信息
// @access  Private
router.get('/info', protect, async (req, res) => {
  try {
    Response.success(res, req.admin);
  } catch (error) {
    console.error('获取用户信息失败:', error);
    Response.error(res, '获取用户信息失败', 500);
  }
});

// @route   PUT /api/auth/password
// @desc    修改密码
// @access  Private
router.put('/password', protect, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return Response.error(res, '请输入旧密码和新密码', 400);
    }

    if (newPassword.length < 6) {
      return Response.error(res, '新密码长度不能少于6位', 400);
    }

    // 查询当前密码
    const sql = 'SELECT password FROM admins WHERE id = ?';
    const [admin] = await query(sql, [req.admin.id]);

    // 验证旧密码
    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) {
      return Response.error(res, '旧密码错误', 400);
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 更新密码
    await query('UPDATE admins SET password = ? WHERE id = ?', [hashedPassword, req.admin.id]);

    await Logger.operationLog(req.admin.id, '修改密码', 'auth', '管理员修改密码', req.ip);

    Response.success(res, null, '密码修改成功');
  } catch (error) {
    console.error('修改密码失败:', error);
    Response.error(res, '修改密码失败', 500);
  }
});

module.exports = router;

