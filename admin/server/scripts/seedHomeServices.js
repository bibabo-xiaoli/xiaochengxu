const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedHomeServices() {
  let connection;
  try {
    const dbName = process.env.DB_NAME === 'dianshang_db'
      ? 'xiaochengxu'
      : (process.env.DB_NAME || 'xiaochengxu');

    console.log('🚀 正在向 home_services 表插入示例数据...');
    console.log(`📋 数据库: ${dbName}`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: dbName,
    });

    // 如果已经有数据，就不重复插入
    const [rows] = await connection.query('SELECT COUNT(*) AS cnt FROM home_services');
    if (rows[0].cnt > 0) {
      console.log('✅ home_services 表中已有数据，跳过初始化');
      await connection.end();
      process.exit(0);
    }

    const now = new Date();

    const seedData = [
      {
        type: 'notice',
        title: '平台资质公示',
        description: '去了解 >',
        icon: '📢',
        link: '',
        link_type: 'none',
        sort: 100,
        status: 1,
      },
      {
        type: 'tag',
        title: '会员专享优惠',
        description: '',
        icon: '🎁',
        link: '',
        link_type: 'none',
        sort: 90,
        status: 1,
      },
      {
        type: 'tag',
        title: '正品保障',
        description: '',
        icon: '✅',
        link: '',
        link_type: 'none',
        sort: 80,
        status: 1,
      },
      {
        type: 'tag',
        title: '七天无理由退货',
        description: '',
        icon: '🔄',
        link: '',
        link_type: 'none',
        sort: 70,
        status: 1,
      },
    ];

    const sql = `
      INSERT INTO home_services
        (type, title, description, icon, link, link_type, sort, status, created_at, updated_at)
      VALUES ?
    `;

    const values = seedData.map(item => [
      item.type,
      item.title,
      item.description || null,
      item.icon || null,
      item.link || null,
      item.link_type || 'none',
      item.sort || 0,
      item.status !== undefined ? item.status : 1,
      now,
      now,
    ]);

    await connection.query(sql, [values]);

    console.log('✅ 已向 home_services 表插入示例数据');
    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ 插入示例数据失败:', error.message);
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

seedHomeServices();

