const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedTestOrders() {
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

    // 1. 获取几个测试用户
    const [users] = await connection.query(
      `SELECT id, nickname, phone FROM users WHERE phone IN (?,?,?) ORDER BY id LIMIT 3`,
      ['13800000001', '13800000002', '13800000003'],
    );

    if (users.length === 0) {
      console.log('⚠️ 未找到测试用户，请先运行 scripts/seedTestUsers.js');
      return;
    }

    // 2. 获取几个测试商品
    const [products] = await connection.query(
      `SELECT id, name, price, images FROM products ORDER BY id LIMIT 4`,
    );

    if (products.length === 0) {
      console.log('⚠️ 未找到商品，请先运行 scripts/seedTestCategoriesAndProducts.js');
      return;
    }

    console.log('✅ 已找到测试用户和商品，开始生成测试订单...');

    // 帮助函数：生成订单号
    const genOrderNo = (suffix) => {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const mi = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      return `${yyyy}${mm}${dd}${hh}${mi}${ss}${suffix}`;
    };

    // 构造几条不同状态的订单
    const orders = [];

    // 待付款
    orders.push({
      order_no: genOrderNo('01'),
      user: users[0],
      items: [products[0]],
      status: 'pending',
      remark: '测试订单-待付款',
    });

    // 已付款待发货
    orders.push({
      order_no: genOrderNo('02'),
      user: users[0],
      items: [products[1]],
      status: 'paid',
      remark: '测试订单-已付款',
    });

    // 已发货
    orders.push({
      order_no: genOrderNo('03'),
      user: users[1] || users[0],
      items: [products[2] || products[0]],
      status: 'shipped',
      remark: '测试订单-已发货',
    });

    // 已完成
    orders.push({
      order_no: genOrderNo('04'),
      user: users[1] || users[0],
      items: [products[3] || products[0]],
      status: 'completed',
      remark: '测试订单-已完成',
    });

    // 已取消
    orders.push({
      order_no: genOrderNo('05'),
      user: users[2] || users[0],
      items: [products[0]],
      status: 'cancelled',
      remark: '测试订单-已取消',
    });

    for (const o of orders) {
      const user = o.user;
      const items = o.items.map((p) => {
        const price = Number(p.price || 0);
        const quantity = 1;
        const total_price = price * quantity;
        // images 列是 JSON，驱动一般会自动解析成数组；这里做一下兼容
        let cover = null;
        if (Array.isArray(p.images) && p.images.length > 0) {
          cover = p.images[0];
        } else if (typeof p.images === 'string') {
          try {
            const arr = JSON.parse(p.images);
            if (Array.isArray(arr) && arr.length > 0) cover = arr[0];
          } catch (e) {}
        }
        return {
          product_id: p.id,
          name: p.name,
          price,
          quantity,
          total_price,
          cover,
        };
      });

      const totalAmount = items.reduce((sum, item) => sum + item.total_price, 0);
      const discountAmount = 0;
      const shippingFee = 10;
      const finalAmount = totalAmount - discountAmount + shippingFee;

      const shippingAddress = {
        name: user.nickname || '测试收货人',
        phone: user.phone || '13800000000',
        province: '测试省',
        city: '测试市',
        district: '测试区',
        detail: '测试街道 1 号',
      };

      const [result] = await connection.query(
        `INSERT INTO orders (order_no, user_id, items, total_amount, discount_amount, shipping_fee, final_amount, status, payment_method, shipping_address, remark)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           user_id = VALUES(user_id),
           items = VALUES(items),
           total_amount = VALUES(total_amount),
           discount_amount = VALUES(discount_amount),
           shipping_fee = VALUES(shipping_fee),
           final_amount = VALUES(final_amount),
           status = VALUES(status),
           payment_method = VALUES(payment_method),
           shipping_address = VALUES(shipping_address),
           remark = VALUES(remark)`,
        [
          o.order_no,
          user.id,
          JSON.stringify(items),
          totalAmount,
          discountAmount,
          shippingFee,
          finalAmount,
          o.status,
          o.status === 'pending' ? null : 'wechat_pay',
          JSON.stringify(shippingAddress),
          o.remark,
        ],
      );

      console.log('✅ 插入/更新订单成功:', o.order_no, '影响行数:', result.affectedRows);
    }

    console.log('\n🎉 测试订单插入完成！\n');
  } catch (error) {
    console.error('❌ 插入测试订单失败:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedTestOrders();

