const mysql = require('mysql2/promise');
require('dotenv').config();

async function createHomeServicesTable() {
  let connection;
  try {
    // 与正式服务端保持一致的数据库名逻辑
    const dbName = process.env.DB_NAME === 'dianshang_db'
      ? 'xiaochengxu'
      : (process.env.DB_NAME || 'xiaochengxu');

    console.log('🚀 正在为数据库创建 home_services 表...');
    console.log(`📋 数据库: ${dbName}`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: dbName,
    });

    await connection.query(`
      CREATE TABLE IF NOT EXISTS home_services (
        id INT PRIMARY KEY AUTO_INCREMENT,
        type VARCHAR(20) NOT NULL COMMENT 'notice: 顶部公告条; tag: 右侧服务标签',
        title VARCHAR(100) NOT NULL COMMENT '主文案，例如：平台资质公示 / 会员专享优惠',
        description VARCHAR(200) DEFAULT NULL COMMENT '辅助文案，例如：去了解 >',
        icon VARCHAR(50) DEFAULT NULL COMMENT '图标文本或图标类名',
        link VARCHAR(255) DEFAULT NULL COMMENT '点击跳转链接，小程序路径或外部URL',
        link_type VARCHAR(20) DEFAULT 'none' COMMENT 'page: 小程序页面; url: 外部链接; none: 无跳转',
        sort INT DEFAULT 0 COMMENT '排序，越大越靠前',
        status TINYINT(1) DEFAULT 1 COMMENT '状态：0=禁用 1=启用',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (status),
        INDEX idx_sort (sort)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ home_services 表创建成功（如果本来就存在则保持不变）');
    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ 创建 home_services 表失败:', error.message);
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

createHomeServicesTable();

