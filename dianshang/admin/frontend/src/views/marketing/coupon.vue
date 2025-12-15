<template>
  <div class="coupon-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增优惠券</el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="优惠券名称" />
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'fixed'">满减券</el-tag>
            <el-tag v-else-if="row.type === 'percent'" type="success">折扣券</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="discount" label="优惠额度">
          <template #default="{ row }">
            {{ row.type === 'fixed' ? `¥${row.discount}` : `${row.discount}折` }}
          </template>
        </el-table-column>
        <el-table-column prop="min_amount" label="最低消费">
          <template #default="{ row }">
            ¥{{ row.min_amount }}
          </template>
        </el-table-column>
        <el-table-column prop="total_count" label="发放数量" />
        <el-table-column prop="used_count" label="已使用" />
        <el-table-column prop="start_time" label="开始时间" width="180" />
        <el-table-column prop="end_time" label="结束时间" width="180" />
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
import { getCouponList, deleteCoupon } from '@/api/marketing'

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
    const res = await getCouponList({
      page: pagination.page,
      limit: pagination.limit,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载优惠券列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  ElMessage.info('新增优惠券功能开发中')
}

const handleEdit = (row: any) => {
  ElMessage.info('编辑优惠券功能开发中')
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该优惠券吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteCoupon(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

onMounted(() => {
  loadData()
})
</script>

<style scoped lang="scss">
.coupon-container {
  .toolbar {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

