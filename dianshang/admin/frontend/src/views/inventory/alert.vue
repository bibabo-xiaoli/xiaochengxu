<template>
  <div class="inventory-alert-container">
    <el-card>
      <template #header>
        <span>库存预警</span>
      </template>

      <el-alert
        title="以下商品库存不足，请及时补货"
        type="warning"
        :closable="false"
        style="margin-bottom: 20px"
      />

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="商品图片" width="100">
          <template #default="{ row }">
            <el-image
              v-if="row.images && row.images.length > 0"
              :src="row.images[0]"
              fit="cover"
              style="width: 60px; height: 60px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="stock" label="当前库存">
          <template #default="{ row }">
            <el-tag type="danger">{{ row.stock }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="alert_stock" label="预警库存" />
        <el-table-column prop="sales" label="销量" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleStockIn(row)">补货</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getLowStockProducts } from '@/api/inventory'

const loading = ref(false)
const tableData = ref([])

const loadData = async () => {
  loading.value = true
  try {
    const res = await getLowStockProducts()
    tableData.value = res.data
  } catch (error) {
    console.error('加载库存预警失败:', error)
  } finally {
    loading.value = false
  }
}

const handleStockIn = (row: any) => {
  ElMessage.info('补货功能开发中')
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.inventory-alert-container {
  //
}
</style>

