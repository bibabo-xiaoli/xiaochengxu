<template>
  <div class="config-container">
    <el-card>
      <el-tabs v-model="activeTab">
        <el-tab-pane label="基本设置" name="basic">
          <el-form :model="basicConfig" label-width="120px">
            <el-form-item label="网站名称">
              <el-input v-model="basicConfig.site_name" />
            </el-form-item>
            <el-form-item label="网站Logo">
              <el-input v-model="basicConfig.site_logo" />
            </el-form-item>
            <el-form-item label="客服电话">
              <el-input v-model="basicConfig.service_phone" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleSave('basic')">保存</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="支付设置" name="payment">
          <el-form :model="paymentConfig" label-width="120px">
            <el-form-item label="微信支付">
              <el-switch v-model="paymentConfig.wechat_enabled" />
            </el-form-item>
            <el-form-item label="支付宝支付">
              <el-switch v-model="paymentConfig.alipay_enabled" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleSave('payment')">保存</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="积分设置" name="points">
          <el-form :model="pointsConfig" label-width="120px">
            <el-form-item label="注册赠送积分">
              <el-input-number v-model="pointsConfig.register_points" :min="0" />
            </el-form-item>
            <el-form-item label="签到赠送积分">
              <el-input-number v-model="pointsConfig.signin_points" :min="0" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleSave('points')">保存</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSystemConfig, updateSystemConfig } from '@/api/system'

const activeTab = ref('basic')

const basicConfig = ref({
  site_name: '',
  site_logo: '',
  service_phone: '',
})

const paymentConfig = ref({
  wechat_enabled: false,
  alipay_enabled: false,
})

const pointsConfig = ref({
  register_points: 0,
  signin_points: 0,
})

const loadData = async () => {
  try {
    const res = await getSystemConfig()
	    const config = res.data || {}

	    // 基本配置：网站名称 / Logo / 客服电话
	    basicConfig.value = {
	      site_name: config.site_name || '',
	      site_logo: config.site_logo || '',
	      // 兼容 contact_phone / service_phone 两种存储方式
	      service_phone:
	        config.contact_phone ||
	        config.service_phone ||
	        basicConfig.value.service_phone,
	    }

	    // 支付配置：兼容 payment_wechat / payment_alipay
	    paymentConfig.value = {
	      wechat_enabled:
	        config.payment_wechat === '1' ||
	        config.payment_wechat === 1 ||
	        config.wechat_enabled === true,
	      alipay_enabled:
	        config.payment_alipay === '1' ||
	        config.payment_alipay === 1 ||
	        config.alipay_enabled === true,
	    }

	    // 积分配置
	    pointsConfig.value = {
	      register_points: Number(config.register_points || config.points_register || 0),
	      signin_points: Number(config.signin_points || config.points_signin || 0),
	    }
  } catch (error) {
    console.error('加载系统配置失败:', error)
  }
}

const handleSave = async (type: string) => {
  try {
	    let configs: any = {}

	    if (type === 'basic') {
	      configs = {
	        site_name: basicConfig.value.site_name,
	        site_logo: basicConfig.value.site_logo,
	        // 将表单中的客服电话写入 contact_phone，供小程序前台读取
	        contact_phone: basicConfig.value.service_phone,
	      }
	    } else if (type === 'payment') {
	      configs = {
	        payment_wechat: paymentConfig.value.wechat_enabled ? '1' : '0',
	        payment_alipay: paymentConfig.value.alipay_enabled ? '1' : '0',
	      }
	    } else if (type === 'points') {
	      configs = {
	        register_points: pointsConfig.value.register_points,
	        signin_points: pointsConfig.value.signin_points,
	      }
	    }

	    await updateSystemConfig({ configs })
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

onMounted(() => loadData())
</script>

<style scoped lang="scss">
.config-container {
  max-width: 800px;
}
</style>

