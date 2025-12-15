# 系统管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 管理员账号管理接口

### 1. 获取管理员列表

**接口地址**: `GET /admins`

**权限要求**: admin角色

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| keyword | string | 否 | 用户名/昵称 |
| role | string | 否 | 角色(admin/manager/operator) |
| status | number | 否 | 状态 |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "username": "admin",
        "nickname": "超级管理员",
        "email": "admin@example.com",
        "phone": "13800138000",
        "avatar": "https://...",
        "role": "admin",
        "status": 1,
        "last_login_time": "2024-01-10 10:00:00",
        "last_login_ip": "127.0.0.1",
        "created_at": "2024-01-01 10:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 10,
      "pages": 1
    }
  }
}
```

### 2. 创建管理员

**接口地址**: `POST /admins`

**权限要求**: admin角色

**请求体**:
```json
{
  "username": "manager01",
  "password": "123456",
  "nickname": "运营经理",
  "email": "manager@example.com",
  "phone": "13800138001",
  "role": "manager"
}
```

### 3. 更新管理员

**接口地址**: `PUT /admins/:id`

**权限要求**: admin角色

### 4. 删除管理员

**接口地址**: `DELETE /admins/:id`

**权限要求**: admin角色

**注意**: 不能删除自己

## 角色权限管理接口

### 1. 获取角色列表

**接口地址**: `GET /roles`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "超级管理员",
      "code": "admin",
      "description": "拥有所有权限",
      "permissions": [
        "user:view",
        "user:edit",
        "product:view",
        "product:edit",
        "order:view",
        "order:edit"
      ],
      "status": 1,
      "created_at": "2024-01-01 10:00:00"
    }
  ]
}
```

### 2. 创建角色

**接口地址**: `POST /roles`

**权限要求**: admin角色

**请求体**:
```json
{
  "name": "运营经理",
  "code": "manager",
  "description": "负责日常运营",
  "permissions": [
    "user:view",
    "product:view",
    "product:edit",
    "order:view"
  ]
}
```

**权限列表**:
- user:view - 查看用户
- user:edit - 编辑用户
- product:view - 查看商品
- product:edit - 编辑商品
- order:view - 查看订单
- order:edit - 编辑订单
- marketing:view - 查看营销
- marketing:edit - 编辑营销
- statistics:view - 查看统计
- system:view - 查看系统
- system:edit - 编辑系统

### 3. 更新角色

**接口地址**: `PUT /roles/:id`

**权限要求**: admin角色

### 4. 删除角色

**接口地址**: `DELETE /roles/:id`

**权限要求**: admin角色

**注意**: 有管理员使用的角色无法删除

## 系统配置接口

### 1. 获取系统配置

**接口地址**: `GET /system/config`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "site_name": "小程序商城",
    "site_logo": "https://...",
    "site_description": "优质商品，优惠价格",
    "contact_phone": "400-123-4567",
    "contact_email": "service@example.com",
    "wechat_appid": "wx1234567890",
    "wechat_appsecret": "secret123",
    "payment_wechat": "1",
    "payment_alipay": "0",
    "shipping_fee": "10.00",
    "free_shipping_amount": "99.00"
  }
}
```

### 2. 更新系统配置

**接口地址**: `PUT /system/config`

**权限要求**: admin角色

**请求体**:
```json
{
  "configs": {
    "site_name": "小程序商城",
    "contact_phone": "400-123-4567",
    "shipping_fee": "10.00"
  }
}
```

### 3. 获取系统信息

**接口地址**: `GET /system/info`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "version": "1.0.0",
    "nodeVersion": "v18.17.0",
    "platform": "win32",
    "uptime": 3600,
    "memory": {
      "rss": 50000000,
      "heapTotal": 30000000,
      "heapUsed": 20000000,
      "external": 1000000
    }
  }
}
```

## 日志管理接口

### 1. 获取操作日志

**接口地址**: `GET /logs`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| module | string | 否 | 模块 |
| action | string | 否 | 操作 |
| user_id | number | 否 | 用户ID |
| startDate | string | 否 | 开始日期 |
| endDate | string | 否 | 结束日期 |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "user_id": 1,
        "action": "创建商品",
        "module": "product",
        "details": "商品: iPhone 15 Pro",
        "ip": "127.0.0.1",
        "status": "success",
        "created_at": "2024-01-10 10:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1000,
      "pages": 100
    }
  }
}
```

### 2. 清除旧日志

**接口地址**: `DELETE /logs/clear`

**权限要求**: admin角色

**请求体**:
```json
{
  "days": 30
}
```

**说明**: 清除指定天数之前的日志

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

## 使用注意事项

1. 管理员账号创建后密码不可找回，请妥善保管
2. 角色权限修改后需要重新登录才能生效
3. 系统配置修改会立即生效
4. 操作日志会自动记录所有管理操作
5. 建议定期清理旧日志以节省存储空间
6. admin角色拥有所有权限，不可删除

