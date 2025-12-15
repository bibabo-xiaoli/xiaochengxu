<template>
  <div class="points-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增积分商品</el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="商品图片" width="100">
          <template #default="{ row }">
            <el-image
              v-if="row.image"
              :src="row.image"
              fit="cover"
              style="width: 60px; height: 60px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="points" label="所需积分" />
        <el-table-column prop="stock" label="库存" />
        <el-table-column prop="exchange_count" label="兑换次数" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              :active-value="1"
              :inactive-value="0"
              @change="handleStatusChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { getPointsProductList, deletePointsProduct, updatePointsProduct } from '@/api/marketing'

const loading = ref(false)
const tableData = ref([])

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getPointsProductList({
      page: pagination.page,
      limit: pagination.limit,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载积分商品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  ElMessage.info('新增积分商品功能开发中')
}

const handleEdit = (row: any) => {
  ElMessage.info('编辑积分商品功能开发中')
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该积分商品吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deletePointsProduct(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

const handleStatusChange = async (row: any) => {
  try {
    await updatePointsProduct(row.id, { status: row.status })
    ElMessage.success('状态更新成功')
  } catch (error) {
    row.status = row.status === 1 ? 0 : 1
    ElMessage.error('状态更新失败')
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped lang="scss">
.points-container {
  .toolbar {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

