const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedTestUsers() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'xiaochengxu',
    });

    console.log('✅ 已连接到 MySQL 数据库');

    const users = [
      {
        nickname: '测试用户A',
        avatar: '',
        phone: '13800000001',
        email: 'testA@example.com',
        gender: 1,
        level: '普通会员',
        status: 1,
      },
      {
        nickname: '测试用户B',
        avatar: '',
        phone: '13800000002',
        email: 'testB@example.com',
        gender: 2,
        level: '白银会员',
        status: 1,
      },
      {
        nickname: '测试用户C',
        avatar: '',
        phone: '13800000003',
        email: 'testC@example.com',
        gender: 1,
        level: '黄金会员',
        status: 1,
      },
    ];

    for (const u of users) {
      const [rows] = await connection.query(
        `INSERT INTO users (openid, nickname, avatar, phone, email, gender, birthday, points, balance, level, status, register_time, last_login_time, total_orders, total_spent)
         VALUES (?, ?, ?, ?, ?, ?, NULL, 0, 0.00, ?, ?, NOW(), NULL, 0, 0.00)
         ON DUPLICATE KEY UPDATE nickname = VALUES(nickname), phone = VALUES(phone), email = VALUES(email), level = VALUES(level), status = VALUES(status)`,
        [
          // 用 phone 生成一个简单的 openid，保证唯一
          `test_openid_${u.phone}`,
          u.nickname,
          u.avatar,
          u.phone,
          u.email,
          u.gender,
          u.level,
          u.status,
        ],
      );

      console.log('✅ 插入/更新用户成功:', u.nickname, '影响行数:', rows.affectedRows);
    }

    console.log('\n🎉 测试用户插入完成！\n');
  } catch (error) {
    console.error('❌ 插入测试用户失败:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedTestUsers();

