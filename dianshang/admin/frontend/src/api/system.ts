import request from '@/utils/request'

// ========== 管理员管理 ==========

// 获取管理员列表
export function getAdminList(params: any) {
  return request({
    url: '/admins',
    method: 'get',
    params,
  })
}

// 创建管理员
export function createAdmin(data: any) {
  return request({
    url: '/admins',
    method: 'post',
    data,
  })
}

// 更新管理员
export function updateAdmin(id: number, data: any) {
  return request({
    url: `/admins/${id}`,
    method: 'put',
    data,
  })
}

// 删除管理员
export function deleteAdmin(id: number) {
  return request({
    url: `/admins/${id}`,
    method: 'delete',
  })
}

// ========== 角色管理 ==========

// 获取角色列表
export function getRoleList(params?: any) {
  return request({
    url: '/roles',
    method: 'get',
    params,
  })
}

// 创建角色
export function createRole(data: any) {
  return request({
    url: '/roles',
    method: 'post',
    data,
  })
}

// 更新角色
export function updateRole(id: number, data: any) {
  return request({
    url: `/roles/${id}`,
    method: 'put',
    data,
  })
}

// 删除角色
export function deleteRole(id: number) {
  return request({
    url: `/roles/${id}`,
    method: 'delete',
  })
}

// ========== 系统配置 ==========

// 获取系统配置
export function getSystemConfig() {
  return request({
    url: '/system/config',
    method: 'get',
  })
}

// 更新系统配置
// 按照后端接口文档，需要使用 configs 对象包裹配置项
export function updateSystemConfig(configs: Record<string, any>) {
  return request({
    url: '/system/config',
    method: 'put',
    data: { configs },
  })
}

// 获取系统信息
export function getSystemInfo() {
  return request({
    url: '/system/info',
    method: 'get',
  })
}

// ========== 日志管理 ==========

// 获取操作日志
export function getLogList(params: any) {
  return request({
    url: '/logs',
    method: 'get',
    params,
  })
}

// 清除旧日志
export function clearOldLogs(days: number) {
  return request({
    url: '/logs/clear',
    method: 'delete',
    data: { days },
  })
}
