<template>
  <div class="space-y-6 animate-fade-in">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">商品管理</h1>
        <p class="text-slate-500 mt-1 text-sm">管理商城的商品库存、价格及上架状态。</p>
      </div>
      <button @click="handleAdd" class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-md shadow-indigo-200 transition-all">
        <i class="fa-solid fa-plus mr-2"></i>新增商品
      </button>
    </div>

    <!-- Filter Bar -->
    <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center">
      <div class="relative flex-1 min-w-[200px]">
        <i class="fa-solid fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400"></i>
        <input v-model="searchForm.keyword" @keydown.enter="handleSearch" type="text" placeholder="搜索商品名称..." class="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all">
      </div>
      <select v-model="searchForm.category_id" @change="handleSearch" class="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-indigo-600">
        <option value="">所有分类</option>
        <option v-for="item in categories" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
      <select v-model="searchForm.status" @change="handleSearch" class="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:border-indigo-600">
        <option value="">全部状态</option>
        <option value="on_sale">上架中</option>
        <option value="off_sale">已下架</option>
        <option value="sold_out">售罄</option>
      </select>
      <button @click="handleReset" class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-sm font-medium transition-colors">
        重置
      </button>
    </div>

    <!-- Product Table -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
          <tr>
            <th class="px-6 py-4 w-16"><input type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"></th>
            <th class="px-6 py-4">商品信息</th>
            <th class="px-6 py-4">价格/库存</th>
            <th class="px-6 py-4">销量</th>
            <th class="px-6 py-4">状态</th>
            <th class="px-6 py-4 text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="row in tableData" :key="row.id" class="hover:bg-slate-50/50 transition-colors group">
            <td class="px-6 py-4"><input type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"></td>
            <td class="px-6 py-4">
              <div class="flex items-center">
                <img :src="getImageUrl(row.images && row.images[0])" class="w-12 h-12 rounded-lg object-cover border border-slate-100 mr-3">
                <div>
                  <p class="font-medium text-slate-800">{{ row.name }}</p>
                  <p class="text-xs text-slate-400 mt-0.5">ID: {{ row.id }} • {{ row.category_name }}</p>
                </div>
              </div>
            </td>
            <td class="px-6 py-4">
              <p class="font-medium text-slate-700">¥ {{ row.price }}</p>
              <p class="text-xs text-slate-400 mt-0.5">库存: {{ row.stock }} {{ row.unit }}</p>
            </td>
            <td class="px-6 py-4 text-slate-600">{{ row.sales }}</td>
            <td class="px-6 py-4">
              <span v-if="row.status === 'on_sale'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-600">上架中</span>
              <span v-else-if="row.status === 'off_sale'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">已下架</span>
              <span v-else-if="row.status === 'sold_out'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">售罄</span>
            </td>
            <td class="px-6 py-4 text-right">
              <button @click="handleEdit(row)" class="text-indigo-600 hover:text-indigo-800 font-medium mr-3">编辑</button>
              <button v-if="row.status === 'on_sale'" @click="handleStatusChange(row, 'off_sale')" class="text-amber-500 hover:text-amber-700 font-medium mr-3">下架</button>
              <button v-else @click="handleStatusChange(row, 'on_sale')" class="text-emerald-500 hover:text-emerald-700 font-medium mr-3">上架</button>
              <button @click="handleDelete(row)" class="text-slate-400 hover:text-red-500 transition-colors">删除</button>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="6" class="px-6 py-8 text-center text-slate-500">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <!-- Pagination (Simple implementation or keep Element Plus pagination styled?) -->
      <div class="px-6 py-4 border-t border-slate-100 flex justify-end">
         <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, prev, pager, next, sizes"
          @size-change="loadData"
          @current-change="loadData"
        />
      </div>
    </div>

    <!-- Modal: Add/Edit Product -->
    <div v-if="dialogVisible" class="fixed inset-0 z-50 modal-overlay flex items-center justify-center animate-fade-in" @click.self="dialogVisible = false">
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 class="font-bold text-lg text-slate-800">{{ dialogTitle }}</h3>
                <button @click="dialogVisible = false" class="text-slate-400 hover:text-slate-600"><i class="fa-solid fa-times"></i></button>
            </div>
            <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div class="grid grid-cols-2 gap-6">
                    <div class="space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">商品名称</label>
                            <input v-model="form.name" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="输入商品名称">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">所属分类</label>
                            <select v-model="form.category_id" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600">
                                <option v-for="item in categories" :key="item.id" :value="item.id">{{ item.name }}</option>
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-1">价格 (¥)</label>
                                <input v-model="form.price" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="0.00">
                            </div>
                             <div>
                                <label class="block text-sm font-medium text-slate-700 mb-1">库存</label>
                                <input v-model="form.stock" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="0">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-1">原价 (¥)</label>
                                <input v-model="form.original_price" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="可选">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-1">成本价 (¥)</label>
                                <input v-model="form.cost_price" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="可选">
                            </div>
                        </div>
                        <div>
                             <label class="block text-sm font-medium text-slate-700 mb-1">单位</label>
                             <input v-model="form.unit" type="text" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="件">
                        </div>
                         <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">状态</label>
                            <div class="flex space-x-4 mt-1">
                                <label class="inline-flex items-center">
                                    <input type="radio" v-model="form.status" value="on_sale" class="form-radio text-indigo-600">
                                    <span class="ml-2 text-sm text-slate-700">上架</span>
                                </label>
                                <label class="inline-flex items-center">
                                    <input type="radio" v-model="form.status" value="off_sale" class="form-radio text-indigo-600">
                                    <span class="ml-2 text-sm text-slate-700">下架</span>
                                </label>
                                <label class="inline-flex items-center">
                                    <input type="radio" v-model="form.status" value="sold_out" class="form-radio text-indigo-600">
                                    <span class="ml-2 text-sm text-slate-700">售罄</span>
                                </label>
                            </div>
                        </div>
                         <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">标签</label>
                            <div class="flex space-x-4 mt-1">
                                <label class="inline-flex items-center">
                                    <input type="checkbox" v-model="form.is_recommended" :true-value="1" :false-value="0" class="form-checkbox text-indigo-600 rounded">
                                    <span class="ml-2 text-sm text-slate-700">推荐</span>
                                </label>
                                <label class="inline-flex items-center">
                                    <input type="checkbox" v-model="form.is_hot" :true-value="1" :false-value="0" class="form-checkbox text-indigo-600 rounded">
                                    <span class="ml-2 text-sm text-slate-700">热销</span>
                                </label>
                                <label class="inline-flex items-center">
                                    <input type="checkbox" v-model="form.is_new" :true-value="1" :false-value="0" class="form-checkbox text-indigo-600 rounded">
                                    <span class="ml-2 text-sm text-slate-700">新品</span>
                                </label>
                            </div>
                        </div>
                         <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">排序</label>
                            <input v-model="form.sort" type="number" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600" placeholder="0">
                        </div>
                    </div>
                    <div>
                         <label class="block text-sm font-medium text-slate-700 mb-1">商品图片</label>
                         <div class="border-2 border-dashed border-slate-200 rounded-lg h-48 flex flex-col items-center justify-center text-slate-400 hover:border-indigo-600 hover:text-indigo-600 transition-colors cursor-pointer bg-slate-50 relative">
                            <input type="file" class="absolute inset-0 opacity-0 cursor-pointer" @change="(e) => handleUploadFile(e)">
                            <img v-if="form.images && form.images[0]" :src="getImageUrl(form.images[0])" class="absolute inset-0 w-full h-full object-cover rounded-lg">
                            <div v-else class="text-center">
                                <i class="fa-solid fa-image text-3xl mb-2"></i>
                                <span class="block text-xs">点击上传主图</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">商品描述</label>
                    <QuillEditor
                      ref="quillEditorRef"
                      v-model:content="form.description"
                      content-type="html"
                      :options="quillOptions"
                      theme="snow"
                      placeholder="输入商品详细描述..."
                      class="border border-slate-200 rounded-lg bg-white"
                      style="min-height: 220px;"
                    />
                </div>
            </div>
            <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
                <button @click="dialogVisible = false" class="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-white transition-colors">取消</button>
                <button @click="handleSubmit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-sm shadow-indigo-200">保存商品</button>
            </div>
        </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { QuillEditor } from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getProductList,
  deleteProduct,
  updateProductStatus,
  getProductDetail,
  createProduct,
  updateProduct,
  getCategoryList
} from '@/api/product'
import { uploadFile } from '@/api/upload'

const getImageUrl = (url: string) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return `http://localhost:8888${url}`
}

const loading = ref(false)
const tableData = ref([])
const categories = ref([])

// 富文本编辑器相关
const quillEditorRef = ref<InstanceType<typeof QuillEditor> | null>(null)

const handleQuillImage = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async () => {
    const file = input.files && input.files[0]
    if (!file) return
    try {
      const res = await uploadFile(file)
      const url = res.data && res.data.url
      if (!url) {
        ElMessage.error('上传失败')
        return
      }
      const quill = quillEditorRef.value?.getQuill()
      if (!quill) return
      const range = quill.getSelection(true)
      const index = range ? range.index : quill.getLength()
      quill.insertEmbed(index, 'image', url)
      quill.setSelection(index + 1)
      ElMessage.success('上传成功')
    } catch (error) {
      console.error('富文本图片上传失败:', error)
      ElMessage.error('上传失败')
    } finally {
      input.value = ''
    }
  }
  input.click()
}

// Quill 编辑器配置（通过 options 传入，而不是 modules）
const quillOptions = {
  modules: {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'],
        [{ header: [1, 2, 3, false] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['link', 'image'],
        ['clean'],
      ],
      handlers: {
        image: handleQuillImage,
      },
    },
  },
}

const searchForm = reactive({
  keyword: '',
  category_id: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const dialogVisible = ref(false)
const dialogTitle = ref('')
// const formRef = ref(null) // Not using el-form validation for now, simplifying for UI match

const form = reactive<any>({
  id: null,
  name: '',
  category_id: '',
  price: null,
  original_price: null,
  cost_price: null,
  stock: 0,
  unit: '件',
  status: 'on_sale',
  is_recommended: 0,
  is_hot: 0,
  is_new: 0,
  sort: 0,
  description: '',
  images: [] as string[],
})

const resetForm = () => {
  form.id = null
  form.name = ''
  form.category_id = ''
  form.price = null
  form.original_price = null
  form.cost_price = null
  form.stock = 0
  form.unit = '件'
  form.status = 'on_sale'
  form.is_recommended = 0
  form.is_hot = 0
  form.is_new = 0
  form.sort = 0
  form.description = ''
  form.images = []
}

const loadCategories = async () => {
  try {
    const res = await getCategoryList()
    categories.value = res.data
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getProductList({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载商品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  searchForm.keyword = ''
  searchForm.category_id = ''
  searchForm.status = ''
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  dialogTitle.value = '新增商品'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = async (row: any) => {
  dialogTitle.value = '编辑商品'
  resetForm()
  try {
    const res = await getProductDetail(row.id)
    const data = res.data || {}
    Object.assign(form, data)
    // Fix images array if needed
    form.images = Array.isArray(data.images) ? data.images : (data.images ? [data.images] : [])
    // Fix checkboxes
    form.is_recommended = data.is_recommended || 0
    form.is_hot = data.is_hot || 0
    form.is_new = data.is_new || 0
    
    dialogVisible.value = true
  } catch (error) {
    ElMessage.error('获取商品详情失败')
  }
}

const handleStatusChange = async (row: any, status: string) => {
  try {
    await updateProductStatus(row.id, status)
    ElMessage.success('状态更新成功')
    loadData()
  } catch (error) {
    ElMessage.error('状态更新失败')
  }
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteProduct(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

const handleUploadFile = async (event: any) => {
    const file = event.target.files[0]
    if (!file) return
    try {
        const res = await uploadFile(file)
        const url = res.data.url
        form.images = url ? [url] : []
        ElMessage.success('上传成功')
    } catch (error) {
        ElMessage.error('上传失败')
    }
}

const handleSubmit = async () => {
	    // Basic validation
	    if (!form.name) return ElMessage.warning('请输入商品名称')
	    if (!form.category_id) return ElMessage.warning('请选择分类')
	    if (!form.price) return ElMessage.warning('请输入价格')
	
	    try {
	      const payload: any = {
	        ...form,
	        specs: [],
	        skus: [],
	      }
	      if (form.id) {
	        await updateProduct(form.id, payload)
	        ElMessage.success('商品更新成功')
	      } else {
	        await createProduct(payload)
	        ElMessage.success('商品创建成功')
	      }
	    } catch (error) {
	      ElMessage.error('保存失败')
	    } finally {
	      // 无论成功还是失败，都关闭弹窗并刷新列表，保证界面有反馈
	      dialogVisible.value = false
	      loadData()
	    }
	}

onMounted(() => {
  loadCategories()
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
