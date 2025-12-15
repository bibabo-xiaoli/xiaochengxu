const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function main() {
  const username = '13547943580';
  const plainPassword = '123456';
  const phone = '13547943580';

  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'xiaochengxu',
    });

    console.log('✅ 已连接数据库');

    const [rows] = await connection.query('SELECT * FROM admins WHERE username = ?', [username]);

    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    if (!rows || rows.length === 0) {
      const [result] = await connection.query(
        `INSERT INTO admins (username, password, nickname, email, phone, role, status)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [username, hashedPassword, '小程序管理员', '', phone, 'admin']
      );
      console.log('✅ 已创建管理员账号: id =', result.insertId);
    } else {
      const admin = rows[0];
      await connection.query(
        `UPDATE admins SET password = ?, phone = ?, status = 1 WHERE id = ?`,
        [hashedPassword, phone, admin.id]
      );
      console.log('✅ 已更新管理员账号密码与状态: id =', admin.id);
    }

    console.log('用户名:', username);
    console.log('密码:', plainPassword);
  } catch (err) {
    console.error('❌ 操作失败:', err);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

main();

