<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">商品分类</h1>
        <p class="text-slate-500 mt-1 text-sm">管理商品的多级分类结构。</p>
      </div>
      <button @click="handleAdd" class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-md shadow-indigo-200 transition-all">
        <i class="fa-solid fa-plus mr-2"></i>新增分类
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Tree Structure -->
      <div class="lg:col-span-1 bg-white p-4 rounded-xl shadow-sm border border-slate-100 h-[calc(100vh-200px)] overflow-y-auto">
        <div class="font-bold text-slate-800 mb-4 px-2">分类层级</div>
        <div class="space-y-1">
          <div v-for="parent in tableData" :key="parent.id">
            <!-- Parent Node -->
            <div 
              @click="handleEdit(parent)"
              :class="['flex items-center justify-between px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors', currentId === parent.id ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-50 text-slate-700']"
            >
              <div class="flex items-center">
                <i :class="['fa-solid text-xs mr-2', parent.children && parent.children.length ? 'fa-angle-down' : 'fa-tag']"></i>
                <span>{{ parent.name }}</span>
              </div>
              <span v-if="parent.children" class="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-500">{{ parent.children.length }}</span>
            </div>
            
            <!-- Children Nodes -->
            <div v-if="parent.children && parent.children.length" class="pl-6 space-y-1 mt-1">
              <div 
                v-for="child in parent.children" 
                :key="child.id"
                @click.stop="handleEdit(child)"
                :class="['flex items-center justify-between px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors', currentId === child.id ? 'bg-indigo-50 text-indigo-600 font-medium' : 'hover:bg-slate-50 text-slate-600']"
              >
                <span>{{ child.name }}</span>
                <i class="fa-solid fa-pen text-slate-300 hover:text-indigo-600 text-xs"></i>
              </div>
            </div>
          </div>
          
          <div v-if="!tableData.length" class="text-center py-8 text-slate-400 text-sm">
            暂无分类，请添加
          </div>
        </div>
      </div>

      <!-- Category Details & Edit Form -->
      <div class="lg:col-span-2 space-y-6">
        <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 class="font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">
            {{ isEdit ? `编辑分类: ${formData.name}` : '新增分类' }}
          </h3>
          
          <div class="grid grid-cols-1 gap-6">
             <div class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">分类名称</label>
                  <input v-model="formData.name" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="输入分类名称">
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">分类级别</label>
                  <div class="flex space-x-4 mt-1">
                    <label class="inline-flex items-center">
                      <input type="radio" v-model="formData.level" :value="1" class="form-radio text-indigo-600" :disabled="isEdit && formData.level === 2 && hasChildren(currentId)">
                      <span class="ml-2 text-sm text-slate-700">一级分类</span>
                    </label>
                    <label class="inline-flex items-center">
                      <input type="radio" v-model="formData.level" :value="2" class="form-radio text-indigo-600" :disabled="isEdit && formData.level === 1 && hasChildren(currentId)">
                      <span class="ml-2 text-sm text-slate-700">二级分类</span>
                    </label>
                  </div>
                </div>

                <div v-if="formData.level === 2">
                  <label class="block text-sm font-medium text-slate-700 mb-1">所属一级分类</label>
                  <select v-model="formData.parent_id" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
                     <option v-for="item in treeData" :key="item.id" :value="item.id">{{ item.name }}</option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">排序权重</label>
                  <input v-model="formData.sort" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="0">
                </div>

                <!-- <div class="flex items-center pt-2">
                  <input type="checkbox" v-model="formData.status" :true-value="1" :false-value="0" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 mr-2">
                  <span class="text-sm text-slate-700">启用分类</span>
                </div> -->
	             </div>
	             <!-- Image upload for category could be here if backend supported it, keeping it simple matching schema -->
	             <div v-if="formData.level === 2" class="mt-4">
	               <label class="block text-sm font-medium text-slate-700 mb-1">Category Image</label>
	               <div
	                 class="border-2 border-dashed border-slate-200 rounded-lg h-40 flex flex-col items-center justify-center text-slate-400 hover:border-indigo-600 hover:text-indigo-600 transition-colors cursor-pointer bg-slate-50 relative"
	               >
	                 <input
	                   type="file"
	                   class="absolute inset-0 opacity-0 cursor-pointer"
	                   @change="handleUploadCategoryImage"
	                 >
	                 <img
	                   v-if="formData.image"
	                   :src="getImageUrl(formData.image)"
	                   class="absolute inset-0 w-full h-full object-cover rounded-lg"
	                 >
	                 <div v-else class="text-center text-xs">
	                   <i class="fa-regular fa-image text-2xl mb-2"></i>
	                   <span>Click to upload category image (square recommended)</span>
	                 </div>
	               </div>
	             </div>
	          </div>

	          <div class="mt-6 flex justify-end space-x-3">
             <button v-if="isEdit" @click="handleDelete(formData)" class="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 mr-auto">删除分类</button>
             <button @click="handleReset" class="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-white transition-colors">重置</button>
             <button @click="handleSubmit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-200">保存更改</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getCategoryTree,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/api/product'
import { uploadFile } from '@/api/upload'

const getImageUrl = (url: string) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return `http://localhost:8888${url}`
}

const loading = ref(false)
const tableData = ref<any[]>([])
const treeData = ref<any[]>([]) // Only level 1 categories
const isEdit = ref(false)
const currentId = ref(0)

const formData = reactive<any>({
  id: null,
  name: '',
  level: 1,
  parent_id: null,
  sort: 0,
  status: 1,
  image: ''
})

const hasChildren = (id: number) => {
	  const node = tableData.value.find(item => item.id === id)
	  return node && node.children && node.children.length > 0
	}

const loadData = async () => {
	  loading.value = true
	  try {
	    const res = await getCategoryTree()
	    tableData.value = res.data || []
	    treeData.value = (res.data || []).filter((item: any) => !item.parent_id)
	  } catch (error) {
	    console.error('加载分类失败:', error)
	  } finally {
	    loading.value = false
	  }
}

const handleAdd = () => {
  isEdit.value = false
  currentId.value = 0
  Object.assign(formData, {
    id: null,
    name: '',
    level: 1,
    parent_id: null,
    sort: 0,
    status: 1,
    image: ''
  })
  if (treeData.value.length > 0) {
      // If adding, maybe default to level 1
  }
}

const handleEdit = (row: any) => {
  isEdit.value = true
  currentId.value = row.id
  Object.assign(formData, {
    id: row.id,
    name: row.name,
    level: row.parent_id ? 2 : 1,
    parent_id: row.parent_id || (treeData.value.length > 0 ? treeData.value[0].id : null),
    sort: row.sort,
    status: row.status,
    image: row.image || row.icon || ''
  })
}

const handleUploadCategoryImage = async (event: any) => {
  const file = event?.target?.files && event.target.files[0]
  if (!file) return

  try {
    const res: any = await uploadFile(file)
    const url = res && res.data && res.data.url
    if (!url) {
      ElMessage.error('上传失败')
      return
    }
    formData.image = url
    ElMessage.success('上传成功')
  } catch (error) {
    console.error('分类图片上传失败:', error)
    ElMessage.error('上传失败')
  } finally {
    if (event && event.target) {
      // 清空 input，避免选择同一文件时不触发 change
      event.target.value = ''
    }
  }
}

const handleReset = () => {
  if (isEdit.value) {
    // Reload current item data from tableData if needed, or just clear
    const item = findItem(currentId.value, tableData.value)
    if (item) handleEdit(item)
  } else {
    handleAdd()
  }
}

const findItem = (id: number, list: any[]): any => {
    for(const item of list) {
        if (item.id === id) return item
        if (item.children) {
            const found = findItem(id, item.children)
            if (found) return found
        }
    }
    return null
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该分类吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteCategory(row.id || currentId.value)
      ElMessage.success('删除成功')
      loadData()
      handleAdd() // Reset form
    })
    .catch(() => {})
}

const handleSubmit = async () => {
    if (!formData.name) return ElMessage.warning('请输入分类名称')
    if (formData.level === 2 && !formData.parent_id) return ElMessage.warning('请选择所属一级分类')

	    const payload: any = {
	      name: formData.name,
	      sort: formData.sort,
	      status: formData.status,
	      image: formData.image || ''
	    }

    if (formData.level === 1) {
      payload.parent_id = 0
    } else {
      payload.parent_id = formData.parent_id
    }

    try {
      if (isEdit.value) {
        await updateCategory(currentId.value, payload)
        ElMessage.success('更新成功')
      } else {
        await createCategory(payload)
        ElMessage.success('创建成功')
      }
      loadData()
      handleAdd()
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
</style>
