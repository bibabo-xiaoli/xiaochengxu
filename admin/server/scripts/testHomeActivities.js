const { query } = require('../config/database');

(async () => {
  try {
    console.log('开始测试首页活动专区 /home-activities ...');
    const sql = "SELECT id, name, type, status, products FROM promotions ORDER BY id DESC";
    const rows = await query(sql, []);
    console.log('promotions 表当前数据:');
    console.table(rows.map(r => ({
      id: r.id,
      name: r.name,
      type: r.type,
      status: r.status,
      products: Array.isArray(r.products) ? r.products : r.products && String(r.products).slice(0, 50)
    })));
    process.exit(0);
  } catch (e) {
    console.error('测试失败:', e);
    process.exit(1);
  }
})();

