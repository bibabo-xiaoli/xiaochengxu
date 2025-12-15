<template>
  <div class="about-container">
    <el-card>
      <el-form :model="formData" label-width="120px">
        <el-form-item label="公司名称">
          <el-input v-model="formData.company_name" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="formData.phone" />
        </el-form-item>
        <el-form-item label="联系邮箱">
          <el-input v-model="formData.email" />
        </el-form-item>
        <el-form-item label="公司地址">
          <el-input v-model="formData.address" />
        </el-form-item>
        <el-form-item label="公司简介">
          <el-input v-model="formData.description" type="textarea" :rows="5" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit">保存</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAbout, updateAbout } from '@/api/content'

const formData = ref({
  company_name: '',
  phone: '',
  email: '',
  address: '',
  description: '',
})

const loadData = async () => {
  try {
    const res = await getAbout()
    formData.value = res.data
  } catch (error) {
    console.error('加载关于我们失败:', error)
  }
}

const handleSubmit = async () => {
  try {
    await updateAbout(formData.value)
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.about-container {
  max-width: 800px;
}
</style>

