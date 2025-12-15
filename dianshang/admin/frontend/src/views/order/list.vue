<template>
  <div class="space-y-6 animate-fade-in">
    <!-- 头部 -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">订单管理</h1>
        <p class="mt-1 text-sm text-slate-500">查看并处理用户订单，支持发货、取消和修改未付款订单价格。</p>
      </div>
    </div>

    <!-- 筛选 Tab -->
    <div class="border-b border-slate-200">
      <nav class="-mb-px flex space-x-8" aria-label="Tabs">
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === '' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('')"
        >
          全部订单
        </button>
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === 'pending' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('pending')"
        >
          待付款
        </button>
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === 'paid' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('paid')"
        >
          已付款
        </button>
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === 'shipped' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('shipped')"
        >
          已发货
        </button>
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === 'completed' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('completed')"
        >
          已完成
        </button>
        <button
          type="button"
          class="whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium"
          :class="searchForm.status === 'cancelled' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'"
          @click="handleTabChange('cancelled')"
        >
          已取消
        </button>
      </nav>
    </div>

    <!-- 搜索区域 -->
    <div class="bg-white rounded-xl border border-slate-200 px-6 py-4 flex items-center space-x-4 shadow-sm">
      <div class="flex-1 flex items-center space-x-2">
        <span class="text-sm text-slate-500">订单号</span>
        <input
          v-model="searchForm.order_no"
          type="text"
          placeholder="请输入订单号"
          class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>
      <button
        type="button"
        class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        @click="handleSearch"
      >
        搜索
      </button>
    </div>

    <!-- 订单列表 -->
    <div class="space-y-4">
      <div v-if="loading" class="py-10 text-center text-slate-400 text-sm">
        正在加载订单...
      </div>
      <div v-else-if="!tableData.length" class="py-10 text-center text-slate-400 text-sm">
        暂无订单
      </div>

      <div
        v-else
        v-for="order in tableData"
        :key="order.id"
        class="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-150"
      >
        <div class="px-6 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50 rounded-t-xl">
          <div class="flex items-center space-x-4">
            <span>订单号：{{ order.order_no }}</span>
            <span>下单时间：{{ order.created_at }}</span>
          </div>
          <div class="flex items-center space-x-4">
            <span>用户：{{ order.user_nickname || order.user_id }}</span>
            <span>状态：{{ formatStatus(order.status) }}</span>
          </div>
        </div>

        <div class="px-6 py-4 flex items-center justify-between">
          <div class="flex-1 flex items-center space-x-4">
            <div class="flex items-center space-x-3">
              <div class="h-14 w-14 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                商品
              </div>
              <div>
                <p class="text-sm font-medium text-slate-800 truncate max-w-xs">
                  {{ order.product_name || '多个商品' }}
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  共 {{ order.total_quantity || order.items_count || 1 }} 件商品
                </p>
              </div>
            </div>
          </div>

          <div class="text-center px-8 border-l border-r border-slate-100">
            <p class="text-sm font-bold text-slate-800">¥{{ order.total_amount }}</p>
            <p class="text-xs text-slate-400 mt-1">
              {{ order.status === 'pending' ? '未支付' : '在线支付' }}
            </p>
          </div>

          <div class="pl-8 flex flex-col space-y-2 w-32">
            <button
              v-if="order.status === 'paid'"
              type="button"
              @click="handleShip(order)"
              class="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-100 w-full"
            >
              立即发货
            </button>
            <button
              v-if="order.status === 'pending'"
              type="button"
              @click="handleAdjustPrice(order)"
              class="text-indigo-600 text-xs hover:text-indigo-800 w-full"
            >
              修改价格
            </button>
            <button
              v-if="order.status === 'pending'"
              type="button"
              @click="handleCancel(order)"
              class="text-red-500 text-xs hover:text-red-700 w-full"
            >
              取消订单
            </button>
            <button
              type="button"
              @click="handleView(order)"
              class="text-slate-400 text-xs hover:text-slate-600 w-full"
            >
              查看详情
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="flex justify-end mt-4">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :total="pagination.total"
        layout="total, prev, pager, next, jumper"
        @current-change="loadData"
        @size-change="loadData"
      />
    </div>

    <!-- 发货弹窗 -->
    <el-dialog v-model="shipDialogVisible" title="订单发货" width="480px">
      <el-form :model="shipForm" label-width="90px">
        <el-form-item label="物流公司">
          <el-input v-model="shipForm.shipping_company" placeholder="请输入物流公司" />
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="shipForm.shipping_no" placeholder="请输入物流单号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="shipDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleShipSubmit">确 定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 修改价格弹窗（仅未付款订单） -->
    <el-dialog v-model="priceDialogVisible" title="修改订单价格" width="480px">
      <div class="mb-4 text-xs text-slate-500">
        仅支持修改未付款订单的应付金额，修改后用户再次支付将以新价格为准。
      </div>
      <el-form :model="priceForm" label-width="90px">
        <el-form-item label="订单编号">
          <span class="text-sm text-slate-700">{{ currentOrder?.order_no }}</span>
        </el-form-item>
        <el-form-item label="当前金额">
          <span class="text-sm text-slate-700">¥{{ currentOrder?.total_amount }}</span>
        </el-form-item>
        <el-form-item label="新金额">
          <el-input
            v-model="priceForm.newTotalAmount"
            placeholder="请输入新的订单金额"
            type="number"
            min="0.01"
          />
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input
            v-model="priceForm.reason"
            type="textarea"
            :rows="3"
            placeholder="可选填写，如: 客服改价、活动补差价等"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="priceDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleAdjustPriceSubmit">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { getOrderList, shipOrder, cancelOrder, adjustOrderAmount } from '@/api/order'

const router = useRouter()

const loading = ref(false)
const tableData = ref<any[]>([])
const shipDialogVisible = ref(false)
const priceDialogVisible = ref(false)
const currentOrderId = ref(0)
const currentOrder = ref<any | null>(null)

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

const priceForm = reactive({
  newTotalAmount: '',
  reason: '',
})

const formatStatus = (status: string) => {
  switch (status) {
    case 'pending':
      return '待付款'
    case 'paid':
      return '已付款'
    case 'shipped':
      return '已发货'
    case 'completed':
      return '已完成'
    case 'cancelled':
      return '已取消'
    default:
      return status || '--'
  }
}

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

const handleAdjustPrice = (row: any) => {
  if (row.status !== 'pending') return

  currentOrderId.value = row.id
  currentOrder.value = row
  priceForm.newTotalAmount = String(row.total_amount || '')
  priceForm.reason = ''
  priceDialogVisible.value = true
}

const handleAdjustPriceSubmit = async () => {
  const amount = Number(priceForm.newTotalAmount)

  if (!amount || amount <= 0) {
    ElMessage.warning('请输入合法的订单金额')
    return
  }

  try {
    await adjustOrderAmount(currentOrderId.value, {
      newTotalAmount: amount,
      reason: priceForm.reason || '',
    })
    ElMessage.success('修改价格成功')
    priceDialogVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error('修改价格失败')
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
  animation: fade-in 0.3s ease-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
