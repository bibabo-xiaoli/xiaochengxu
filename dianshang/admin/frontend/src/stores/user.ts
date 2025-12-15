import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getToken, setToken, removeToken, getUserInfo, setUserInfo, clearAuth } from '@/utils/auth'
import { login as loginApi, logout as logoutApi, getAdminInfo } from '@/api/auth'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(getToken() || '')
  const userInfo = ref<any>(getUserInfo() || null)

  // 登录
  const login = async (username: string, password: string) => {
    try {
      const res = await loginApi({ username, password })
      token.value = res.data.token
      userInfo.value = res.data.admin
      setToken(res.data.token)
      setUserInfo(res.data.admin)
      return res
    } catch (error) {
      return Promise.reject(error)
    }
  }

  // 获取用户信息
  const getInfo = async () => {
    try {
      const res = await getAdminInfo()
      userInfo.value = res.data
      setUserInfo(res.data)
      return res
    } catch (error) {
      return Promise.reject(error)
    }
  }

  // 登出
  const logout = async () => {
    try {
      await logoutApi()
    } catch (error) {
      console.error('登出失败:', error)
    } finally {
      token.value = ''
      userInfo.value = null
      clearAuth()
    }
  }

  // 重置
  const reset = () => {
    token.value = ''
    userInfo.value = null
    clearAuth()
  }

  return {
    token,
    userInfo,
    login,
    getInfo,
    logout,
    reset,
  }
})

