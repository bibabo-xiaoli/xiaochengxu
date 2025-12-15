import request from '@/utils/request'

// 获取库存记录列表
export function getInventoryList(params: any) {
  return request({
    url: '/inventory',
    method: 'get',
    params,
  })
}

// 商品入库
export function stockIn(data: any) {
  return request({
    url: '/inventory/in',
    method: 'post',
    data,
  })
}

// 商品出库
export function stockOut(data: any) {
  return request({
    url: '/inventory/out',
    method: 'post',
    data,
  })
}

// 库存盘点
export function stockCheck(data: any) {
  return request({
    url: '/inventory/check',
    method: 'post',
    data,
  })
}

// 获取低库存商品
export function getLowStockProducts(params?: any) {
  return request({
    url: '/inventory/alert',
    method: 'get',
    params,
  })
}

