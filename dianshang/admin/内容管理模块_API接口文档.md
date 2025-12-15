# 内容管理模块 API 接口文档

## 基础信息

- **Base URL**: `http://localhost:8888/api`
- **认证方式**: Bearer Token (JWT)

## 轮播图管理接口

### 1. 获取轮播图列表

**接口地址**: `GET /banners`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| status | number | 否 | 状态(1:启用 0:禁用) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "title": "新品上市",
      "image": "https://...",
      "link": "/pages/product/detail?id=1",
      "link_type": "page",
      "sort": 100,
      "start_time": "2024-01-01 00:00:00",
      "end_time": "2024-12-31 23:59:59",
      "status": 1,
      "created_at": "2024-01-01 10:00:00"
    }
  ]
}
```

**链接类型说明**:
- page: 小程序页面
- url: 外部链接
- none: 无链接

### 2. 创建轮播图

**接口地址**: `POST /banners`

**请求体**:
```json
{
  "title": "新品上市",
  "image": "https://...",
  "link": "/pages/product/detail?id=1",
  "link_type": "page",
  "sort": 100,
  "start_time": "2024-01-01 00:00:00",
  "end_time": "2024-12-31 23:59:59"
}
```

### 3. 更新轮播图

**接口地址**: `PUT /banners/:id`

### 4. 删除轮播图

**接口地址**: `DELETE /banners/:id`

## 公告管理接口

### 1. 获取公告列表

**接口地址**: `GET /announcements`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| status | number | 否 | 状态 |
| type | string | 否 | 类型(notice/activity/system) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "title": "系统维护通知",
        "content": "系统将于今晚22:00-24:00进行维护...",
        "type": "system",
        "views": 1000,
        "status": 1,
        "publish_time": "2024-01-10 10:00:00",
        "created_at": "2024-01-10 09:00:00"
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

**公告类型说明**:
- notice: 普通公告
- activity: 活动公告
- system: 系统公告

### 2. 获取公告详情

**接口地址**: `GET /announcements/:id`

**说明**: 访问详情会自动增加浏览量

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "id": 1,
    "title": "系统维护通知",
    "content": "系统将于今晚22:00-24:00进行维护，期间无法访问，请提前做好准备。",
    "type": "system",
    "views": 1001,
    "status": 1,
    "publish_time": "2024-01-10 10:00:00",
    "created_at": "2024-01-10 09:00:00"
  }
}
```

### 3. 创建公告

**接口地址**: `POST /announcements`

**请求体**:
```json
{
  "title": "系统维护通知",
  "content": "系统将于今晚22:00-24:00进行维护...",
  "type": "system",
  "publish_time": "2024-01-10 10:00:00"
}
```

### 4. 更新公告

**接口地址**: `PUT /announcements/:id`

### 5. 删除公告

**接口地址**: `DELETE /announcements/:id`

## 帮助中心管理接口

### 1. 获取帮助文章列表

**接口地址**: `GET /help`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| status | number | 否 | 状态 |
| category | string | 否 | 分类(account/order/payment/shipping/other) |

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "question": "如何注册账号？",
        "answer": "打开小程序，点击我的，点击登录按钮...",
        "category": "account",
        "views": 500,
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

**分类说明**:
- account: 账号相关
- order: 订单相关
- payment: 支付相关
- shipping: 物流相关
- other: 其他问题

### 2. 获取帮助文章详情

**接口地址**: `GET /help/:id`

**说明**: 访问详情会自动增加浏览量

### 3. 创建帮助文章

**接口地址**: `POST /help`

**请求体**:
```json
{
  "question": "如何注册账号？",
  "answer": "打开小程序，点击我的，点击登录按钮...",
  "category": "account",
  "sort": 100
}
```

### 4. 更新帮助文章

**接口地址**: `PUT /help/:id`

### 5. 删除帮助文章

**接口地址**: `DELETE /help/:id`

## 关于我们管理接口

### 1. 获取关于我们信息

**接口地址**: `GET /about`

**响应示例**:
```json
{
  "code": 0,
  "message": "获取成功",
  "data": {
    "id": 1,
    "company_name": "XX科技有限公司",
    "description": "我们是一家专注于...",
    "address": "广东省深圳市南山区科技园",
    "phone": "400-123-4567",
    "email": "service@example.com",
    "wechat": "company_wechat",
    "business_hours": "周一至周五 9:00-18:00",
    "logo": "https://...",
    "images": ["https://...", "https://..."],
    "created_at": "2024-01-01 10:00:00",
    "updated_at": "2024-01-10 10:00:00"
  }
}
```

### 2. 更新关于我们信息

**接口地址**: `PUT /about`

**请求体**:
```json
{
  "company_name": "XX科技有限公司",
  "description": "我们是一家专注于...",
  "address": "广东省深圳市南山区科技园",
  "phone": "400-123-4567",
  "email": "service@example.com",
  "wechat": "company_wechat",
  "business_hours": "周一至周五 9:00-18:00",
  "logo": "https://...",
  "images": ["https://...", "https://..."]
}
```

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

## 使用注意事项

1. 轮播图图片建议尺寸: 750x400px
2. 轮播图按sort字段降序排列
3. 公告支持富文本内容
4. 帮助文章按分类和sort排序
5. 关于我们信息全局唯一
6. 图片需要先通过上传接口上传

