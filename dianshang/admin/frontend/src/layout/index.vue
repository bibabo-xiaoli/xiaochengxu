<template>
  <div class="bg-slate-50 text-slate-800 h-screen flex overflow-hidden font-sans">
    <!-- Sidebar -->
    <aside class="w-64 bg-white border-r border-slate-200 flex flex-col z-20 shadow-sm transition-all duration-300" id="sidebar">
      <div class="h-16 flex items-center px-6 border-b border-slate-100 cursor-pointer" @click="router.push('/')">
        <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl mr-3 shadow-md shadow-indigo-200">M</div>
        <span class="text-lg font-bold text-slate-800 tracking-tight">Mall Admin</span>
      </div>

      <div class="flex-1 overflow-y-auto py-4">
        <div class="px-4 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">主要</div>
        <nav class="space-y-1">
          <router-link to="/product/list" custom v-slot="{ navigate, isActive }">
            <a href="#" @click="navigate" :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']">
              <i class="fa-solid fa-box-open w-5 mr-3 text-center"></i>
              商品管理
            </a>
          </router-link>
          <router-link to="/product/category" custom v-slot="{ navigate, isActive }">
            <a href="#" @click="navigate" :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']">
              <i class="fa-solid fa-tags w-5 mr-3 text-center"></i>
              商品分类
            </a>
          </router-link>
          <router-link to="/order/list" custom v-slot="{ navigate, isActive }">
            <a href="#" @click="navigate" :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']">
              <i class="fa-solid fa-clipboard-list w-5 mr-3 text-center"></i>
              订单管理
              <!-- <span class="ml-auto bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">3</span> -->
            </a>
          </router-link>
          <router-link to="/user/list" custom v-slot="{ navigate, isActive }">
            <a href="#" @click="navigate" :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']">
              <i class="fa-solid fa-users w-5 mr-3 text-center"></i>
              用户管理
            </a>
          </router-link>
        </nav>

        <div class="px-4 mt-8 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">营销 & 内容</div>
        <nav class="space-y-1">
          <!-- 活动管理（参考 ui3/admin_mall.html） -->
          <router-link to="/marketing/promotion" custom v-slot="{ navigate, isActive }">
            <a
              href="#"
              @click="navigate"
              :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']"
            >
              <i class="fa-regular fa-calendar-days w-5 mr-3 text-center"></i>
              活动管理
            </a>
          </router-link>

          <router-link to="/content/banner" custom v-slot="{ navigate, isActive }">
            <a
              href="#"
              @click="navigate"
              :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']"
            >
              <i class="fa-regular fa-image w-5 mr-3 text-center"></i>
              轮播图管理
            </a>
          </router-link>
        </nav>

        <div class="px-4 mt-8 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">系统</div>
        <nav class="space-y-1">
          <router-link to="/system/config" custom v-slot="{ navigate, isActive }">
            <a href="#" @click="navigate" :class="['sidebar-item', 'flex', 'items-center', 'px-6', 'py-3', 'text-slate-600', 'font-medium', 'transition-colors', isActive ? 'sidebar-item-active' : '']">
              <i class="fa-solid fa-gear w-5 mr-3 text-center"></i>
              客服电话
            </a>
          </router-link>
        </nav>
      </div>

      <div class="p-4 border-t border-slate-100">
        <div class="flex items-center p-2 rounded-lg bg-slate-50 border border-slate-100 cursor-pointer hover:bg-slate-100 transition-colors">
          <img :src="userStore.userInfo?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin'" class="w-8 h-8 rounded-full bg-white p-0.5 shadow-sm">
          <div class="ml-3">
            <p class="text-sm font-semibold text-slate-700">{{ userStore.userInfo?.nickname || 'Admin' }}</p>
            <p class="text-xs text-slate-500">超级管理员</p>
          </div>
          <button class="ml-auto text-slate-400 hover:text-slate-600" @click.stop="handleLogout">
            <i class="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <!-- Header -->
      <header class="h-16 glass-effect border-b border-slate-200 flex justify-between items-center px-8 z-10">
        <div class="flex items-center text-slate-500 text-sm">
          <span class="cursor-pointer hover:text-indigo-600" @click="router.push('/')">首页</span>
          <span class="mx-2 text-slate-300">/</span>
          <span class="font-medium text-slate-800">{{ route.meta.title }}</span>
        </div>
        
        <div class="flex items-center space-x-4">
          <div class="relative">
            <i class="fa-regular fa-bell text-slate-500 text-lg cursor-pointer hover:text-indigo-600 transition-colors"></i>
            <span class="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </div>
          <div class="h-8 w-px bg-slate-200 mx-2"></div>
          <button class="text-sm font-medium text-indigo-600 hover:text-indigo-700">查看前台商城</button>
        </div>
      </header>

      <!-- View Area -->
      <div class="flex-1 overflow-y-auto p-8" id="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await userStore.logout()
      router.push('/login')
      ElMessage.success('退出登录成功')
    })
    .catch(() => {})
}
</script>

<style scoped>
.glass-effect {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
}
.sidebar-item-active {
  background: linear-gradient(90deg, rgba(79, 70, 229, 0.1) 0%, rgba(255,255,255,0) 100%);
  border-left: 3px solid #4f46e5;
  color: #4f46e5;
}
.sidebar-item:hover:not(.sidebar-item-active) {
  background-color: #f1f5f9;
  color: #1e293b;
}

.fade-transform-leave-active,
.fade-transform-enter-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
