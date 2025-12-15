<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">用户管理</h1>
        <p class="text-slate-500 mt-1 text-sm">查看注册用户及消费情况。</p>
      </div>
      <!-- <button @click="handleAdd" class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-md shadow-indigo-200 transition-all">
        <i class="fa-solid fa-plus mr-2"></i>新增用户
      </button> -->
    </div>

    <!-- Filter -->
    <!-- <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center">
       ... if needed, or stick to simple ui2 which didn't explicitly show complex filter for users, but existing functionality had it. I'll keep it simple or skip to match strict UI2 "User Management" which was just a list in the example snippet I wrote. But "retain functionality" implies I should keep search. I'll add a simple search bar.
    </div> -->
    <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center">
        <input v-model="searchForm.keyword" @keydown.enter="handleSearch" type="text" placeholder="搜索用户名/手机号..." class="flex-1 max-w-xs px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
        <select v-model="searchForm.level" @change="handleSearch" class="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-indigo-600">
            <option value="">全部等级</option>
            <option value="normal">普通会员</option>
            <option value="vip">VIP会员</option>
            <option value="svip">SVIP会员</option>
        </select>
        <button @click="handleSearch" class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-sm font-medium transition-colors">搜索</button>
    </div>

    <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
          <tr>
            <th class="px-6 py-4">用户</th>
            <th class="px-6 py-4">手机号</th>
            <th class="px-6 py-4">注册时间</th>
            <th class="px-6 py-4">积分</th>
            <th class="px-6 py-4">等级</th>
            <th class="px-6 py-4 text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="user in tableData" :key="user.id" class="hover:bg-slate-50/50 transition-colors">
            <td class="px-6 py-4">
              <div class="flex items-center">
                <img :src="user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.nickname || user.id}`" class="w-8 h-8 rounded-full bg-slate-100 mr-3">
                <span class="font-medium text-slate-700">{{ user.nickname || '未命名' }}</span>
              </div>
            </td>
            <td class="px-6 py-4 text-slate-600">{{ user.phone || '-' }}</td>
            <td class="px-6 py-4 text-slate-500">{{ user.created_at }}</td>
            <td class="px-6 py-4 font-medium text-slate-700">{{ user.points }}</td>
            <td class="px-6 py-4 text-slate-600">
                <span v-if="user.level === 'normal'" class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs">普通</span>
                <span v-else-if="user.level === 'vip'" class="bg-amber-100 text-amber-600 px-2 py-0.5 rounded text-xs">VIP</span>
                <span v-else-if="user.level === 'svip'" class="bg-red-100 text-red-600 px-2 py-0.5 rounded text-xs">SVIP</span>
            </td>
            <td class="px-6 py-4 text-right">
              <button @click="handleView(user)" class="text-indigo-600 hover:text-indigo-700 text-sm">详情</button>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
             <td colspan="6" class="px-6 py-8 text-center text-slate-500">暂无用户</td>
          </tr>
        </tbody>
      </table>
      <div class="px-6 py-4 border-t border-slate-100 flex justify-end">
         <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, prev, pager, next, sizes"
          @size-change="loadData"
          @current-change="loadData"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUserList } from '@/api/user'

const loading = ref(false)
const tableData = ref<any[]>([])

const searchForm = reactive({
  keyword: '',
  level: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getUserList({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleView = (row: any) => {
  ElMessage.info(`查看用户: ${row.nickname || row.id}`)
}

onMounted(() => {
  loadData()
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
