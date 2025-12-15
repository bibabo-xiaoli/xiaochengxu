# 商品管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 商品分类接口

### 1. 获取分类列表

**接口地址**: `GET /categories`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "电子产品",
      "image": "https://...",
      "parent_id": 0,
      "level": 1,
      "sort": 100,
      "status": 1
    }
  ]
}
```

### 2. 获取分类树

**接口地址**: `GET /categories/tree`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "电子产品",
      "children": [
        {
          "id": 2,
          "name": "手机",
          "children": []
        }
      ]
    }
  ]
}
```

### 3. 创建分类

**接口地址**: `POST /categories`

**请求体**:
```json
{
  "name": "新分类",
  "image": "https://...",
  "parent_id": 0,
  "sort": 100
}
```

### 4. 更新分类

**接口地址**: `PUT /categories/:id`

### 5. 删除分类

**接口地址**: `DELETE /categories/:id`

**注意**: 有子分类或关联商品的分类无法删除

## 商品管理接口

### 1. 获取商品列表

**接口地址**: `GET /products`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| keyword | string | 否 | 商品名称 |
| category_id | number | 否 | 分类ID |
| status | string | 否 | 状态(on_sale/off_sale/sold_out) |
| is_recommended | number | 否 | 是否推荐 |
| is_hot | number | 否 | 是否热销 |
| is_new | number | 否 | 是否新品 |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "iPhone 15 Pro",
        "description": "最新款iPhone",
        "category_id": 2,
        "category_name": "手机",
        "images": ["https://...", "https://..."],
        "price": 7999.00,
        "original_price": 8999.00,
        "stock": 100,
        "sales": 50,
        "status": "on_sale",
        "is_recommended": 1,
        "is_hot": 1,
        "is_new": 1,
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

### 2. 获取商品详情

**接口地址**: `GET /products/:id`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "id": 1,
    "name": "iPhone 15 Pro",
    "description": "最新款iPhone",
    "category_id": 2,
    "category_name": "手机",
    "images": ["https://...", "https://..."],
    "price": 7999.00,
    "original_price": 8999.00,
    "cost_price": 6000.00,
    "stock": 100,
    "sales": 50,
    "unit": "台",
    "specs": [
      {"name": "颜色", "values": ["黑色", "白色"]},
      {"name": "容量", "values": ["128GB", "256GB"]}
    ],
    "skus": [
      {
        "sku_id": "sku001",
        "specs": {"颜色": "黑色", "容量": "128GB"},
        "price": 7999.00,
        "stock": 50
      }
    ],
    "status": "on_sale",
    "is_recommended": 1,
    "is_hot": 1,
    "is_new": 1,
    "sort": 100,
    "views": 1000,
    "created_at": "2024-01-01 10:00:00"
  }
}
```

### 3. 创建商品

**接口地址**: `POST /products`

**请求体**:
```json
{
  "name": "商品名称",
  "description": "商品描述",
  "category_id": 1,
  "images": ["https://...", "https://..."],
  "price": 99.00,
  "original_price": 199.00,
  "cost_price": 50.00,
  "stock": 100,
  "unit": "件",
  "specs": [
    {"name": "颜色", "values": ["红色", "蓝色"]}
  ],
  "skus": [
    {
      "sku_id": "sku001",
      "specs": {"颜色": "红色"},
      "price": 99.00,
      "stock": 50
    }
  ],
  "is_recommended": 1,
  "is_hot": 0,
  "is_new": 1,
  "sort": 100
}
```

### 4. 更新商品

**接口地址**: `PUT /products/:id`

### 5. 删除商品

**接口地址**: `DELETE /products/:id`

### 6. 更新商品状态

**接口地址**: `PUT /products/:id/status`

**请求体**:
```json
{
  "status": "on_sale"
}
```

**状态说明**:
- on_sale: 上架
- off_sale: 下架
- sold_out: 售罄

### 7. 更新商品库存

**接口地址**: `PUT /products/:id/stock`

**请求体**:
```json
{
  "stock": 100
}
```

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 商品/分类不存在 |
| 500 | 服务器错误 |

## 使用注意事项

1. 商品图片需要先通过上传接口上传
2. SKU信息用于多规格商品管理
3. 删除分类前需确保没有关联商品
4. 库存为0时商品状态会自动变为sold_out
5. 商品价格单位为元，保留两位小数

