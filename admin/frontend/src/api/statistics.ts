import request from '@/utils/request'

// 获取概览统计
export function getOverviewStats() {
  return request({
    url: '/statistics/overview',
    method: 'get',
  })
}

// 获取销售数据统计
export function getSalesStats(params?: any) {
  return request({
    url: '/statistics/sales',
    method: 'get',
    params,
  })
}

// 获取商品销售排行
export function getProductRanking(params?: any) {
  return request({
    url: '/statistics/products/ranking',
    method: 'get',
    params,
  })
}

// 获取用户数据统计
export function getUserStats(params?: any) {
  return request({
    url: '/statistics/users',
    method: 'get',
    params,
  })
}

