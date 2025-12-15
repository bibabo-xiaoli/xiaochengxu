import request from '@/utils/request'

// 获取用户列表
export function getUserList(params: any) {
  return request({
    url: '/users',
    method: 'get',
    params,
  })
}

// 获取用户详情
export function getUserDetail(id: number) {
  return request({
    url: `/users/${id}`,
    method: 'get',
  })
}

// 创建用户
export function createUser(data: any) {
  return request({
    url: '/users',
    method: 'post',
    data,
  })
}

// 更新用户
export function updateUser(id: number, data: any) {
  return request({
    url: `/users/${id}`,
    method: 'put',
    data,
  })
}

// 删除用户
export function deleteUser(id: number) {
  return request({
    url: `/users/${id}`,
    method: 'delete',
  })
}

// 更新用户状态
export function updateUserStatus(id: number, status: number) {
  return request({
    url: `/users/${id}/status`,
    method: 'put',
    data: { status },
  })
}

// 调整用户积分
export function adjustUserPoints(id: number, data: any) {
  return request({
    url: `/users/${id}/points`,
    method: 'put',
    data,
  })
}

// 获取用户订单历史
export function getUserOrders(id: number, params: any) {
  return request({
    url: `/users/${id}/orders`,
    method: 'get',
    params,
  })
}

