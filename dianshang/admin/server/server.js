const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

// 支持通过 CORS_ORIGIN 环境变量配置多个允许的前端来源，使用逗号分隔
const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const { testConnection } = require('./config/database');
const Response = require('./utils/response');

// 创建 Express 应用
const app = express();

// 安全中间件
// 为了让微信小程序等外部域名能直接访问图片，这里放宽跨域资源策略
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// 压缩响应
app.use(compression());

// CORS 配置：支持多个来源（通过 CORS_ORIGIN 配置，逗号分隔）
app.use(cors({
  origin(origin, callback) {
    // 非浏览器请求（如 Postman）通常没有 Origin，直接放行
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
}));

// 请求体解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 日志中间件
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// 限流中间件
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 1000, // 限制1000个请求
  message: '请求过于频繁，请稍后再试'
});
app.use('/api/', limiter);

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API 根路径 - 返回可用 API 列表（必须在子路由之前定义）
app.get('/api', (req, res) => {
  Response.success(res, {
    version: '1.0.0',
    baseUrl: '/api',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        info: 'GET /api/auth/info',
        password: 'PUT /api/auth/password'
      },
      users: {
        list: 'GET /api/users',
        detail: 'GET /api/users/:id'
      },
      products: {
        list: 'GET /api/products',
        detail: 'GET /api/products/:id',
        create: 'POST /api/products',
        update: 'PUT /api/products/:id',
        delete: 'DELETE /api/products/:id'
      },
      categories: {
        list: 'GET /api/categories',
        tree: 'GET /api/categories/tree'
      },
      orders: {
        list: 'GET /api/orders',
        detail: 'GET /api/orders/:id',
        create: 'POST /api/orders',
        updateStatus: 'PUT /api/orders/:id/status'
      },
      statistics: {
        overview: 'GET /api/statistics/overview',
        sales: 'GET /api/statistics/sales'
      },
	      admins: 'GET /api/admins',
	      roles: 'GET /api/roles',
	      system: 'GET /api/system',
	      logs: 'GET /api/logs',
	      banners: 'GET /api/banners',
	      announcements: 'GET /api/announcements',
	      coupons: 'GET /api/coupons',
	      promotions: 'GET /api/promotions',
	      points: 'GET /api/points',
	      inventory: 'GET /api/inventory',
	      upload: 'POST /api/upload',
	      help: 'GET /api/help',
	      about: 'GET /api/about',
	      homeServices: 'GET /api/home-services'
    },
    healthCheck: '/health',
    timestamp: new Date().toISOString()
  }, 'API 服务运行正常');
});

// API 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/wechat', require('./routes/wechat'));
app.use('/api/users', require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
	app.use('/api/orders', require('./routes/orders'));
	app.use('/api/user/orders', require('./routes/userOrders'));
	app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/promotions', require('./routes/promotions'));
app.use('/api/points', require('./routes/points'));
app.use('/api/statistics', require('./routes/statistics'));
app.use('/api/admins', require('./routes/admins'));
app.use('/api/roles', require('./routes/roles'));
app.use('/api/system', require('./routes/system'));
  app.use('/api/logs', require('./routes/logs'));
  app.use('/api/banners', require('./routes/banners'));
  app.use('/api/announcements', require('./routes/announcements'));
  app.use('/api/help', require('./routes/help'));
	  app.use('/api/about', require('./routes/about'));
	  // 首页服务条配置（小程序首页顶部“平台资质公示”“会员专享优惠”等）
	  app.use('/api/home-services', require('./routes/homeServices'));
	  // 首页活动专区（口碑生活专区 / 服饰专区 等）
	  app.use('/api/home-activities', require('./routes/homeActivities'));
	app.use('/api/inventory', require('./routes/inventory'));
	app.use('/api/upload', require('./routes/upload'));

// 404 处理
app.use((req, res) => {
  Response.error(res, '接口不存在', 404);
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  Response.error(res, err.message || '服务器内部错误', err.status || 500);
});

// 启动服务器
const PORT = process.env.PORT || 8888;

const startServer = async () => {
  // 测试数据库连接
  const dbConnected = await testConnection();
  
  if (!dbConnected) {
    console.error('❌ 数据库连接失败，服务器启动中止');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 服务器运行在端口 ${PORT}`);
    console.log(`📝 环境: ${process.env.NODE_ENV}`);
    console.log(`🌐 API地址: http://localhost:${PORT}/api`);
    console.log(`📊 健康检查: http://localhost:${PORT}/health\n`);
  });
};

startServer();

module.exports = app;

