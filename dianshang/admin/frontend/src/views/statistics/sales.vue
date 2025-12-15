<template>
  <div class="sales-statistics-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>销售统计</span>
          <el-radio-group v-model="dateRange" @change="loadData">
            <el-radio-button label="today">今日</el-radio-button>
            <el-radio-button label="week">本周</el-radio-button>
            <el-radio-button label="month">本月</el-radio-button>
            <el-radio-button label="year">本年</el-radio-button>
          </el-radio-group>
        </div>
      </template>

      <el-row :gutter="20">
        <el-col :span="8">
          <div class="stat-box">
            <div class="stat-label">销售额</div>
            <div class="stat-value">¥{{ formatMoney(salesData.totalAmount) }}</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat-box">
            <div class="stat-label">订单数</div>
            <div class="stat-value">{{ salesData.totalOrders }}</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat-box">
            <div class="stat-label">客单价</div>
            <div class="stat-value">¥{{ formatMoney(salesData.avgOrderAmount) }}</div>
          </div>
        </el-col>
      </el-row>

      <div ref="chartRef" style="width: 100%; height: 400px; margin-top: 20px"></div>
    </el-card>

    <el-card style="margin-top: 20px">
      <template #header>
        <span>商品销售排行</span>
      </template>
      <el-table :data="rankingData" border stripe>
        <el-table-column type="index" label="排名" width="80" />
        <el-table-column prop="product_name" label="商品名称" />
        <el-table-column prop="sales" label="销量" />
        <el-table-column prop="amount" label="销售额">
          <template #default="{ row }">
            ¥{{ formatMoney(row.amount) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { getSalesStats, getProductRanking } from '@/api/statistics'
import { formatMoney } from '@/utils/format'

const chartRef = ref<HTMLElement>()
const dateRange = ref('today')
const salesData = ref({
  totalAmount: 0,
  totalOrders: 0,
  avgOrderAmount: 0,
})
const rankingData = ref([])
let chartInstance: echarts.ECharts | null = null

const loadData = async () => {
  try {
    const res = await getSalesStats({ date_range: dateRange.value })
    salesData.value = res.data
    initChart(res.data.chartData || [])
  } catch (error) {
    console.error('加载销售统计失败:', error)
  }
}

const loadRanking = async () => {
  try {
    const res = await getProductRanking({ date_range: dateRange.value })
    rankingData.value = res.data
  } catch (error) {
    console.error('加载商品排行失败:', error)
  }
}

const initChart = (data: any[]) => {
  if (!chartRef.value) return

  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }

  const option = {
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      type: 'category',
      data: data.map((item) => item.date),
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '销售额',
        type: 'line',
        data: data.map((item) => item.amount),
        smooth: true,
        itemStyle: {
          color: '#409eff',
        },
      },
    ],
  }

  chartInstance.setOption(option)
}

onMounted(() => {
  loadData()
  loadRanking()
  window.addEventListener('resize', () => {
    chartInstance?.resize()
  })
})

onUnmounted(() => {
  chartInstance?.dispose()
})
</script>

<style scoped lang="scss">
.sales-statistics-container {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stat-box {
    text-align: center;
    padding: 20px;
    background-color: #f5f7fa;
    border-radius: 8px;

    .stat-label {
      font-size: 14px;
      color: #999;
      margin-bottom: 10px;
    }

    .stat-value {
      font-size: 24px;
      font-weight: bold;
      color: #409eff;
    }
  }
}
</style>

