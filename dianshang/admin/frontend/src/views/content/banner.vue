<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">轮播图管理</h1>
        <p class="text-slate-500 mt-1 text-sm">配置小程序首页的轮播广告。</p>
      </div>
      <button @click="handleAdd" class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-md shadow-indigo-200 transition-all">
        <i class="fa-solid fa-plus mr-2"></i>添加轮播图
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-if="loading" class="col-span-full text-center py-10 text-slate-400">加载中...</div>
      <div v-else-if="!tableData.length" class="col-span-full text-center py-10 text-slate-400">暂无轮播图</div>

      <div v-for="banner in tableData" :key="banner.id" class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden group relative transition-all hover:shadow-md">
        <div class="h-40 bg-slate-100 relative overflow-hidden">
          <img :src="getImageUrl(banner.image)" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
          <div class="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
          <span v-if="banner.status === 1" class="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm">显示中</span>
          <span v-else class="absolute top-2 left-2 bg-slate-500 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm">已隐藏</span>
        </div>
        <div class="p-4">
          <div class="flex justify-between items-start mb-2">
            <h3 class="font-bold text-slate-800 truncate pr-2">{{ banner.title }}</h3>
            <div class="flex space-x-2 text-slate-400">
              <button @click="handleEdit(banner)" class="hover:text-indigo-600" title="编辑"><i class="fa-solid fa-pen"></i></button>
              <button @click="handleDelete(banner)" class="hover:text-red-500" title="删除"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
          <p class="text-xs text-slate-500 mb-3 truncate">链接: {{ banner.link || '无' }}</p>
          <div class="flex items-center justify-between">
            <span class="text-xs text-slate-400">排序: {{ banner.sort }}</span>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" :checked="banner.status === 1" @change="handleStatusChange(banner)" class="sr-only peer">
              <div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="dialogVisible" class="fixed inset-0 z-50 modal-overlay flex items-center justify-center animate-fade-in" @click.self="dialogVisible = false">
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 class="font-bold text-lg text-slate-800">{{ dialogTitle }}</h3>
                <button @click="dialogVisible = false" class="text-slate-400 hover:text-slate-600"><i class="fa-solid fa-times"></i></button>
            </div>
            <div class="p-6 space-y-4">
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">轮播图标题</label>
                    <input v-model="form.title" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="例如：夏季大促">
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">上传图片</label>
                     <div class="border-2 border-dashed border-slate-200 rounded-lg h-32 flex flex-col items-center justify-center text-slate-400 hover:border-indigo-600 hover:text-indigo-600 transition-colors cursor-pointer bg-slate-50 relative">
                        <input type="file" class="absolute inset-0 opacity-0 cursor-pointer" @change="handleUploadFile">
                        <img v-if="form.image" :src="getImageUrl(form.image)" class="absolute inset-0 w-full h-full object-cover rounded-lg">
                        <div v-else class="text-center">
                            <i class="fa-solid fa-cloud-arrow-up text-2xl mb-1"></i>
                            <span class="text-xs">选择图片</span>
                        </div>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">链接类型</label>
                    <select v-model="form.link_type" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
                        <option value="page">小程序页面</option>
                        <option value="url">外部链接</option>
                        <option value="none">无链接</option>
                    </select>
                </div>
                <div v-if="form.link_type !== 'none'">
                    <label class="block text-sm font-medium text-slate-700 mb-1">跳转链接</label>
                    <input v-model="form.link" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="/pages/...">
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">排序</label>
                    <input v-model="form.sort" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
                </div>
            </div>
            <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
                <button @click="dialogVisible = false" class="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-white transition-colors">取消</button>
                <button @click="handleSubmit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-200">保存</button>
            </div>
        </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getBannerList, deleteBanner, updateBanner, createBanner } from '@/api/content'
import { uploadFile } from '@/api/upload'

const getImageUrl = (url: string) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return `http://localhost:8888${url}`
}

const loading = ref(false)
const tableData = ref<any[]>([])
const dialogVisible = ref(false)
const dialogTitle = ref('')

const form = ref<any>({
  id: null,
  title: '',
  image: '',
  link: '',
  link_type: 'page',
  sort: 0,
})

const resetForm = () => {
  form.value = {
    id: null,
    title: '',
    image: '',
    link: '',
    link_type: 'page',
    sort: 0,
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getBannerList()
    tableData.value = res.data
  } catch (error) {
    console.error('加载轮播图列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  dialogTitle.value = '新增轮播图'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  dialogTitle.value = '编辑轮播图'
  form.value = {
    id: row.id,
    title: row.title,
    image: row.image,
    link: row.link,
    link_type: row.link_type || 'page',
    sort: row.sort ?? 0,
  }
  dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该轮播图吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteBanner(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

const handleStatusChange = async (row: any) => {
    const newStatus = row.status === 1 ? 0 : 1
  try {
    await updateBanner(row.id, { status: newStatus })
    row.status = newStatus
    ElMessage.success('状态更新成功')
  } catch (error) {
    // Revert optimization if failed (UI toggle handles it visually by checkbox v-model binding mostly, but here we rely on manual toggle)
     // Actually checkbox click toggles immediately, we just send API.
    ElMessage.error('状态更新失败')
  }
}

const handleUploadFile = async (event: any) => {
    const file = event.target.files[0]
    if (!file) return
    try {
        const res = await uploadFile(file)
        form.value.image = res.data.url
        ElMessage.success('上传成功')
    } catch (error) {
        ElMessage.error('上传失败')
    }
}

const handleSubmit = async () => {
    if (!form.value.title) return ElMessage.warning('请输入标题')
    if (!form.value.image) return ElMessage.warning('请上传图片')

    try {
      const payload = {
        title: form.value.title,
        image: form.value.image,
        link: form.value.link,
        link_type: form.value.link_type,
        sort: form.value.sort,
      }
      if (form.value.id) {
        await updateBanner(form.value.id, payload)
        ElMessage.success('更新成功')
      } else {
        await createBanner(payload)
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
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.modal-overlay {
    background-color: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
}
</style>
