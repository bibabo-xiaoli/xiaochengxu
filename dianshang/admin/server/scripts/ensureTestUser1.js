const { query } = require('../config/database');

async function ensureTestUser() {
  try {
    console.log('🔍 检查 users 表中是否存在 user_id = 1 ...');
    const rows = await query('SELECT user_id, wx_openid, nickname, phone FROM users WHERE user_id = 1 LIMIT 1');

    if (rows && rows.length > 0) {
      console.log('✅ users 表中已存在 user_id = 1：', rows[0]);
      return;
    }

    console.log('ℹ️ users 表中不存在 user_id = 1，准备插入测试用户...');
    await query(
      `INSERT INTO users (user_id, wx_openid, nickname, avatar_url, phone)
       VALUES (?, ?, ?, ?, ?)`,
      [1, 'test_openid_1', '测试用户1', '', '13800000000']
    );

    const inserted = await query('SELECT user_id, wx_openid, nickname, phone FROM users WHERE user_id = 1 LIMIT 1');
    console.log('✅ 已成功插入测试用户 user_id = 1：', inserted[0]);
  } catch (err) {
    console.error('❌ 创建 / 检查测试用户失败:', err);
    process.exitCode = 1;
  }
}

ensureTestUser().then(() => {
  console.log('✅ ensureTestUser1.js 执行完毕');
  process.exit();
});

