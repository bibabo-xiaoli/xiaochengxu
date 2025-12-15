<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-end">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">数据概览</h1>
        <p class="text-slate-500 mt-1 text-sm">欢迎回来，这里是今日的商城运营数据。</p>
      </div>
      <div class="flex bg-white rounded-lg p-1 border border-slate-200">
        <button class="px-3 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded">今日</button>
        <button class="px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-700">本周</button>
        <button class="px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-700">本月</button>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-4">
          <div class="bg-indigo-50 p-3 rounded-lg text-indigo-600">
            <i class="fa-solid fa-yen-sign text-xl"></i>
          </div>
          <span class="text-xs font-medium text-emerald-500 bg-emerald-50 px-2 py-1 rounded">+12.5%</span>
        </div>
        <h3 class="text-slate-500 text-sm font-medium">总销售额</h3>
        <p class="text-2xl font-bold text-slate-800 mt-1">¥{{ formatMoney(stats.totalRevenue) }}</p>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-4">
          <div class="bg-blue-50 p-3 rounded-lg text-blue-500">
            <i class="fa-solid fa-bag-shopping text-xl"></i>
          </div>
          <span class="text-xs font-medium text-emerald-500 bg-emerald-50 px-2 py-1 rounded">+5.2%</span>
        </div>
        <h3 class="text-slate-500 text-sm font-medium">订单总量</h3>
        <p class="text-2xl font-bold text-slate-800 mt-1">{{ stats.totalOrders }}</p>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-4">
          <div class="bg-purple-50 p-3 rounded-lg text-purple-500">
            <i class="fa-solid fa-users text-xl"></i>
          </div>
          <span class="text-xs font-medium text-emerald-500 bg-emerald-50 px-2 py-1 rounded">+8.1%</span>
        </div>
        <h3 class="text-slate-500 text-sm font-medium">总用户数</h3>
        <p class="text-2xl font-bold text-slate-800 mt-1">{{ stats.totalUsers }}</p>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <div class="flex justify-between items-start mb-4">
          <div class="bg-orange-50 p-3 rounded-lg text-orange-500">
            <i class="fa-solid fa-eye text-xl"></i>
          </div>
          <span class="text-xs font-medium text-red-500 bg-red-50 px-2 py-1 rounded">-2.4%</span>
        </div>
        <h3 class="text-slate-500 text-sm font-medium">今日访问</h3>
        <p class="text-2xl font-bold text-slate-800 mt-1">45,211</p>
      </div>
    </div>

    <!-- Charts Area -->
    <div class="grid grid-cols-3 gap-6">
      <div class="col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div class="flex justify-between items-center mb-6">
          <h3 class="font-bold text-slate-800">销售趋势</h3>
          <button class="text-slate-400 hover:text-indigo-600"><i class="fa-solid fa-ellipsis"></i></button>
        </div>
        <div class="h-64 bg-slate-50 rounded-lg flex items-center justify-center border-dashed border-2 border-slate-200">
          <p class="text-slate-400 text-sm"><i class="fa-solid fa-chart-area mr-2"></i>Chart.js 图表区域占位</p>
        </div>
      </div>
      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div class="flex justify-between items-center mb-6">
          <h3 class="font-bold text-slate-800">热销品类</h3>
        </div>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <span class="w-2 h-2 rounded-full bg-indigo-600 mr-3"></span>
              <span class="text-sm text-slate-600">数码电子</span>
            </div>
            <span class="text-sm font-medium text-slate-800">45%</span>
          </div>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <span class="w-2 h-2 rounded-full bg-blue-400 mr-3"></span>
              <span class="text-sm text-slate-600">潮流服饰</span>
            </div>
            <span class="text-sm font-medium text-slate-800">32%</span>
          </div>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <span class="w-2 h-2 rounded-full bg-amber-500 mr-3"></span>
              <span class="text-sm text-slate-600">居家生活</span>
            </div>
            <span class="text-sm font-medium text-slate-800">15%</span>
          </div>
          <div class="h-32 mt-6 bg-slate-50 rounded-full flex items-center justify-center border-dashed border border-slate-200">
            <span class="text-xs text-slate-400">饼图占位</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getOverviewStats } from '@/api/statistics'
import { formatMoney } from '@/utils/format'

const stats = ref({
  totalUsers: 0,
  totalOrders: 0,
  totalProducts: 0,
  todayOrders: 0,
  totalRevenue: 0,
  todayRevenue: 0,
})

const loadStats = async () => {
  try {
    const res = await getOverviewStats()
    stats.value = res.data
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.3s ease-in-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
