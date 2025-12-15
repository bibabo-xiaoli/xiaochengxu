<template>
  <div class="announcement-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增公告</el-button>
      </div>
      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'system'">系统公告</el-tag>
            <el-tag v-else-if="row.type === 'activity'" type="success">活动公告</el-tag>
            <el-tag v-else type="warning">其他</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="发布时间" width="180" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.status" :active-value="1" :inactive-value="0" />
          </template>
        </el-table-column>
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
import { getAnnouncementList, deleteAnnouncement } from '@/api/content'

const loading = ref(false)
const tableData = ref([])

const loadData = async () => {
  loading.value = true
  try {
    const res = await getAnnouncementList()
    tableData.value = res.data
  } catch (error) {
    console.error('加载公告列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => ElMessage.info('新增公告功能开发中')
const handleEdit = (row: any) => ElMessage.info('编辑公告功能开发中')
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该公告吗？', '提示', { type: 'warning' })
    .then(async () => {
      await deleteAnnouncement(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.announcement-container {
  .toolbar {
    margin-bottom: 20px;
  }
}
</style>

