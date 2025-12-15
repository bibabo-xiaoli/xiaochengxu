const { query, testConnection } = require('../config/database');

async function testProductsList() {
  try {
    const ok = await testConnection();
    if (!ok) {
      console.error('数据库连接失败，终止测试');
      process.exit(1);
    }

    const page = 1;
    const limit = 10;
    const offset = (page - 1) * limit;

    const whereClauses = [];
    const params = [];
    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSQL = `SELECT COUNT(*) as total FROM products p ${whereSQL}`;
    const countRows = await query(countSQL, params);
    console.log('countRows =', countRows);

    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereSQL}
      ORDER BY p.sort DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const products = await query(sql, [...params, parseInt(limit), offset]);
    console.log('products =', products);

    // 尝试解析 JSON 字段，看看是否会报错
    products.forEach((product, index) => {
      try {
        console.log(`\n第 ${index + 1} 个商品原始字段:`, {
          id: product.id,
          name: product.name,
          images: product.images,
          specs: product.specs,
          skus: product.skus,
        });
        if (product.images) {
          const parsed = JSON.parse(product.images);
          console.log('  images 解析成功，类型:', typeof parsed, '值:', parsed);
        }
        if (product.specs) {
          const parsed = JSON.parse(product.specs);
          console.log('  specs 解析成功，类型:', typeof parsed, '值:', parsed);
        }
        if (product.skus) {
          const parsed = JSON.parse(product.skus);
          console.log('  skus 解析成功，类型:', typeof parsed, '值:', parsed);
        }
      } catch (err) {
        console.error('\n❌ 解析商品 JSON 字段出错:', err);
      }
    });

    console.log('\n✅ 商品列表测试脚本执行完毕');
  } catch (error) {
    console.error('\n❌ 测试商品列表逻辑时出错:', error);
  } finally {
    process.exit(0);
  }
}

if (require.main === module) {
  testProductsList();
}

