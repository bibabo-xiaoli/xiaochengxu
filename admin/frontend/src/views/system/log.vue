<template>
  <div class="log-container">
    <el-card>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="操作人">
          <el-input v-model="searchForm.admin_name" placeholder="请输入" clearable />
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select v-model="searchForm.action" placeholder="请选择" clearable>
            <el-option label="创建" value="create" />
            <el-option label="更新" value="update" />
            <el-option label="删除" value="delete" />
            <el-option label="登录" value="login" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="admin_name" label="操作人" />
        <el-table-column prop="action" label="操作类型">
          <template #default="{ row }">
            <el-tag v-if="row.action === 'create'" type="success">创建</el-tag>
            <el-tag v-else-if="row.action === 'update'" type="warning">更新</el-tag>
            <el-tag v-else-if="row.action === 'delete'" type="danger">删除</el-tag>
            <el-tag v-else type="info">{{ row.action }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="module" label="模块" />
        <el-table-column prop="description" label="描述" />
        <el-table-column prop="ip" label="IP地址" />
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
import { getLogList } from '@/api/system'

const loading = ref(false)
const tableData = ref([])

const searchForm = reactive({
  admin_name: '',
  action: '',
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const loadData = async () => {
  loading.value = true
  try {
    const res = await getLogList({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载操作日志失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  searchForm.admin_name = ''
  searchForm.action = ''
  pagination.page = 1
  loadData()
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.log-container {
  .search-form {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

