import request from '@/utils/request'

// 获取订单列表
export function getOrderList(params: any) {
  return request({
    url: '/orders',
    method: 'get',
    params,
  })
}

// 获取订单详情
export function getOrderDetail(id: number) {
  return request({
    url: `/orders/${id}`,
    method: 'get',
  })
}

// 更新订单状态
export function updateOrderStatus(id: number, status: string) {
  return request({
    url: `/orders/${id}/status`,
    method: 'put',
    data: { status },
  })
}

// 发货
export function shipOrder(id: number, data: any) {
  return request({
    url: `/orders/${id}/ship`,
    method: 'put',
    data,
  })
}

// 取消订单
export function cancelOrder(id: number, reason: string) {
  return request({
    url: `/orders/${id}/cancel`,
    method: 'put',
    data: { reason },
  })
}

// 处理退款
export function handleRefund(id: number, data: any) {
  return request({
    url: `/orders/${id}/refund`,
    method: 'put',
    data,
  })
}

// 获取订单统计
export function getOrderStats(params?: any) {
  return request({
    url: '/orders/stats',
    method: 'get',
    params,
  })
}

// 修改订单金额（仅待付款订单）
export function adjustOrderAmount(id: number, data: { newTotalAmount: number; reason: string }) {
  return request({
    url: `/orders/${id}/amount`,
    method: 'put',
    data,
  })
}

