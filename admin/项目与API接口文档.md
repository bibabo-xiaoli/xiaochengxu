# 项目说明与 API 接口文档

## 一、项目总体结构

本项目由三部分组成：

1. **微信小程序前台**（用户下单端）
   - 目录：`dianshang/`
   - 功能：商品浏览、下单、提交收货信息等。

2. **Node.js + Express + MySQL 后端服务**
   - 目录：`dianshang/admin/server`
   - 功能：对接小程序 & 管理端，提供统一的 RESTful API，使用 JWT 做管理员认证。

3. **Vue3 + Element Plus 后台管理前端**
   - 目录：`dianshang/admin/frontend`
   - 功能：商品管理、分类管理、订单管理、数据统计、系统管理等。

数据库：MySQL，默认库名为 `xiaochengxu`。

---

## 二、后端服务基础信息

- 基础地址（Base URL）：`http://localhost:8888`
- API 前缀（Prefix）：`/api`
- 统一响应格式：

```json
{
  "code": 0,          // 0 表示成功，其他值表示业务或权限错误
  "message": "操作成功",
  "data": {}          // 具体数据内容
}
```

错误示例：

```json
{
  "code": 401,
  "message": "未授权",
  "data": null
}
```

---

## 三、认证与管理员账号 (Auth)

- **登录**：`POST /api/auth/login`
  - 请求体：`{ "username": "admin", "password": "admin123" }`
  - 返回：管理员信息 + JWT Token

- **获取当前登录管理员信息**：`GET /api/auth/info`
- **登出**：`POST /api/auth/logout`
- **修改密码**：`PUT /api/auth/password`

所有需要登录的接口，都需要在请求头中携带：

```http
Authorization: Bearer <token>
```

---

## 四、商品与分类管理 (Products & Categories)

### 1. 商品管理

- 获取商品列表：`GET /api/products`
- 获取商品详情：`GET /api/products/:id`
- 创建商品：`POST /api/products`
- 更新商品：`PUT /api/products/:id`
- 删除商品：`DELETE /api/products/:id`

> 说明：后端对接了两套表结构（新表与小程序旧表），会自动兼容映射字段。

### 2. 分类管理

- 获取分类列表：`GET /api/categories`
- 获取分类树：`GET /api/categories/tree`
- 获取分类详情：`GET /api/categories/:id`
- 创建分类：`POST /api/categories`
- 更新分类：`PUT /api/categories/:id`

---

## 五、订单管理 (Orders)

> 详细字段示例与状态说明请参考：`dianshang/admin/订单管理模块_API接口文档.md`

- 获取订单列表：`GET /api/orders`
- 获取订单详情：`GET /api/orders/:id`
- 创建订单：`POST /api/orders`
- 更新订单状态：`PUT /api/orders/:id/status`
- 发货（将状态置为 shipped）：`PUT /api/orders/:id/ship`
- 取消订单：`PUT /api/orders/:id/cancel`
- 处理退款（当前简化为状态回退为 cancelled）：`PUT /api/orders/:id/refund`
- 删除订单：`DELETE /api/orders/:id`

当前订单表主要字段：

- `order_id`：主键 ID
- `order_no`：订单号
- `user_id`：用户 ID（外键关联 `users.user_id`）
- `total_amount`：订单总金额
- `pay_amount`：实付金额
- `status`：订单状态（0 待付款、1 已付款、2 已发货、3 已完成、4 已取消）
- `receiver_name` / `receiver_phone` / `receiver_address`：收货信息
- `created_at` / `updated_at`：时间戳

---

## 六、数据统计 (Statistics)

> 用于后台仪表盘、销售统计图表等。

- 获取概览统计：`GET /api/statistics/overview`
- 获取销售统计：`GET /api/statistics/sales`

---

## 七、系统管理与日志 (System)

- 管理员管理：`/api/admins` 相关接口
- 角色管理：`/api/roles` 相关接口
- 系统配置：`/api/system` 相关接口
- 登录日志：读取 `login_logs` 表的接口
- 操作日志：读取 `operation_logs` 表的接口

> 登录和关键操作（如创建订单、发货、取消订单等）会通过 `Logger` 工具自动记录到日志表中。

---

## 八、微信小程序与后台的关系简述

1. **小程序端**：
   - 商品列表、商品详情：调用后端 `/api/products`、`/api/products/:id`。
   - 下单：调用 `/api/orders`，写入 `orders` 表，并使用 `user_id` 与 `users` 表建立外键关系。

2. **后台管理端**：
   - 通过 `/api/auth/login` 登录，获取 Token；
   - 在“订单管理”模块中查看所有订单列表、详情，并进行发货 / 取消 / 退款等操作；
   - 在“商品管理”“分类管理”中维护商品与分类；
   - 在“数据统计”中查看销售与概览统计；
   - 在“系统管理”中查看管理员、配置与日志。

---

（后续如果你扩展库存联动、销量统计、用户黑名单等功能，可以在本文件后追加新的章节来说明对应的接口和业务规则。）

