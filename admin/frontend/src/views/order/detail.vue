<template>
  <div class="order-detail-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单详情</span>
          <div class="card-actions">
            <el-button
              v-if="order && order.status === 'pending'"
              type="warning"
              text
              @click="openAdjustDialog"
            >修改价格</el-button>
            <el-button type="primary" text @click="goBack">返回列表</el-button>
          </div>
        </div>
      </template>

      <el-skeleton v-if="loading" :rows="6" animated />

      <div v-else-if="order">
        <!-- 基本信息 -->
        <el-descriptions title="基本信息" :column="2" border>
          <el-descriptions-item label="订单号">{{ order.order_no }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag v-if="order.status === 'pending'" type="warning">待付款</el-tag>
            <el-tag v-else-if="order.status === 'paid'" type="primary">待发货</el-tag>
            <el-tag v-else-if="order.status === 'shipped'" type="info">已发货</el-tag>
            <el-tag v-else-if="order.status === 'completed'" type="success">已完成</el-tag>
            <el-tag v-else-if="order.status === 'cancelled'" type="danger">已取消</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="订单金额">¥{{ order.total_amount }}</el-descriptions-item>
          <el-descriptions-item label="实付金额">¥{{ order.pay_amount }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ order.created_at }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ order.updated_at || '-' }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <!-- 用户信息 -->
        <el-descriptions title="用户信息" :column="2" border>
          <el-descriptions-item label="用户ID">{{ order.user_id }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{ order.nickname || '-' }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ order.phone || '-' }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <!-- 收货信息 -->
        <el-descriptions title="收货信息" :column="1" border>
          <el-descriptions-item label="收货人">{{ order.receiver_name }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ order.receiver_phone }}</el-descriptions-item>
          <el-descriptions-item label="收货地址">{{ order.receiver_address }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <!-- 商品信息：当前表中没有明细，这里先给出提示，将来接入 order_items 再补全 -->
        <el-card shadow="never" class="items-card">
          <template #header>
            <span>商品明细</span>
          </template>
          <div class="empty-items">当前版本的订单表未包含商品明细，将来接入 order_items 表后可在此展示。</div>
        </el-card>
      </div>

      <div v-else class="empty">未找到订单信息</div>
    </el-card>

    <!-- 修改订单金额弹窗 -->
    <el-dialog v-model="adjustDialogVisible" title="修改订单金额" width="420px">
      <el-form :model="adjustForm" label-width="90px">
        <el-form-item label="原订单金额">
          <span>¥{{ order?.total_amount }}</span>
        </el-form-item>
        <el-form-item label="新订单金额">
          <el-input
            v-model="adjustForm.newTotalAmount"
            type="number"
            placeholder="请输入新的订单金额"
          />
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input
            v-model="adjustForm.reason"
            type="textarea"
            :rows="3"
            placeholder="请输入调整原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="adjustDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleAdjustSubmit">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getOrderDetail, adjustOrderAmount } from '@/api/order'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const order = ref<any | null>(null)

const adjustDialogVisible = ref(false)
const adjustForm = ref({
  newTotalAmount: '',
  reason: '',
})

const loadDetail = async () => {
  const id = Number(route.params.id)
  if (!id) {
    ElMessage.error('缺少订单ID')
    return
  }

  loading.value = true
  try {
    const res = await getOrderDetail(id)
    // 后端 Response.success 返回 { code, message, data }，axios 封装已返回 res = data
    order.value = res.data
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.push('/order/list')
}

const openAdjustDialog = () => {
  if (!order.value) return
  adjustForm.value.newTotalAmount = String(order.value.total_amount ?? '')
  adjustForm.value.reason = ''
  adjustDialogVisible.value = true
}

const handleAdjustSubmit = async () => {
  if (!order.value) return

  if (order.value.status !== 'pending') {
    ElMessage.warning('仅待付款订单可修改金额')
    return
  }

  const amountNum = Number(adjustForm.value.newTotalAmount)
  if (!amountNum || amountNum <= 0) {
    ElMessage.warning('请输入大于 0 的金额')
    return
  }

  if (!adjustForm.value.reason || !adjustForm.value.reason.trim()) {
    ElMessage.warning('请输入调整原因')
    return
  }

  try {
    await adjustOrderAmount(order.value.id, {
      newTotalAmount: amountNum,
      reason: adjustForm.value.reason.trim(),
    })
    ElMessage.success('订单金额修改成功')
    adjustDialogVisible.value = false
    await loadDetail()
  } catch (error) {
    console.error('修改订单金额失败:', error)
  }
}

onMounted(() => {
  loadDetail()
})
</script>

<style scoped lang="scss">
.order-detail-container {
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .items-card {
    margin-top: 10px;
  }

  .empty-items {
    padding: 16px;
    color: #909399;
    font-size: 13px;
  }

  .empty {
    padding: 40px 0;
    text-align: center;
    color: #909399;
  }
}
</style>

