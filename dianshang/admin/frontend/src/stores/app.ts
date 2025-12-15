import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 侧边栏是否折叠
  const sidebarCollapse = ref<boolean>(false)

  // 切换侧边栏折叠状态
  const toggleSidebar = () => {
    sidebarCollapse.value = !sidebarCollapse.value
  }

  // 设置侧边栏折叠状态
  const setSidebarCollapse = (collapse: boolean) => {
    sidebarCollapse.value = collapse
  }

  return {
    sidebarCollapse,
    toggleSidebar,
    setSidebarCollapse,
  }
})

