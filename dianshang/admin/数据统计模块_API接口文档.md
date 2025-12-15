# 数据统计模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 接口列表

### 1. 获取概览统计

**接口地址**: `GET /statistics/overview`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "totalUsers": 10000,
    "totalOrders": 5000,
    "totalProducts": 500,
    "todayOrders": 100,
    "totalRevenue": 500000.00,
    "todayRevenue": 10000.00
  }
}
```

**字段说明**:
- totalUsers: 总用户数
- totalOrders: 总订单数
- totalProducts: 总商品数
- todayOrders: 今日订单数
- totalRevenue: 总营收
- todayRevenue: 今日营收

### 2. 获取销售数据统计

**接口地址**: `GET /statistics/sales`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | string | 否 | 开始日期 |
| endDate | string | 否 | 结束日期 |
| type | string | 否 | 统计类型(day/month/year) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "date": "2024-01-01",
      "totalAmount": 50000.00,
      "orderCount": 100,
      "avgAmount": 500.00
    },
    {
      "date": "2024-01-02",
      "totalAmount": 60000.00,
      "orderCount": 120,
      "avgAmount": 500.00
    }
  ]
}
```

**字段说明**:
- date: 日期
- totalAmount: 总销售额
- orderCount: 订单数量
- avgAmount: 客单价

### 3. 获取商品销售排行

**接口地址**: `GET /statistics/products/ranking`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| limit | number | 否 | 返回数量，默认10 |
| type | string | 否 | 排行类型(sales/revenue) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "iPhone 15 Pro",
      "price": 7999.00,
      "sales": 500,
      "stock": 100,
      "category_name": "手机",
      "total_sales": 500,
      "total_revenue": 3999500.00
    },
    {
      "id": 2,
      "name": "MacBook Pro",
      "price": 12999.00,
      "sales": 300,
      "stock": 50,
      "category_name": "电脑",
      "total_sales": 300,
      "total_revenue": 3899700.00
    }
  ]
}
```

**排行类型说明**:
- sales: 按销量排行
- revenue: 按销售额排行

### 4. 获取用户数据统计

**接口地址**: `GET /statistics/users`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | string | 否 | 开始日期 |
| endDate | string | 否 | 结束日期 |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "newUsers": [
      {
        "date": "2024-01-01",
        "count": 100
      },
      {
        "date": "2024-01-02",
        "count": 120
      }
    ],
    "activeUsers": 5000
  }
}
```

**字段说明**:
- newUsers: 新增用户数据（按日期统计）
- activeUsers: 活跃用户数（最近30天登录过的用户）

## 数据说明

### 统计维度

1. **日统计**: 按天统计数据
2. **月统计**: 按月统计数据
3. **年统计**: 按年统计数据

### 时间范围

- 默认统计最近30天的数据
- 可通过startDate和endDate自定义时间范围
- 时间格式: YYYY-MM-DD

### 数据更新

- 实时数据: 概览统计、商品排行
- 定时更新: 销售统计、用户统计（每小时更新一次）

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 500 | 服务器错误 |

## 使用注意事项

1. 统计数据基于已完成的订单
2. 金额单位为元，保留两位小数
3. 活跃用户定义为最近30天有登录记录的用户
4. 商品排行默认返回前10名
5. 日期范围不能超过1年
6. 统计数据可能存在延迟（最多1小时）

## 数据导出

所有统计数据都支持导出为Excel格式，在前端页面点击导出按钮即可。

## 图表展示建议

1. **销售趋势**: 使用折线图展示
2. **商品排行**: 使用柱状图展示
3. **用户增长**: 使用面积图展示
4. **概览数据**: 使用卡片展示

