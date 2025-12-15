const mysql = require('mysql2/promise');
require('dotenv').config();

async function createPromotionsTable() {
  let connection;
  try {
    const dbName =
      process.env.DB_NAME === 'dianshang_db'
        ? 'xiaochengxu'
        : process.env.DB_NAME || 'xiaochengxu';

    console.log('🚀 正在为数据库创建 promotions 表...');
    console.log(`📋 数据库: ${dbName}`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: dbName,
    });

    await connection.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        type VARCHAR(20) NOT NULL,
        description TEXT,
        banner VARCHAR(255),
        products JSON,
        rules JSON,
        start_time DATETIME,
        end_time DATETIME,
        status TINYINT(1) DEFAULT 1,
        sort INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ 促销活动表创建成功（如果本来就存在则保持不变）');

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ 创建 promotions 表失败:', error.message || error);
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

createPromotionsTable();

