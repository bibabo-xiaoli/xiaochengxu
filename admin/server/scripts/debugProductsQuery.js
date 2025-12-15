const { query, testConnection } = require('../config/database');

(async () => {
  try {
    console.log('🧪 测试数据库连接...');
    await testConnection();
    console.log('✅ 数据库连接正常');

    const page = 1;
    const limit = 10;
    const offset = (page - 1) * limit;

    const whereClauses = [];
    const params = [];
    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSQL = `SELECT COUNT(*) as total FROM products p ${whereSQL}`;
    console.log('\n📊 执行统计 SQL:', countSQL, '参数:', params);
    const [countResult] = await query(countSQL, params);
    console.log('✅ 商品总数查询结果:', countResult);

    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereSQL}
      ORDER BY p.sort DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const listParams = [...params, parseInt(limit), offset];
    console.log('\n📦 执行列表 SQL:', sql, '\n参数:', listParams);

    const products = await query(sql, listParams);
    console.log(`\n✅ 查询到 ${products.length} 条商品记录:`);
    console.log(products.slice(0, 5));
  } catch (error) {
    console.error('\n❌ 获取商品列表时发生错误:', error);
  } finally {
    process.exit(0);
  }
})();

