const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedCategoriesAndProducts() {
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

    const categoriesData = [
      {
        name: '电子产品',
        description: '手机、电脑等电子设备',
        sort: 1,
        children: [
          { name: '手机数码', description: '手机、平板等', sort: 10 },
          { name: '电脑办公', description: '电脑及外设', sort: 20 },
        ],
      },
      {
        name: '日用百货',
        description: '日常生活用品',
        sort: 2,
        children: [
          { name: '家居清洁', description: '清洁用品', sort: 10 },
          { name: '厨房用品', description: '锅碗瓢盆等', sort: 20 },
        ],
      },
    ];

    const categoryMap = {};

    // 插入分类和子分类
    for (const cat of categoriesData) {
      // 顶级分类
      const [topRows] = await connection.query(
        'SELECT id, status FROM categories WHERE name = ? AND parent_id = 0 LIMIT 1',
        [cat.name],
      );
      let parentId;
      if (topRows.length > 0) {
        parentId = topRows[0].id;
        if (topRows[0].status !== 1) {
          await connection.query('UPDATE categories SET status = 1 WHERE id = ?', [parentId]);
        }
        console.log('ℹ️ 顶级分类已存在:', cat.name, 'ID:', parentId);
      } else {
        const [result] = await connection.query(
          'INSERT INTO categories (name, description, icon, image, parent_id, level, sort, status) VALUES (?, ?, "", "", 0, 1, ?, 1)',
          [cat.name, cat.description || '', cat.sort || 0],
        );
        parentId = result.insertId;
        console.log('✅ 插入顶级分类成功:', cat.name, 'ID:', parentId);
      }
      categoryMap[cat.name] = parentId;

      // 子分类
      if (cat.children && cat.children.length) {
        for (const child of cat.children) {
          const [childRows] = await connection.query(
            'SELECT id, status FROM categories WHERE name = ? AND parent_id = ? LIMIT 1',
            [child.name, parentId],
          );
          let childId;
          if (childRows.length > 0) {
            childId = childRows[0].id;
            if (childRows[0].status !== 1) {
              await connection.query('UPDATE categories SET status = 1 WHERE id = ?', [childId]);
            }
            console.log('ℹ️ 子分类已存在:', child.name, 'ID:', childId);
          } else {
            const [subResult] = await connection.query(
              'INSERT INTO categories (name, description, icon, image, parent_id, level, sort, status) VALUES (?, ?, "", "", ?, 2, ?, 1)',
              [child.name, child.description || '', parentId, child.sort || 0],
            );
            childId = subResult.insertId;
            console.log('✅ 插入子分类成功:', child.name, 'ID:', childId);
          }
          categoryMap[child.name] = childId;
        }
      }
    }

    console.log('\n✅ 分类数据准备完成\n');

    // 准备商品数据
    const products = [
      {
        name: '小米手机 13',
        description: '旗舰手机，性能强劲，支持5G，全高清屏幕。',
        categoryName: '手机数码',
        images: ['https://via.placeholder.com/400x400?text=%E6%89%8B%E6%9C%BA'],
        price: 3999.0,
        original_price: 4299.0,
        cost_price: 3000.0,
        stock: 100,
        unit: '件',
        status: 'on_sale',
        is_recommended: 1,
        is_hot: 1,
        is_new: 1,
        sort: 100,
      },
      {
        name: '联想办公笔记本',
        description: '15.6英寸轻薄本，适合办公与学习。',
        categoryName: '电脑办公',
        images: ['https://via.placeholder.com/400x400?text=%E7%AC%94%E8%AE%B0%E6%9C%AC'],
        price: 4999.0,
        original_price: 5499.0,
        cost_price: 3800.0,
        stock: 50,
        unit: '台',
        status: 'on_sale',
        is_recommended: 1,
        is_hot: 0,
        is_new: 1,
        sort: 90,
      },
      {
        name: '家用多功能洗洁精套装',
        description: '厨房餐具清洁套装，强力去油不伤手。',
        categoryName: '家居清洁',
        images: ['https://via.placeholder.com/400x400?text=%E6%B4%97%E6%B4%81%E7%B2%BE'],
        price: 39.9,
        original_price: 49.9,
        cost_price: 20.0,
        stock: 200,
        unit: '套',
        status: 'on_sale',
        is_recommended: 0,
        is_hot: 1,
        is_new: 0,
        sort: 80,
      },
      {
        name: '不粘锅炒锅 32cm',
        description: '带盖不粘炒锅，适合家庭烹饪。',
        categoryName: '厨房用品',
        images: ['https://via.placeholder.com/400x400?text=%E7%82%92%E9%94%85'],
        price: 129.9,
        original_price: 169.9,
        cost_price: 80.0,
        stock: 150,
        unit: '口',
        status: 'on_sale',
        is_recommended: 1,
        is_hot: 1,
        is_new: 0,
        sort: 70,
      },
    ];

    for (const p of products) {
      const categoryId = categoryMap[p.categoryName];
      if (!categoryId) {
        console.warn('⚠️ 找不到商品对应的分类，跳过:', p.name, '分类:', p.categoryName);
        continue;
      }

      const [exists] = await connection.query(
        'SELECT id FROM products WHERE name = ? LIMIT 1',
        [p.name],
      );
      if (exists.length > 0) {
        console.log('ℹ️ 商品已存在，跳过:', p.name, 'ID:', exists[0].id);
        continue;
      }

      const [result] = await connection.query(
        'INSERT INTO products (name, description, category_id, images, price, original_price, cost_price, stock, unit, specs, skus, status, is_recommended, is_hot, is_new, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          p.name,
          p.description || '',
          categoryId,
          JSON.stringify(p.images || []),
          p.price,
          p.original_price || 0,
          p.cost_price || 0,
          p.stock || 0,
          p.unit || '件',
          JSON.stringify([]),
          JSON.stringify([]),
          p.status || 'on_sale',
          p.is_recommended || 0,
          p.is_hot || 0,
          p.is_new || 0,
          p.sort || 0,
        ],
      );

      console.log('✅ 插入商品成功:', p.name, 'ID:', result.insertId);
    }

    console.log('\n🎉 测试分类和商品数据插入完成！\n');
  } catch (error) {
    console.error('❌ 插入测试分类/商品失败:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedCategoriesAndProducts();

