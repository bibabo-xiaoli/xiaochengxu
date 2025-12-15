<template>
  <div class="config-container">
    <el-card>
      <el-form :model="form" label-width="120px">
        <el-form-item label="\u5ba2\u670d\u7535\u8bdd">
          <el-input
            v-model="form.contact_phone"
            placeholder="\u8bf7\u8f93\u5165\u5ba2\u670d\u7535\u8bdd\uff0c\u5982 400-123-4567"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">
            \u4fdd\u5b58
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSystemConfig, updateSystemConfig } from '@/api/system'

const form = ref({
  contact_phone: '',
})

const loading = ref(false)
const saving = ref(false)

const loadData = async () => {
  loading.value = true
  try {
    const res = await getSystemConfig()
    const config = res.data || {}
    // \u517c\u5bb9 contact_phone \u548c\u65e7\u7684 service_phone \u4e24\u79cd\u5b58\u50a8\u65b9\u5f0f
    form.value.contact_phone =
      config.contact_phone || config.service_phone || ''
  } catch (error) {
    console.error('\u52a0\u8f7d\u7cfb\u7edf\u914d\u7f6e\u5931\u8d25:', error)
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  if (!form.value.contact_phone) {
    ElMessage.warning('\u8bf7\u8f93\u5165\u5ba2\u670d\u7535\u8bdd')
    return
  }

  saving.value = true
  try {
    // \u540c\u65f6\u5199\u5165 contact_phone \u548c service_phone\uff0c\u517c\u5bb9\u65e7\u4ee3\u7801
    await updateSystemConfig({
      contact_phone: form.value.contact_phone,
      service_phone: form.value.contact_phone,
    })
    ElMessage.success('\u4fdd\u5b58\u6210\u529f')
  } catch (error) {
    ElMessage.error('\u4fdd\u5b58\u5931\u8d25')
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.config-container {
  max-width: 800px;
}
</style>
