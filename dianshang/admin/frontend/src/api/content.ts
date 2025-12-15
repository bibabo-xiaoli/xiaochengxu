import request from '@/utils/request'

// ========== 轮播图 ==========

// 获取轮播图列表
export function getBannerList(params?: any) {
  return request({
    url: '/banners',
    method: 'get',
    params,
  })
}

// 创建轮播图
export function createBanner(data: any) {
  return request({
    url: '/banners',
    method: 'post',
    data,
  })
}

// 更新轮播图
export function updateBanner(id: number, data: any) {
  return request({
    url: `/banners/${id}`,
    method: 'put',
    data,
  })
}

// 删除轮播图
export function deleteBanner(id: number) {
  return request({
    url: `/banners/${id}`,
    method: 'delete',
  })
}

// ========== 首页服务条 ==========

// 获取首页服务配置列表
export function getHomeServiceList(params?: any) {
  return request({
    url: '/home-services',
    method: 'get',
    params,
  })
}

// 创建首页服务项
export function createHomeService(data: any) {
  return request({
    url: '/home-services',
    method: 'post',
    data,
  })
}

// 更新首页服务项
export function updateHomeService(id: number, data: any) {
  return request({
    url: `/home-services/${id}`,
    method: 'put',
    data,
  })
}

// 删除首页服务项
export function deleteHomeService(id: number) {
  return request({
    url: `/home-services/${id}`,
    method: 'delete',
  })
}

// ========== 公告 ==========

// 获取公告列表
export function getAnnouncementList(params: any) {
  return request({
    url: '/announcements',
    method: 'get',
    params,
  })
}

// 获取公告详情
export function getAnnouncementDetail(id: number) {
  return request({
    url: `/announcements/${id}`,
    method: 'get',
  })
}

// 创建公告
export function createAnnouncement(data: any) {
  return request({
    url: '/announcements',
    method: 'post',
    data,
  })
}

// 更新公告
export function updateAnnouncement(id: number, data: any) {
  return request({
    url: `/announcements/${id}`,
    method: 'put',
    data,
  })
}

// 删除公告
export function deleteAnnouncement(id: number) {
  return request({
    url: `/announcements/${id}`,
    method: 'delete',
  })
}

// ========== 帮助中心 ==========

// 获取帮助文章列表
export function getHelpList(params: any) {
  return request({
    url: '/help',
    method: 'get',
    params,
  })
}

// 获取帮助文章详情
export function getHelpDetail(id: number) {
  return request({
    url: `/help/${id}`,
    method: 'get',
  })
}

// 创建帮助文章
export function createHelp(data: any) {
  return request({
    url: '/help',
    method: 'post',
    data,
  })
}

// 更新帮助文章
export function updateHelp(id: number, data: any) {
  return request({
    url: `/help/${id}`,
    method: 'put',
    data,
  })
}

// 删除帮助文章
export function deleteHelp(id: number) {
  return request({
    url: `/help/${id}`,
    method: 'delete',
  })
}

// ========== 关于我们 ==========

// 获取关于我们信息
export function getAboutInfo() {
  return request({
    url: '/about',
    method: 'get',
  })
}

// 更新关于我们信息
export function updateAboutInfo(data: any) {
  return request({
    url: '/about',
    method: 'put',
    data,
  })
}

