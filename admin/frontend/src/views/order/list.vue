<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">订单管理</h1>
        <p class="text-slate-500 mt-1 text-sm">查看和处理所有用户订单。</p>
      </div>
      <div class="flex space-x-2">
        <button class="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">导出订单</button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="border-b border-slate-200">
      <nav class="-mb-px flex space-x-8">
        <a href="#" @click.prevent="handleTabChange('')" :class="['whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors', searchForm.status === '' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300']">
          全部订单
        </a>
        <a href="#" @click.prevent="handleTabChange('pending')" :class="['whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors', searchForm.status === 'pending' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300']">
          待付款
        </a>
        <a href="#" @click.prevent="handleTabChange('paid')" :class="['whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors', searchForm.status === 'paid' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300']">
          待发货
        </a>
        <a href="#" @click.prevent="handleTabChange('shipped')" :class="['whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors', searchForm.status === 'shipped' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300']">
          已发货
        </a>
         <a href="#" @click.prevent="handleTabChange('cancelled')" :class="['whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors', searchForm.status === 'cancelled' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300']">
          退款/售后
        </a>
      </nav>
    </div>

    <!-- Filter -->
    <div class="flex space-x-4">
      <input v-model="searchForm.order_no" @keydown.enter="handleSearch" type="text" placeholder="输入订单号..." class="flex-1 max-w-xs px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
      <!-- <input type="date" class="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-500"> -->
      <button @click="handleSearch" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-200">搜索</button>
    </div>

    <!-- Order List -->
    <div class="space-y-4">
      <div v-if="loading" class="text-center py-10 text-slate-400">加载中...</div>
      <div v-else-if="!tableData.length" class="text-center py-10 text-slate-400">暂无订单</div>
      
      <div v-for="order in tableData" :key="order.id" class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md">
        <div class="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center text-sm text-slate-500">
          <div>
            <span class="font-medium text-slate-700 mr-4">{{ order.created_at }}</span>
            <span>订单号: {{ order.order_no }}</span>
          </div>
          <div class="flex items-center">
            <span class="mr-4">用户ID: {{ order.user_id }}</span>
            <span v-if="order.status === 'pending'" class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-medium">待付款</span>
            <span v-else-if="order.status === 'paid'" class="bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded text-xs font-medium">待发货</span>
            <span v-else-if="order.status === 'shipped'" class="bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded text-xs font-medium">已发货</span>
            <span v-else-if="order.status === 'completed'" class="bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded text-xs font-medium">已完成</span>
            <span v-else-if="order.status === 'cancelled'" class="bg-red-100 text-red-600 px-2 py-0.5 rounded text-xs font-medium">已取消</span>
          </div>
        </div>
        <div class="p-6 flex items-center justify-between">
          <div class="flex items-center space-x-4 flex-1">
             <!-- Assuming order has items, showing first one or generic icon -->
             <div class="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                <i class="fa-solid fa-box text-2xl"></i>
             </div>
            <div>
              <p class="font-medium text-slate-800 text-sm">订单金额</p>
              <p class="text-xs text-slate-500 mt-1">共 {{ order.total_amount }} 元</p>
            </div>
          </div>
          <div class="text-center px-8 border-l border-r border-slate-100">
            <p class="text-sm font-bold text-slate-800">¥{{ order.total_amount }}</p>
            <p class="text-xs text-slate-400 mt-1">{{ order.status === 'pending' ? '未支付' : '在线支付' }}</p>
          </div>
          <div class="pl-8 flex flex-col space-y-2 w-32">
            <button v-if="order.status === 'paid'" @click="handleShip(order)" class="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-100 w-full">立即发货</button>
            <button v-if="order.status === 'pending'" @click="handleCancel(order)" class="text-red-500 text-xs hover:text-red-700 w-full">取消订单</button>
            <button @click="handleView(order)" class="text-slate-400 text-xs hover:text-slate-600 w-full">查看详情</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="flex justify-end pt-4">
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

    <!-- Ship Modal -->
    <div v-if="shipDialogVisible" class="fixed inset-0 z-50 modal-overlay flex items-center justify-center animate-fade-in">
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 class="font-bold text-lg text-slate-800">订单发货</h3>
                <button @click="shipDialogVisible = false" class="text-slate-400 hover:text-slate-600"><i class="fa-solid fa-times"></i></button>
            </div>
            <div class="p-6 space-y-4">
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">物流公司</label>
                    <input v-model="shipForm.shipping_company" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="请输入物流公司">
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">物流单号</label>
                    <input v-model="shipForm.shipping_no" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="请输入物流单号">
                </div>
            </div>
            <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
                <button @click="shipDialogVisible = false" class="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-white transition-colors">取消</button>
                <button @click="handleShipSubmit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-200">确定发货</button>
            </div>
        </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { getOrderList, shipOrder, cancelOrder } from '@/api/order'

const router = useRouter()

const loading = ref(false)
const tableData = ref<any[]>([])
const shipDialogVisible = ref(false)
const currentOrderId = ref(0)

const searchForm = reactive({
  order_no: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const shipForm = reactive({
  shipping_company: '',
  shipping_no: '',
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getOrderList({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleTabChange = (status: string) => {
    searchForm.status = status
    pagination.page = 1
    loadData()
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleView = (row: any) => {
  router.push(`/order/detail/${row.id}`)
}

const handleShip = (row: any) => {
  currentOrderId.value = row.id
  shipForm.shipping_company = ''
  shipForm.shipping_no = ''
  shipDialogVisible.value = true
}

const handleShipSubmit = async () => {
  if (!shipForm.shipping_company || !shipForm.shipping_no) {
    ElMessage.warning('请填写完整的物流信息')
    return
  }

  try {
    await shipOrder(currentOrderId.value, shipForm)
    ElMessage.success('发货成功')
    shipDialogVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error('发货失败')
  }
}

const handleCancel = (row: any) => {
  ElMessageBox.confirm('确定要取消该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await cancelOrder(row.id)
      ElMessage.success('取消成功')
      loadData()
    })
    .catch(() => {})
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
.modal-overlay {
    background-color: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
}
</style>
