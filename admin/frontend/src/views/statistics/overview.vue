<template>
  <div class="statistics-overview-container">
    <el-row :gutter="20">
      <!-- 统计卡片 -->
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #409eff">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalUsers }}</div>
              <div class="stat-label">总用户数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #67c23a">
              <el-icon><ShoppingCart /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalOrders }}</div>
              <div class="stat-label">总订单数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #e6a23c">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalProducts }}</div>
              <div class="stat-label">总商品数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #f56c6c">
              <el-icon><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ formatMoney(stats.totalRevenue) }}</div>
              <div class="stat-label">总营收</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="24">
        <el-card>
          <template #header>
            <span>数据概览</span>
          </template>
          <div class="overview-grid">
            <div class="overview-item">
              <div class="overview-label">今日订单</div>
              <div class="overview-value">{{ stats.todayOrders }}</div>
            </div>
            <div class="overview-item">
              <div class="overview-label">今日营收</div>
              <div class="overview-value">¥{{ formatMoney(stats.todayRevenue) }}</div>
            </div>
            <div class="overview-item">
              <div class="overview-label">今日新增用户</div>
              <div class="overview-value">{{ stats.todayNewUsers }}</div>
            </div>
            <div class="overview-item">
              <div class="overview-label">待发货订单</div>
              <div class="overview-value">{{ stats.pendingOrders }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { User, ShoppingCart, Goods, Money } from '@element-plus/icons-vue'
import { getOverviewStats } from '@/api/statistics'
import { formatMoney } from '@/utils/format'

const stats = ref({
  totalUsers: 0,
  totalOrders: 0,
  totalProducts: 0,
  totalRevenue: 0,
  todayOrders: 0,
  todayRevenue: 0,
  todayNewUsers: 0,
  pendingOrders: 0,
})

const loadStats = async () => {
  try {
    const res = await getOverviewStats()
    stats.value = res.data
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped lang="scss">
.statistics-overview-container {
  .stat-card {
    .stat-content {
      display: flex;
      align-items: center;
      gap: 20px;

      .stat-icon {
        width: 60px;
        height: 60px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 28px;
      }

      .stat-info {
        flex: 1;

        .stat-value {
          font-size: 24px;
          font-weight: bold;
          color: #333;
        }

        .stat-label {
          font-size: 14px;
          color: #999;
          margin-top: 5px;
        }
      }
    }
  }

  .overview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;

    .overview-item {
      text-align: center;
      padding: 20px;
      background-color: #f5f7fa;
      border-radius: 8px;

      .overview-label {
        font-size: 14px;
        color: #999;
        margin-bottom: 10px;
      }

      .overview-value {
        font-size: 24px;
        font-weight: bold;
        color: #409eff;
      }
    }
  }
}
</style>

