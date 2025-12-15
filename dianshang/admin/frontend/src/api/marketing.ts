import request from '@/utils/request'

// ========== 优惠券 ==========

// 获取优惠券列表
export function getCouponList(params: any) {
  return request({
    url: '/coupons',
    method: 'get',
    params,
  })
}

// 获取优惠券详情
export function getCouponDetail(id: number) {
  return request({
    url: `/coupons/${id}`,
    method: 'get',
  })
}

// 创建优惠券
export function createCoupon(data: any) {
  return request({
    url: '/coupons',
    method: 'post',
    data,
  })
}

// 更新优惠券
export function updateCoupon(id: number, data: any) {
  return request({
    url: `/coupons/${id}`,
    method: 'put',
    data,
  })
}

// 删除优惠券
export function deleteCoupon(id: number) {
  return request({
    url: `/coupons/${id}`,
    method: 'delete',
  })
}

// 发放优惠券
export function issueCoupon(id: number, data: any) {
  return request({
    url: `/coupons/${id}/issue`,
    method: 'post',
    data,
  })
}

// ========== 促销活动 ==========

// 获取促销活动列表
export function getPromotionList(params: any) {
  return request({
    url: '/promotions',
    method: 'get',
    params,
  })
}

// 获取促销活动详情
export function getPromotionDetail(id: number) {
  return request({
    url: `/promotions/${id}`,
    method: 'get',
  })
}

// 创建促销活动
export function createPromotion(data: any) {
  return request({
    url: '/promotions',
    method: 'post',
    data,
  })
}

// 更新促销活动
export function updatePromotion(id: number, data: any) {
  return request({
    url: `/promotions/${id}`,
    method: 'put',
    data,
  })
}

// 删除促销活动
export function deletePromotion(id: number) {
  return request({
    url: `/promotions/${id}`,
    method: 'delete',
  })
}

// ========== 积分商城 ==========

// 获取积分商品列表
export function getPointsProductList(params: any) {
  return request({
    url: '/points/products',
    method: 'get',
    params,
  })
}

// 获取积分商品详情
export function getPointsProductDetail(id: number) {
  return request({
    url: `/points/products/${id}`,
    method: 'get',
  })
}

// 创建积分商品
export function createPointsProduct(data: any) {
  return request({
    url: '/points/products',
    method: 'post',
    data,
  })
}

// 更新积分商品
export function updatePointsProduct(id: number, data: any) {
  return request({
    url: `/points/products/${id}`,
    method: 'put',
    data,
  })
}

// 删除积分商品
export function deletePointsProduct(id: number) {
  return request({
    url: `/points/products/${id}`,
    method: 'delete',
  })
}

// 获取积分兑换记录
export function getPointsExchangeList(params: any) {
  return request({
    url: '/points/exchanges',
    method: 'get',
    params,
  })
}

