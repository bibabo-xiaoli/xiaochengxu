import request from '@/utils/request'

// ========== 商品分类 ==========

// 获取分类列表
export function getCategoryList(params?: any) {
  return request({
    url: '/categories',
    method: 'get',
    params,
  })
}

// 获取分类树
export function getCategoryTree() {
  return request({
    url: '/categories/tree',
    method: 'get',
  })
}

// 创建分类
export function createCategory(data: any) {
  return request({
    url: '/categories',
    method: 'post',
    data,
  })
}

// 更新分类
export function updateCategory(id: number, data: any) {
  return request({
    url: `/categories/${id}`,
    method: 'put',
    data,
  })
}

// 删除分类
export function deleteCategory(id: number) {
  return request({
    url: `/categories/${id}`,
    method: 'delete',
  })
}

// ========== 商品管理 ==========

// 获取商品列表
export function getProductList(params: any) {
  return request({
    url: '/products',
    method: 'get',
    params,
  })
}

// 获取商品详情
export function getProductDetail(id: number) {
  return request({
    url: `/products/${id}`,
    method: 'get',
  })
}

// 创建商品
export function createProduct(data: any) {
  return request({
    url: '/products',
    method: 'post',
    data,
  })
}

// 更新商品
export function updateProduct(id: number, data: any) {
  return request({
    url: `/products/${id}`,
    method: 'put',
    data,
  })
}

// 删除商品
export function deleteProduct(id: number) {
  return request({
    url: `/products/${id}`,
    method: 'delete',
  })
}

// 更新商品状态
export function updateProductStatus(id: number, status: string) {
  return request({
    url: `/products/${id}/status`,
    method: 'put',
    data: { status },
  })
}

// 调整商品库存
export function adjustProductStock(id: number, data: any) {
  return request({
    url: `/products/${id}/stock`,
    method: 'put',
    data,
  })
}

// 设置推荐商品
export function setRecommendProduct(id: number, data: any) {
  return request({
    url: `/products/${id}/recommend`,
    method: 'put',
    data,
  })
}

// 获取推荐商品列表
export function getRecommendProducts(type: string) {
  return request({
    url: '/products/recommend',
    method: 'get',
    params: { type },
  })
}

