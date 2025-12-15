# 订单管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 接口列表

### 1. 获取订单列表

**接口地址**: `GET /orders`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码，默认1 |
| limit | number | 否 | 每页数量，默认10 |
| order_no | string | 否 | 订单号（与 keyword 二选一） |
| keyword | string | 否 | 模糊搜索（订单号） |
| status | string | 否 | 订单状态（pending/paid/shipped/completed/cancelled） |
| user_id / userId | number | 否 | 用户ID |
| startDate | string | 否 | 开始日期（含） |
| endDate | string | 否 | 结束日期（含） |

**订单状态说明**:
- pending: 待付款
- paid: 已付款
- shipped: 已发货
- completed: 已完成
- cancelled: 已取消

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "order_no": "202401010001",
        "user_id": 1,
        "user_nickname": "张三",
        "user_avatar": "https://...",
        "total_amount": 199.00,
        "discount_amount": 10.00,
        "shipping_fee": 10.00,
        "final_amount": 199.00,
        "status": "paid",
        "payment_method": "wechat",
        "payment_time": "2024-01-01 10:05:00",
        "shipping_time": null,
        "completed_time": null,
        "cancelled_time": null,
        "created_at": "2024-01-01 10:00:00"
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

### 2. 获取订单详情

**接口地址**: `GET /orders/:id`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "id": 1,
    "order_no": "202401010001",
    "user_id": 1,
    "user_nickname": "张三",
    "user_avatar": "https://...",
    "items": [
      {
        "productId": 1,
        "productName": "iPhone 15 Pro",
        "productImage": "https://...",
        "specs": "黑色 128GB",
        "price": 7999.00,
        "quantity": 1,
        "subtotal": 7999.00
      }
    ],
    "total_amount": 7999.00,
    "discount_amount": 0.00,
    "shipping_fee": 10.00,
    "final_amount": 8009.00,
    "status": "paid",
    "payment_method": "wechat",
    "payment_no": "wx202401010001",
    "shipping_address": {
      "name": "张三",
      "phone": "13800138000",
      "province": "广东省",
      "city": "深圳市",
      "district": "南山区",
      "detail": "科技园南区"
    },
    "shipping_no": "",
    "shipping_company": "",
    "remark": "请尽快发货",
    "refund_reason": "",
    "refund_amount": 0.00,
    "payment_time": "2024-01-01 10:05:00",
    "shipping_time": null,
    "completed_time": null,
    "cancelled_time": null,
    "created_at": "2024-01-01 10:00:00"
  }
}
```

### 3. 更新订单状态

**接口地址**: `PUT /orders/:id/status`

**请求体**:
```json
{
  "status": "shipped"
}
```

**响应示例**:
```json
{
  "code": 0,
  "message": "订单状态更新成功",
  "data": null
}
```

### 4. 发货（简化版，仅更新订单状态为 shipped）

**接口地址**: `PUT /orders/:id/ship`

**说明**：当前版本订单表尚未存储物流公司、运单号等详细物流信息，本接口仅将订单状态更新为 `shipped`，同时记录一条操作日志。

**请求体**:

```json
{}
```

> 管理端目前在发货弹窗中填写的“物流公司、物流单号”只在前端做校验提示，并未写入数据库，后续扩展表结构后可在此接口中一并保存。

**响应示例**:

```json
{
  "code": 0,
  "message": "发货成功",
  "data": null
}
```

### 5. 处理退款

**接口地址**: `PUT /orders/:id/refund`

**请求体**:
```json
{
  "refund_amount": 199.00,
  "refund_reason": "商品质量问题"
}
```

**响应示例**:
```json
{
  "code": 0,
  "message": "退款处理成功",
  "data": null
}
```

### 6. 删除订单

**接口地址**: `DELETE /orders/:id`

**注意**: 只能删除已取消或已完成的订单

**响应示例**:
```json
{
  "code": 0,
  "message": "订单删除成功",
  "data": null
}
```

## 订单状态流转

```
pending(待付款) -> paid(已付款) -> shipped(已发货) -> completed(已完成)
                     ↓
                 cancelled(已取消)
```

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 订单不存在 |
| 500 | 服务器错误 |

## 使用注意事项

1. 订单状态更新需要按照流程进行
2. 发货时必须填写物流信息
3. 退款操作会自动更新订单状态为refunded
4. 删除订单操作不可恢复
5. 订单金额单位为元，保留两位小数
6. 订单号格式：年月日+6位流水号

