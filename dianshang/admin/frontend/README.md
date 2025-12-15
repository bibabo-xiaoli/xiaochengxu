# 小程序后台管理系统 - 前端

基于 Vue 3 + Vite + Element Plus + TypeScript 开发的小程序后台管理系统前端。

## 技术栈

- **Vue 3.4.15** - 渐进式 JavaScript 框架
- **Vite 5.0.11** - 下一代前端构建工具
- **Element Plus 2.5.4** - Vue 3 组件库
- **TypeScript 5.3.3** - JavaScript 的超集
- **Pinia 2.1.7** - Vue 状态管理
- **Vue Router 4.2.5** - Vue 路由管理
- **Axios 1.6.5** - HTTP 客户端
- **ECharts 5.4.3** - 数据可视化图表库

## 功能模块

### 1. 用户管理
- 用户列表（查看、搜索、筛选）
- 用户详情
- 用户状态管理
- 积分管理

### 2. 商品管理
- 商品列表（CRUD操作）
- 商品分类管理
- 商品库存管理
- 商品图片管理

### 3. 订单管理
- 订单列表
- 订单详情
- 订单状态管理
- 发货管理

### 4. 营销管理
- 优惠券管理
- 促销活动管理
- 积分商城

### 5. 数据统计
- 销售数据统计
- 用户数据分析
- 商品销售排行

### 6. 系统管理
- 管理员账号管理
- 角色权限管理
- 系统配置
- 操作日志

### 7. 内容管理
- 轮播图管理
- 公告管理
- 帮助中心
- 关于我们

### 8. 库存管理
- 库存记录
- 库存预警
- 入库/出库/盘点

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:3000` 启动

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 项目结构

```
frontend/
├── src/
│   ├── api/              # API 接口封装
│   │   ├── auth.ts       # 认证接口
│   │   ├── user.ts       # 用户接口
│   │   ├── product.ts    # 商品接口
│   │   ├── order.ts      # 订单接口
│   │   ├── marketing.ts  # 营销接口
│   │   ├── statistics.ts # 统计接口
│   │   ├── system.ts     # 系统接口
│   │   ├── content.ts    # 内容接口
│   │   ├── inventory.ts  # 库存接口
│   │   └── upload.ts     # 上传接口
│   ├── layout/           # 布局组件
│   │   ├── index.vue     # 主布局
│   │   └── components/   # 布局子组件
│   ├── router/           # 路由配置
│   │   └── index.ts      # 路由定义
│   ├── stores/           # Pinia 状态管理
│   │   ├── index.ts      # Store 入口
│   │   ├── user.ts       # 用户状态
│   │   └── app.ts        # 应用状态
│   ├── utils/            # 工具函数
│   │   ├── request.ts    # Axios 封装
│   │   ├── auth.ts       # 认证工具
│   │   └── format.ts     # 格式化工具
│   ├── views/            # 页面组件
│   │   ├── login/        # 登录页
│   │   ├── dashboard/    # 首页
│   │   ├── user/         # 用户管理
│   │   ├── product/      # 商品管理
│   │   ├── order/        # 订单管理
│   │   ├── marketing/    # 营销管理
│   │   ├── statistics/   # 数据统计
│   │   ├── system/       # 系统管理
│   │   ├── content/      # 内容管理
│   │   └── inventory/    # 库存管理
│   ├── App.vue           # 根组件
│   └── main.ts           # 入口文件
├── index.html            # HTML 模板
├── vite.config.ts        # Vite 配置
├── tsconfig.json         # TypeScript 配置
└── package.json          # 项目配置

## 环境配置

### 开发环境 (.env.development)

```
VITE_API_BASE_URL=http://localhost:8888/api
```

### 生产环境 (.env.production)

```
VITE_API_BASE_URL=https://your-api-domain.com/api
```

## 默认账号

- 用户名: `admin`
- 密码: `admin123`

## 注意事项

1. 确保后端服务器已启动（端口 8888）
2. 确保 MySQL 数据库已配置并运行
3. 首次使用需要运行数据库初始化脚本

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge

## 开发规范

- 使用 TypeScript 进行类型检查
- 使用 Composition API 编写组件
- 遵循 Vue 3 官方风格指南
- 使用 ESLint 进行代码检查

## License

MIT

