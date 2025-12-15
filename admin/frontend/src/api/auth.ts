import request from '@/utils/request'

// 登录
export function login(data: { username: string; password: string }) {
  return request({
    url: '/auth/login',
    method: 'post',
    data,
  })
}

// 登出
export function logout() {
  return request({
    url: '/auth/logout',
    method: 'post',
  })
}

// 获取当前管理员信息
export function getAdminInfo() {
  return request({
    url: '/auth/info',
    method: 'get',
  })
}

// 修改密码
export function changePassword(data: { oldPassword: string; newPassword: string }) {
  return request({
    url: '/auth/change-password',
    method: 'put',
    data,
  })
}

