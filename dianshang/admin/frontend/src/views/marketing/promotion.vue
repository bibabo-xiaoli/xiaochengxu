<template>
  <div class="promotion-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">新增促销活动</el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="活动名称" />
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'discount'">限时折扣</el-tag>
            <el-tag v-else-if="row.type === 'full_reduction'" type="success">满减活动</el-tag>
            <el-tag v-else-if="row.type === 'gift'" type="warning">满赠活动</el-tag>
            <el-tag v-else-if="row.type === 'life_zone'" type="success">首页 · 口碑生活专区</el-tag>
            <el-tag v-else-if="row.type === 'fashion_zone'" type="success">首页 · 服饰专区</el-tag>
            <el-tag v-else type="info">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="start_time" label="开始时间" width="180" />
        <el-table-column prop="end_time" label="结束时间" width="180" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag v-if="Number(row.status) === 1" type="success">进行中</el-tag>
            <el-tag v-else-if="Number(row.status) === 0" type="warning">未开始/停用</el-tag>
            <el-tag v-else type="info">已结束</el-tag>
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

      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="700px"
        destroy-on-close
      >
        <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
          <el-form-item label="活动名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入活动名称" />
          </el-form-item>

          <el-form-item label="活动类型" prop="type">
            <el-select v-model="form.type" placeholder="请选择活动类型">
              <el-option label="限时折扣" value="discount" />
              <el-option label="满减活动" value="full_reduction" />
              <el-option label="满赠活动" value="gift" />
              <el-option label="首页专区 · 口碑生活专区" value="life_zone" />
              <el-option label="首页专区 · 服饰专区" value="fashion_zone" />
            </el-select>
          </el-form-item>

          <el-form-item label="活动说明">
            <el-input
              v-model="form.description"
              type="textarea"
              placeholder="选填，活动描述"
            />
          </el-form-item>

          <el-form-item label="Banner图">
            <el-input
              v-model="form.banner"
              placeholder="选填，图片地址或相对路径"
            />
          </el-form-item>

          <el-form-item label="活动时间">
            <el-date-picker
              v-model="form.timeRange"
              type="datetimerange"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              style="width: 100%"
            />
          </el-form-item>

          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio :label="1">启用</el-radio>
              <el-radio :label="0">停用</el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="排序值">
            <el-input-number v-model="form.sort" :min="0" :max="9999" />
          </el-form-item>

          <el-form-item label="关联商品">
            <el-select
              v-model="form.productIds"
              multiple
              filterable
              placeholder="请选择参与活动的商品"
              :loading="productLoading"
              style="width: 100%"
            >
              <el-option
                v-for="item in productOptions"
                :key="item.id"
                :label="item.name + '（ID：' + item.id + '）'"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleSubmit">保 存</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import {
  getPromotionList,
  getPromotionDetail,
  createPromotion,
  updatePromotion,
  deletePromotion,
} from '@/api/marketing'
import { getProductList } from '@/api/product'

const loading = ref(false)
const tableData = ref([])

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
})

const dialogVisible = ref(false)
const dialogTitle = ref('新增促销活动')
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const formRef = ref<FormInstance>()
const form = reactive({
  name: '',
  type: 'discount',
  description: '',
  banner: '',
  status: 1,
  sort: 0,
  timeRange: [] as any[],
  productIds: [] as number[],
})

const rules = {
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择活动类型', trigger: 'change' }],
}

const productOptions = ref<any[]>([])
const productLoading = ref(false)

const resetForm = () => {
  form.name = ''
  form.type = 'discount'
  form.description = ''
  form.banner = ''
  form.status = 1
  form.sort = 0
  form.timeRange = []
  form.productIds = []
}

const loadProducts = async () => {
  productLoading.value = true
  try {
    const res: any = await getProductList({
      page: 1,
      limit: 100,
      status: 'on_sale',
    })
    const list = res.data?.list || []
    productOptions.value = list.map((item: any) => ({
      id: item.id ?? item.product_id,
      name: item.name ?? item.product_name,
    }))
  } catch (error) {
    console.error('加载商品列表失败:', error)
  } finally {
    productLoading.value = false
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getPromotionList({
      page: pagination.page,
      limit: pagination.limit,
    })
    tableData.value = res.data.list
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('加载促销活动列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAdd = async () => {
  isEdit.value = false
  dialogTitle.value = '新增促销活动'
  editingId.value = null
  resetForm()
  dialogVisible.value = true
  await loadProducts()
}

const handleEdit = async (row: any) => {
  isEdit.value = true
  dialogTitle.value = '编辑促销活动'
  editingId.value = row.id
  resetForm()
  dialogVisible.value = true
  await loadProducts()
  try {
    const res: any = await getPromotionDetail(row.id)
    const data = res.data || res
    form.name = data.name || ''
    form.type = data.type || 'discount'
    form.description = data.description || ''
    form.banner = data.banner || ''
    form.status = data.status !== undefined ? data.status : 1
    form.sort = data.sort || 0

    if (data.start_time && data.end_time) {
      form.timeRange = [new Date(data.start_time), new Date(data.end_time)]
    } else {
      form.timeRange = []
    }

    if (Array.isArray(data.products)) {
      form.productIds = data.products.map((p: any) => {
        if (typeof p === 'object' && p !== null) {
          return p.id ?? p.product_id
        }
        return p
      })
    } else {
      form.productIds = []
    }
  } catch (error) {
    console.error('获取促销活动详情失败:', error)
    ElMessage.error('加载活动详情失败')
  }
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该促销活动吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deletePromotion(row.id)
      ElMessage.success('删除成功')
      loadData()
    })
    .catch(() => {})
}

const handleSubmit = () => {
  if (!formRef.value) return
  formRef.value.validate(async (valid) => {
    if (!valid) return

    const payload: any = {
      name: form.name,
      type: form.type,
      description: form.description,
      banner: form.banner,
      status: form.status,
      sort: form.sort,
      products: form.productIds,
    }

    if (form.timeRange && form.timeRange.length === 2) {
      payload.start_time = form.timeRange[0]
      payload.end_time = form.timeRange[1]
    }

    try {
      if (isEdit.value && editingId.value) {
        await updatePromotion(editingId.value, payload)
        ElMessage.success('更新成功')
      } else {
        await createPromotion(payload)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadData()
    } catch (error) {
      console.error('保存促销活动失败:', error)
      ElMessage.error('保存失败，请稍后重试')
    }
  })
}

onMounted(() => {
  loadData()
})
</script>

<style scoped lang="scss">
.promotion-container {
  .toolbar {
    margin-bottom: 20px;
  }

  .el-pagination {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>

