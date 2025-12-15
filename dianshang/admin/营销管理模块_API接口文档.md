# 营销管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 优惠券管理接口

### 1. 获取优惠券列表

**接口地址**: `GET /coupons`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| status | number | 否 | 状态(1:启用 0:禁用) |
| type | string | 否 | 类型(discount/cash/gift) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "新用户优惠券",
        "code": "NEW2024",
        "type": "discount",
        "value": 0.9,
        "min_amount": 100.00,
        "max_discount": 50.00,
        "total_quantity": 1000,
        "used_quantity": 100,
        "per_user_limit": 1,
        "start_time": "2024-01-01 00:00:00",
        "end_time": "2024-12-31 23:59:59",
        "status": 1,
        "created_at": "2024-01-01 10:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "pages": 5
    }
  }
}
```

**优惠券类型说明**:
- discount: 折扣券（value为折扣率，如0.9表示9折）
- cash: 代金券（value为减免金额）
- gift: 赠品券

### 2. 创建优惠券

**接口地址**: `POST /coupons`

**请求体**:
```json
{
  "name": "新用户优惠券",
  "code": "NEW2024",
  "type": "discount",
  "value": 0.9,
  "min_amount": 100.00,
  "max_discount": 50.00,
  "total_quantity": 1000,
  "per_user_limit": 1,
  "start_time": "2024-01-01 00:00:00",
  "end_time": "2024-12-31 23:59:59",
  "description": "新用户专享9折优惠"
}
```

### 3. 更新优惠券

**接口地址**: `PUT /coupons/:id`

### 4. 删除优惠券

**接口地址**: `DELETE /coupons/:id`

## 促销活动管理接口

### 1. 获取促销活动列表

**接口地址**: `GET /promotions`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| status | number | 否 | 状态 |
| type | string | 否 | 类型(flash_sale/group_buy/full_discount) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "双11大促",
        "type": "flash_sale",
        "description": "限时秒杀活动",
        "banner": "https://...",
        "products": [1, 2, 3],
        "rules": {
          "discount": 0.8,
          "limit_per_user": 5
        },
        "start_time": "2024-11-11 00:00:00",
        "end_time": "2024-11-11 23:59:59",
        "status": 1,
        "sort": 100,
        "created_at": "2024-11-01 10:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 20,
      "pages": 2
    }
  }
}
```

**活动类型说明**:
- flash_sale: 限时秒杀
- group_buy: 拼团活动
- full_discount: 满减活动

### 2. 创建促销活动

**接口地址**: `POST /promotions`

**请求体**:
```json
{
  "name": "双11大促",
  "type": "flash_sale",
  "description": "限时秒杀活动",
  "banner": "https://...",
  "products": [1, 2, 3],
  "rules": {
    "discount": 0.8,
    "limit_per_user": 5
  },
  "start_time": "2024-11-11 00:00:00",
  "end_time": "2024-11-11 23:59:59",
  "sort": 100
}
```

### 3. 更新促销活动

**接口地址**: `PUT /promotions/:id`

### 4. 删除促销活动

**接口地址**: `DELETE /promotions/:id`

## 积分商城管理接口

### 1. 获取积分商品列表

**接口地址**: `GET /points/products`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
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
        "name": "10元代金券",
        "description": "可抵扣10元",
        "image": "https://...",
        "points": 1000,
        "stock": 100,
        "exchange_count": 50,
        "status": 1,
        "sort": 100,
        "created_at": "2024-01-01 10:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 30,
      "pages": 3
    }
  }
}
```

### 2. 创建积分商品

**接口地址**: `POST /points/products`

**请求体**:
```json
{
  "name": "10元代金券",
  "description": "可抵扣10元",
  "image": "https://...",
  "points": 1000,
  "stock": 100,
  "sort": 100
}
```

### 3. 更新积分商品

**接口地址**: `PUT /points/products/:id`

### 4. 删除积分商品

**接口地址**: `DELETE /points/products/:id`

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

## 使用注意事项

1. 优惠券code必须唯一
2. 优惠券有效期内才能使用
3. 促销活动可以关联多个商品
4. 积分商品库存为0时无法兑换
5. 活动规则根据不同类型有不同的配置

