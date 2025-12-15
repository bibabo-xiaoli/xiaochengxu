# 用户管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)
- **请求头**: 
  - `Authorization: Bearer {token}`
  - `Content-Type: application/json`

## 接口列表

### 1. 获取用户列表

**接口地址**: `GET /users`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码，默认1 |
| limit | number | 否 | 每页数量，默认10 |
| keyword | string | 否 | 搜索关键词（昵称/手机/邮箱） |
| status | number | 否 | 用户状态（1:启用 0:禁用） |
| level | number | 否 | 用户等级 |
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
        "openid": "oxxxxxx",
        "nickname": "张三",
        "avatar": "https://...",
        "phone": "13800138000",
        "email": "user@example.com",
        "gender": 1,
        "level": 1,
        "points": 100,
        "balance": 0.00,
        "status": 1,
        "register_time": "2024-01-01 10:00:00",
        "last_login_time": "2024-01-10 15:30:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "pages": 10
    }
  }
}
```

### 2. 获取用户详情

**接口地址**: `GET /users/:id`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | number | 是 | 用户ID |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "user": {
      "id": 1,
      "openid": "oxxxxxx",
      "nickname": "张三",
      "avatar": "https://...",
      "phone": "13800138000",
      "email": "user@example.com",
      "gender": 1,
      "level": 1,
      "points": 100,
      "balance": 0.00,
      "status": 1,
      "register_time": "2024-01-01 10:00:00",
      "last_login_time": "2024-01-10 15:30:00"
    },
    "orders": [
      {
        "id": 1,
        "order_no": "202401010001",
        "total_amount": 99.00,
        "status": "completed",
        "created_at": "2024-01-05 10:00:00"
      }
    ]
  }
}
```

### 3. 更新用户状态

**接口地址**: `PUT /users/:id/status`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | number | 是 | 用户ID |

**请求体**:
```json
{
  "status": 1
}
```

**响应示例**:
```json
{
  "code": 0,
  "message": "用户状态更新成功",
  "data": null
}
```

### 4. 更新用户等级

**接口地址**: `PUT /users/:id/level`

**请求体**:
```json
{
  "level": 2
}
```

### 5. 调整用户积分

**接口地址**: `PUT /users/:id/points`

**请求体**:
```json
{
  "type": "add",
  "points": 100,
  "reason": "活动奖励"
}
```

**参数说明**:
- type: "add"(增加) 或 "subtract"(减少)
- points: 积分数量
- reason: 调整原因

### 6. 删除用户

**接口地址**: `DELETE /users/:id`

**响应示例**:
```json
{
  "code": 0,
  "message": "用户删除成功",
  "data": null
}
```

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权，请先登录 |
| 404 | 用户不存在 |
| 500 | 服务器内部错误 |

## 使用注意事项

1. 所有接口都需要管理员登录后获取的 Token
2. Token 需要放在请求头的 Authorization 字段中
3. 删除用户操作不可恢复，请谨慎操作
4. 积分调整会记录操作日志
5. 用户状态为禁用时，用户无法登录小程序

