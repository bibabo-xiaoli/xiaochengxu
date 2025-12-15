<template>
  <div class="admin-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增管理员</el-button>
      </div>
      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="nickname" label="昵称" />
        <el-table-column prop="role_name" label="角色" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.status" :active-value="1" :inactive-value="0" />
          </template>
        </el-table-column>
        <el-table-column prop="last_login_time" label="最后登录" width="180" />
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
import { getAdminList, deleteAdmin } from '@/api/system'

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
    const res = await getAdminList({
      page: pagination.page,
      limit: pagination.limit,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载管理员列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => ElMessage.info('新增管理员功能开发中')
const handleEdit = (row: any) => ElMessage.info('编辑管理员功能开发中')
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该管理员吗？', '提示', { type: 'warning' })
    .then(async () => {
      await deleteAdmin(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.admin-container {
  .toolbar {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

