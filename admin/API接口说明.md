# API 接口说明

**服务器地址**: `http://localhost:8888`  
**API 基础路径**: `/api`

## 📋 API 列表

访问 `http://localhost:8888/api` 可以查看所有可用 API 端点列表。

---

## 🔐 认证相关 (Auth)

- **登录**: `POST /api/auth/login`
  - 请求体: `{ "username": "admin", "password": "admin123" }`
  - 返回: Token 和管理员信息

- **登出**: `POST /api/auth/logout` (需要 Token)

- **获取当前用户信息**: `GET /api/auth/info` (需要 Token)

- **修改密码**: `PUT /api/auth/password` (需要 Token)

---

## 👥 用户管理 (Users)

- **获取用户列表**: `GET /api/users` (需要 Token)
  - 查询参数: `page`, `limit`, `keyword`, `status`, `level`

- **获取用户详情**: `GET /api/users/:id` (需要 Token)

---

## 📦 商品管理 (Products)

- **获取商品列表**: `GET /api/products` (需要 Token)
  - 查询参数: `page`, `limit`, `keyword`, `category_id`, `status`

- **获取商品详情**: `GET /api/products/:id` (需要 Token)

- **创建商品**: `POST /api/products` (需要 Token)

- **更新商品**: `PUT /api/products/:id` (需要 Token)

- **删除商品**: `DELETE /api/products/:id` (需要 Token)

---

## 📁 分类管理 (Categories)

- **获取分类列表**: `GET /api/categories` (需要 Token)

- **获取分类树**: `GET /api/categories/tree` (需要 Token)

---

## 🛒 订单管理 (Orders)

- **获取订单列表**: `GET /api/orders` (需要 Token)
  - 查询参数: `page`, `limit`, `keyword`, `status`, `userId`

- **获取订单详情**: `GET /api/orders/:id` (需要 Token)

- **创建订单**: `POST /api/orders` (需要 Token)

- **更新订单状态**: `PUT /api/orders/:id/status` (需要 Token)

---

## 📊 数据统计 (Statistics)

- **获取概览统计**: `GET /api/statistics/overview` (需要 Token)

- **获取销售数据**: `GET /api/statistics/sales` (需要 Token)

---

## 🔧 其他 API

- **管理员管理**: `GET /api/admins` (需要 Token)
- **角色管理**: `GET /api/roles` (需要 Token)
- **系统配置**: `GET /api/system` (需要 Token)
- **日志管理**: `GET /api/logs` (需要 Token)
- **轮播图管理**: `GET /api/banners` (需要 Token)
- **公告管理**: `GET /api/announcements` (需要 Token)
- **优惠券管理**: `GET /api/coupons` (需要 Token)
- **促销活动**: `GET /api/promotions` (需要 Token)
- **积分管理**: `GET /api/points` (需要 Token)
- **库存管理**: `GET /api/inventory` (需要 Token)
- **文件上传**: `POST /api/upload` (需要 Token)
- **帮助中心**: `GET /api/help` (需要 Token)
- **关于我们**: `GET /api/about` (需要 Token)

---

## 💡 使用说明

### 1. 访问 API 根路径

访问 `http://localhost:8888/api` 可以查看所有可用 API 端点列表。

### 2. 认证 Token

大部分 API 需要 Token 认证，需要在请求头中添加：

```
Authorization: Bearer <your-token>
```

### 3. 健康检查

访问 `http://localhost:8888/health` 可以检查服务器状态。

---

## 📝 响应格式

所有 API 响应遵循统一格式：

```json
{
  "code": 0,           // 0 表示成功，其他值表示错误
  "message": "操作成功",
  "data": {}           // 返回的数据
}
```

错误响应示例：

```json
{
  "code": 404,
  "message": "接口不存在",
  "data": null
}
```

---

## ✅ 测试示例

### 测试健康检查
```bash
curl http://localhost:8888/health
```

### 测试 API 列表
```bash
curl http://localhost:8888/api
```

### 测试登录
```bash
curl -X POST http://localhost:8888/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```



