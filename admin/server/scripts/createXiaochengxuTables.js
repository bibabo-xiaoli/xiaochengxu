const mysql = require('mysql2/promise');

// 数据库配置
const config = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '114856'
};

const DB_NAME = 'xiaochengxu';

async function createDatabaseAndTables() {
  let connection;
  
  try {
    console.log('🚀 开始创建数据库和表...\n');
    console.log(`📋 配置信息:`);
    console.log(`   主机: ${config.host}:${config.port}`);
    console.log(`   用户名: ${config.user}`);
    console.log(`   数据库名: ${DB_NAME}\n`);

    // 1. 先连接MySQL服务器（不指定数据库）
    console.log('⏳ 正在连接 MySQL 服务器...');
    connection = await mysql.createConnection(config);
    console.log('✅ MySQL 服务器连接成功\n');

    // 2. 检查数据库是否存在，不存在则创建
    console.log(`⏳ 正在检查数据库 "${DB_NAME}"...`);
    const [databases] = await connection.query('SHOW DATABASES');
    const dbExists = databases.some(db => db.Database === DB_NAME);

    if (dbExists) {
      console.log(`✅ 数据库 "${DB_NAME}" 已存在\n`);
    } else {
      console.log(`⏳ 正在创建数据库 "${DB_NAME}"...`);
      await connection.query(`CREATE DATABASE ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`✅ 数据库 "${DB_NAME}" 创建成功\n`);
    }

    // 3. 使用数据库
    await connection.query(`USE ${DB_NAME}`);

    // 4. 创建表
    console.log('⏳ 开始创建数据表...\n');

    // 4.1 用户表（users）
    console.log('📝 创建用户表（users）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
        wx_openid VARCHAR(64) UNIQUE NOT NULL COMMENT '微信OpenID',
        wx_unionid VARCHAR(64) UNIQUE COMMENT '微信UnionID',
        nickname VARCHAR(50) NOT NULL COMMENT '用户昵称',
        avatar_url VARCHAR(255) COMMENT '头像地址',
        phone VARCHAR(20) UNIQUE COMMENT '手机号',
        gender TINYINT DEFAULT 0 COMMENT '性别：0=未知/1=男/2=女',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_wx_openid (wx_openid),
        INDEX idx_phone (phone)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表'
    `);
    console.log('✅ 用户表创建成功\n');

    // 4.2 商品分类表（categories）
    console.log('📝 创建商品分类表（categories）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS categories (
        category_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '分类ID',
        parent_id INT DEFAULT 0 COMMENT '父分类ID，0=一级分类',
        category_name VARCHAR(50) NOT NULL UNIQUE COMMENT '分类名称',
        icon_url VARCHAR(255) COMMENT '分类图标地址',
        sort_order INT DEFAULT 0 COMMENT '排序顺序，数字越小越靠前',
        status TINYINT DEFAULT 1 COMMENT '状态：0=禁用/1=启用',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_parent_id (parent_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品分类表'
    `);
    console.log('✅ 商品分类表创建成功\n');

    // 4.3 商品表（products）
    console.log('📝 创建商品表（products）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        product_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '商品ID',
        category_id INT NOT NULL COMMENT '分类ID',
        product_name VARCHAR(200) NOT NULL COMMENT '商品名称',
        subtitle VARCHAR(255) COMMENT '商品副标题',
        main_image VARCHAR(255) NOT NULL COMMENT '主图URL',
        sub_images JSON COMMENT '商品图片数组',
        price DECIMAL(10,2) NOT NULL COMMENT '售价，≥0',
        original_price DECIMAL(10,2) COMMENT '原价，≥0',
        stock INT DEFAULT 0 COMMENT '库存数量，≥0',
        sales INT DEFAULT 0 COMMENT '销量',
        description TEXT COMMENT '商品描述',
        detail TEXT COMMENT '商品详情',
        is_recommend TINYINT DEFAULT 0 COMMENT '是否推荐：0=不推荐/1=推荐',
        status TINYINT DEFAULT 1 COMMENT '状态：0=下架/1=上架',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_category_id (category_id),
        INDEX idx_status (status),
        INDEX idx_is_recommend (is_recommend),
        FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品表'
    `);
    console.log('✅ 商品表创建成功\n');

    // 4.4 订单表（orders）
    console.log('📝 创建订单表（orders）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        order_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '订单ID',
        order_no VARCHAR(32) UNIQUE NOT NULL COMMENT '订单号',
        user_id INT NOT NULL COMMENT '用户ID',
        total_amount DECIMAL(10,2) NOT NULL COMMENT '订单总金额，≥0',
        pay_amount DECIMAL(10,2) NOT NULL COMMENT '实付金额，≥0',
        pay_type TINYINT DEFAULT 1 COMMENT '支付类型：1=微信支付',
        pay_time DATETIME COMMENT '支付时间',
        status TINYINT DEFAULT 0 COMMENT '订单状态：0=待支付/1=已支付/2=已发货/3=已完成/4=已取消',
        receiver_name VARCHAR(50) NOT NULL COMMENT '收货人姓名',
        receiver_phone VARCHAR(20) NOT NULL COMMENT '收货人电话',
        receiver_address VARCHAR(255) NOT NULL COMMENT '收货地址',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_order_no (order_no),
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单表'
    `);
    console.log('✅ 订单表创建成功\n');

    // 4.5 订单详情表（order_items）
    console.log('📝 创建订单详情表（order_items）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        order_item_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '订单详情ID',
        order_id INT NOT NULL COMMENT '订单ID',
        product_id INT NOT NULL COMMENT '商品ID',
        product_name VARCHAR(200) NOT NULL COMMENT '下单时的商品名称',
        product_image VARCHAR(255) NOT NULL COMMENT '下单时的商品图片',
        product_price DECIMAL(10,2) NOT NULL COMMENT '下单时的商品单价',
        quantity INT NOT NULL COMMENT '购买数量，≥1',
        subtotal_amount DECIMAL(10,2) NOT NULL COMMENT '小计金额=单价×数量',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        INDEX idx_order_id (order_id),
        INDEX idx_product_id (product_id),
        FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单详情表'
    `);
    console.log('✅ 订单详情表创建成功\n');

    // 4.6 收货地址表（addresses）
    console.log('📝 创建收货地址表（addresses）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS addresses (
        address_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '地址ID',
        user_id INT NOT NULL COMMENT '用户ID',
        receiver_name VARCHAR(50) NOT NULL COMMENT '收货人姓名',
        receiver_phone VARCHAR(20) NOT NULL COMMENT '收货人电话',
        province VARCHAR(20) NOT NULL COMMENT '省份',
        city VARCHAR(20) NOT NULL COMMENT '城市',
        district VARCHAR(20) NOT NULL COMMENT '区县',
        detail_address VARCHAR(255) NOT NULL COMMENT '详细地址',
        is_default TINYINT DEFAULT 0 COMMENT '是否默认：0=非默认/1=默认地址',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_user_id (user_id),
        INDEX idx_is_default (is_default),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='收货地址表'
    `);
    console.log('✅ 收货地址表创建成功\n');

    // 4.7 轮播图表（banners）
    console.log('📝 创建轮播图表（banners）...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS banners (
        banner_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '轮播图ID',
        title VARCHAR(100) NOT NULL COMMENT '轮播图标题',
        image_url VARCHAR(255) NOT NULL COMMENT '轮播图图片URL',
        status TINYINT DEFAULT 1 COMMENT '状态：0=禁用/1=启用',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='轮播图表'
    `);
    console.log('✅ 轮播图表创建成功\n');

    // 5. 验证表是否创建成功
    console.log('🔍 验证表创建结果...\n');
    const [tables] = await connection.query('SHOW TABLES');
    const tableNames = tables.map(table => {
      const key = Object.keys(table)[0];
      return table[key];
    });

    console.log('📊 已创建的表:');
    tableNames.forEach((tableName, index) => {
      console.log(`   ${index + 1}. ${tableName}`);
    });

    await connection.end();
    console.log('\n' + '='.repeat(50));
    console.log(`✅ 数据库 "${DB_NAME}" 和所有表创建成功！`);
    console.log(`📊 共创建 ${tableNames.length} 张表\n`);
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ 创建失败:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 提示: 无法连接到 MySQL 服务器，请确保:');
      console.error('   1. MySQL 服务已启动');
      console.error('   2. 主机和端口配置正确');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('💡 提示: 用户名或密码错误');
    } else {
      console.error('💡 错误详情:', error);
    }
    
    if (connection) {
      await connection.end();
    }
    process.exit(1);
  }
}

createDatabaseAndTables();



