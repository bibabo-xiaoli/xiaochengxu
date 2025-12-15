<template>
  <div class="inventory-list-container">
    <el-card>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="类型">
          <el-select v-model="searchForm.type" placeholder="请选择" clearable>
            <el-option label="入库" value="in" />
            <el-option label="出库" value="out" />
            <el-option label="盘点" value="check" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="toolbar">
        <el-button type="primary" @click="handleStockIn">入库</el-button>
        <el-button type="warning" @click="handleStockOut">出库</el-button>
        <el-button type="success" @click="handleStockCheck">盘点</el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="product_name" label="商品名称" />
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'in'" type="success">入库</el-tag>
            <el-tag v-else-if="row.type === 'out'" type="warning">出库</el-tag>
            <el-tag v-else type="info">盘点</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" />
        <el-table-column prop="operator" label="操作人" />
        <el-table-column prop="remark" label="备注" />
        <el-table-column prop="created_at" label="操作时间" width="180" />
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getInventoryList } from '@/api/inventory'

const loading = ref(false)
const tableData = ref([])

const searchForm = reactive({
  type: '',
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getInventoryList({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载库存记录失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  searchForm.type = ''
  pagination.page = 1
  loadData()
}

const handleStockIn = () => ElMessage.info('入库功能开发中')
const handleStockOut = () => ElMessage.info('出库功能开发中')
const handleStockCheck = () => ElMessage.info('盘点功能开发中')

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.inventory-list-container {
  .search-form {
    margin-bottom: 20px;
  }

  .toolbar {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

