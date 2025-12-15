<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">首页服务配置</h1>
        <p class="text-slate-500 mt-1 text-sm">
          配置小程序首页顶部“平台资质公示”和下方三条服务标签的文案、图标和跳转方式。
        </p>
      </div>
      <button
        @click="handleAdd"
        class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-md shadow-indigo-200 transition-all"
      >
        <i class="fa-solid fa-plus mr-2" />新增服务项
      </button>
    </div>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="type" label="位置" width="90">
          <template #default="{ row }">
            <el-tag size="small" type="info" v-if="row.type === 'notice'">顶部公告条</el-tag>
            <el-tag size="small" type="success" v-else>服务标签</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="160" />
        <el-table-column prop="description" label="说明文案" min-width="160" show-overflow-tooltip />
        <el-table-column prop="icon" label="图标" width="80">
          <template #default="{ row }">
            <span class="text-lg">{{ row.icon }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="link" label="跳转链接" min-width="200" show-overflow-tooltip />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column prop="status" label="状态" width="90">
          <template #default="{ row }">
            <el-tag size="small" type="success" v-if="row.status === 1">启用</el-tag>
            <el-tag size="small" type="info" v-else>禁用</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" text @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" text @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
      <el-form :model="form" label-width="96px" class="space-y-2">
        <el-form-item label="位置类型">
          <el-select v-model="form.type" placeholder="请选择位置">
            <el-option label="顶部公告条" value="notice" />
            <el-option label="服务标签" value="tag" />
          </el-select>
        </el-form-item>
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="如：平台资质公示 / 会员专享优惠" />
        </el-form-item>
        <el-form-item label="说明文案">
          <el-input v-model="form.description" placeholder="如：去了解 >" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" placeholder="可直接填 emoji，如：📢 / 🎁" />
        </el-form-item>
        <el-form-item label="链接类型">
          <el-select v-model="form.link_type" placeholder="请选择跳转方式">
            <el-option label="小程序页面" value="page" />
            <el-option label="外部 URL" value="url" />
            <el-option label="无跳转" value="none" />
          </el-select>
        </el-form-item>
        <el-form-item label="跳转链接" v-if="form.link_type !== 'none'">
          <el-input v-model="form.link" placeholder="如：/pages/service/index 或 https://..." />
        </el-form-item>
        <el-form-item label="排序值">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
        <el-form-item label="是否启用">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleSubmit">保 存</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getHomeServiceList, createHomeService, updateHomeService, deleteHomeService } from '@/api/content'

const loading = ref(false)
const tableData = ref<any[]>([])
const dialogVisible = ref(false)
const dialogTitle = ref('')

const emptyForm = () => ({
  id: null,
  type: 'notice',
  title: '',
  description: '',
  icon: '',
  link: '',
  link_type: 'none',
  sort: 0,
  status: 1,
})

const form = ref<any>(emptyForm())

const loadData = async () => {
  loading.value = true
  try {
    const res: any = await getHomeServiceList()
    tableData.value = res.data || []
  } catch (error) {
    console.error('加载首页服务配置失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  dialogTitle.value = '新增首页服务项'
  form.value = emptyForm()
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  dialogTitle.value = '编辑首页服务项'
  form.value = { ...row }
  dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该服务项吗？', '提示', { type: 'warning' })
    .then(async () => {
      await deleteHomeService(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

const handleSubmit = async () => {
  if (!form.value.title) {
    ElMessage.warning('请输入标题')
    return
  }
  if (!form.value.type) {
    ElMessage.warning('请选择位置类型')
    return
  }

  try {
    const payload = { ...form.value }
    if (payload.id) {
      await updateHomeService(payload.id, payload)
      ElMessage.success('更新成功')
    } else {
      await createHomeService(payload)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.3s ease-in-out;
}
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
