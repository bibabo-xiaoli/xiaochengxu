const { query } = require('../config/database');

// 日志记录工具类
// 为了兼容你当前数据库中 login_logs / operation_logs 的不同结构，这里只写所有表都共有的字段，
// 不再使用 user_id / admin_id 这些可能不存在的字段，避免出现 Unknown column 错误。
class Logger {
  // 记录登录日志（只写用户名、IP、状态）
  static async loginLog(userId, username, ip, status = 'success') {
    try {
      const sql = `
        INSERT INTO login_logs (username, ip, status, created_at)
        VALUES (?, ?, ?, NOW())
      `;
      await query(sql, [username, ip, status]);
    } catch (error) {
      console.error('记录登录日志失败:', error);
    }
  }

  // 记录操作日志（按 addAdminTables.js 中的 operation_logs 表结构：id, admin_id, action, module, content, ip, created_at）
  static async operationLog(adminId, action, module, content, ip, status = 'success') {
    try {
      const sql = `
        INSERT INTO operation_logs (admin_id, action, module, content, ip, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `;
      await query(sql, [adminId || null, action, module, content, ip || '']);
    } catch (error) {
      console.error('记录操作日志失败:', error);
    }
  }
}

module.exports = Logger;

