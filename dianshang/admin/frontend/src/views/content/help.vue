<template>
  <div class="help-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增帮助</el-button>
      </div>
      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="category" label="分类" />
        <el-table-column prop="sort" label="排序" width="100" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getHelpList, deleteHelp } from '@/api/content'

const loading = ref(false)
const tableData = ref([])

const loadData = async () => {
  loading.value = true
  try {
    const res = await getHelpList()
    tableData.value = res.data
  } catch (error) {
    console.error('加载帮助列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => ElMessage.info('新增帮助功能开发中')
const handleEdit = (row: any) => ElMessage.info('编辑帮助功能开发中')
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该帮助吗？', '提示', { type: 'warning' })
    .then(async () => {
      await deleteHelp(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.help-container {
  .toolbar {
    margin-bottom: 20px;
  }
}
</style>

