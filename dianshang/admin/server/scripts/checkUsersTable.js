const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUsersTable() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'xiaochengxu',
    });

    console.log('✅ 已连接到数据库:', process.env.DB_NAME || 'xiaochengxu');

    // 检查 users 表是否存在
    const [tables] = await connection.query("SHOW TABLES LIKE 'users'");
    if (tables.length === 0) {
      console.log('\n❌ users 表不存在');
      return;
    }

    console.log('\n✅ users 表存在');

    // 查看表结构
    const [columns] = await connection.query('DESCRIBE users');
    console.log('\n📋 users 表字段列表:');
    columns.forEach((col) => {
      console.log(`- ${col.Field} ${col.Type} NULL:${col.Null} KEY:${col.Key}`);
    });

    // 查看记录数量
    const [rows] = await connection.query('SELECT COUNT(*) AS cnt FROM users');
    console.log(`\n📊 users 表当前记录数: ${rows[0].cnt}`);
  } catch (err) {
    console.error('\n❌ 检查 users 表时出错:', err);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkUsersTable();

