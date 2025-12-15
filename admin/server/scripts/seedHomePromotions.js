const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedHomePromotions() {
  let connection;
  try {
    const dbName =
      process.env.DB_NAME === 'dianshang_db'
        ? 'xiaochengxu'
        : process.env.DB_NAME || 'xiaochengxu';

    console.log('🚀 正在为首页活动专区初始化促销活动数据...');
    console.log(`📋 数据库: ${dbName}`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: dbName,
    });

    // 1. 如已存在 life_zone / fashion_zone 两类活动，则不重复插入
    const [existRows] = await connection.query(
      'SELECT COUNT(*) AS cnt FROM promotions WHERE type IN (?, ?)',
      ['life_zone', 'fashion_zone'],
    );
    if (existRows[0].cnt > 0) {
      console.log('✅ 已存在首页活动专区相关促销活动，跳过初始化');
      await connection.end();
      return;
    }

    // 2. 选取部分商品作为活动商品
    let productIds = [];
    try {
      const [rowsOld] = await connection.query(
        'SELECT product_id AS id FROM products ORDER BY created_at DESC LIMIT 12',
      );
      productIds = rowsOld.map((r) => r.id);
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') throw error;
      const [rowsNew] = await connection.query(
        'SELECT id FROM products ORDER BY created_at DESC LIMIT 12',
      );
      productIds = rowsNew.map((r) => r.id);
    }

    if (!productIds.length) {
      console.log('⚠️ 当前数据库中没有商品，无法初始化首页活动专区');
      await connection.end();
      return;
    }

    const lifeProducts = productIds.slice(0, 6);
    const fashionProducts = productIds.slice(6, 12);
    const now = new Date();
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const sql = `
      INSERT INTO promotions
        (name, type, description, banner, products, rules, start_time, end_time, status, sort, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `;

    if (lifeProducts.length) {
      await connection.query(sql, [
        '口碑生活专区',
        'life_zone',
        '人气好货限时秒杀',
        '',
        JSON.stringify(lifeProducts),
        JSON.stringify({ tag: 'life_zone' }),
        now,
        end,
        100,
        now,
        now,
      ]);
      console.log('✅ 已创建 "口碑生活专区" 促销活动');
    }

    if (fashionProducts.length) {
      await connection.query(sql, [
        '服饰专区',
        'fashion_zone',
        '焕新你的衣橱',
        '',
        JSON.stringify(fashionProducts),
        JSON.stringify({ tag: 'fashion_zone' }),
        now,
        end,
        90,
        now,
        now,
      ]);
      console.log('✅ 已创建 "服饰专区" 促销活动');
    }

    await connection.end();
    console.log('🎉 首页活动专区促销数据初始化完成');
  } catch (error) {
    console.error('❌ 初始化首页促销活动失败:', error.message || error);
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

seedHomePromotions();

