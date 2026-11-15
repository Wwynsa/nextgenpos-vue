<script setup lang="ts">
import type { EChartsCoreOption } from 'echarts/core'
import { computed, onMounted, reactive, ref } from 'vue'

import { fetchCategorySales, fetchMonthlyCategoryQuantity, fetchYearlySales } from '@/api/dashboard'
import BaseChart from '@/components/charts/BaseChart.vue'
import type { CategoryQuantityItem, CategorySalesItem, MonthlySalesItem } from '@/types/dashboard'
import { formatPrice } from '@/utils/format'

interface ChartState<T> {
  loading: boolean
  error: string
  data: T[]
}

function emptyState<T>(): ChartState<T> {
  return { loading: false, error: '', data: [] }
}

function toDateText(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const now = new Date()
const dateRange = ref<[string, string]>([
  toDateText(new Date(now.getFullYear(), now.getMonth(), 1)),
  toDateText(now),
])
const selectedYear = ref(now.getFullYear())
const selectedMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const categoryState = reactive<ChartState<CategorySalesItem>>(emptyState<CategorySalesItem>())
const yearlyState = reactive<ChartState<MonthlySalesItem>>(emptyState<MonthlySalesItem>())
const quantityState = reactive<ChartState<CategoryQuantityItem>>(emptyState<CategoryQuantityItem>())

const yearOptions = computed(() => {
  const current = new Date().getFullYear()
  return Array.from({ length: 6 }, (_, index) => current - index)
})

const categoryTotal = computed(() =>
  categoryState.data.reduce((total, item) => total + Number(item.salesAmount), 0),
)

const yearlyTotal = computed(() =>
  yearlyState.data.reduce((total, item) => total + Number(item.salesAmount), 0),
)

const categoryOption = computed<EChartsCoreOption>(() => ({
  color: ['#2f6f9f', '#4f9c78', '#e0a84f', '#b86b77', '#7c86c5', '#67a9b4'],
  tooltip: {
    trigger: 'item',
    formatter: '{b}<br/>{a}: ¥{c} ({d}%)',
  },
  legend: {
    type: 'scroll',
    bottom: 0,
  },
  series: [
    {
      name: '销售额',
      type: 'pie',
      radius: ['42%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 5,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        formatter: '{b}\n{d}%',
      },
      data: categoryState.data.map((item) => ({
        name: item.categoryName,
        value: Number(item.salesAmount),
      })),
    },
  ],
}))

const yearlyOption = computed<EChartsCoreOption>(() => ({
  color: ['#2f6f9f'],
  tooltip: {
    trigger: 'axis',
    valueFormatter: (value: unknown) => formatPrice(Number(value)),
  },
  grid: {
    left: 62,
    right: 24,
    top: 28,
    bottom: 42,
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: yearlyState.data.map((item) => `${item.month}月`),
  },
  yAxis: {
    type: 'value',
    axisLabel: {
      formatter: (value: number) => `¥${value}`,
    },
  },
  series: [
    {
      name: '销售额',
      type: 'line',
      smooth: true,
      symbolSize: 7,
      areaStyle: {
        opacity: 0.08,
      },
      data: yearlyState.data.map((item) => Number(item.salesAmount)),
    },
  ],
}))

const quantityOption = computed<EChartsCoreOption>(() => ({
  color: ['#4f9c78'],
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
  },
  grid: {
    left: 54,
    right: 24,
    top: 28,
    bottom: 72,
  },
  xAxis: {
    type: 'category',
    data: quantityState.data.map((item) => item.categoryName),
    axisLabel: {
      interval: 0,
      rotate: quantityState.data.length > 6 ? 25 : 0,
    },
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    name: '销量',
  },
  series: [
    {
      name: '销量',
      type: 'bar',
      barMaxWidth: 46,
      itemStyle: {
        borderRadius: [5, 5, 0, 0],
      },
      data: quantityState.data.map((item) => Number(item.quantity)),
    },
  ],
}))

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : '统计数据加载失败'
}

async function loadCategorySales(): Promise<void> {
  categoryState.loading = true
  categoryState.error = ''
  try {
    categoryState.data = await fetchCategorySales({
      startDate: dateRange.value[0],
      endDate: dateRange.value[1],
    })
  } catch (error) {
    categoryState.error = errorText(error)
  } finally {
    categoryState.loading = false
  }
}

async function loadYearlySales(): Promise<void> {
  yearlyState.loading = true
  yearlyState.error = ''
  try {
    yearlyState.data = await fetchYearlySales(selectedYear.value)
  } catch (error) {
    yearlyState.error = errorText(error)
  } finally {
    yearlyState.loading = false
  }
}

async function loadMonthlyQuantity(): Promise<void> {
  quantityState.loading = true
  quantityState.error = ''
  try {
    quantityState.data = await fetchMonthlyCategoryQuantity({
      month: selectedMonth.value,
    })
  } catch (error) {
    quantityState.error = errorText(error)
  } finally {
    quantityState.loading = false
  }
}

function refreshAll(): void {
  void Promise.all([loadCategorySales(), loadYearlySales(), loadMonthlyQuantity()])
}

onMounted(() => {
  refreshAll()
})
</script>

<template>
  <div class="dashboard-page">
    <header class="dashboard-header">
      <div>
        <h1>经营数据仪表盘</h1>
        <p>销售额与销量均按已支付订单统计，并按照实际支付时间归入统计周期。</p>
      </div>
      <el-button type="primary" plain @click="refreshAll">
        <el-icon><Refresh /></el-icon>
        刷新全部
      </el-button>
    </header>

    <section class="metric-grid">
      <div class="metric-card">
        <span>所选区间销售额</span>
        <strong>{{ formatPrice(categoryTotal) }}</strong>
      </div>
      <div class="metric-card">
        <span>{{ selectedYear }} 年销售额</span>
        <strong>{{ formatPrice(yearlyTotal) }}</strong>
      </div>
      <div class="metric-card">
        <span>{{ selectedMonth }} 商品件数</span>
        <strong>
          {{ quantityState.data.reduce((total, item) => total + item.quantity, 0) }}
        </strong>
      </div>
    </section>

    <el-card shadow="never" class="chart-card">
      <template #header>
        <div class="chart-header">
          <div>
            <h2>商品类别销售额占比</h2>
            <span>按商品类别汇总所选日期范围的销售额</span>
          </div>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :clearable="false"
            @change="loadCategorySales"
          />
        </div>
      </template>
      <BaseChart
        :option="categoryOption"
        :loading="categoryState.loading"
        :error="categoryState.error"
        :empty="categoryState.data.length === 0"
        height="390px"
        @retry="loadCategorySales"
      />
    </el-card>

    <el-card shadow="never" class="chart-card">
      <template #header>
        <div class="chart-header">
          <div>
            <h2>年度月度销售额趋势</h2>
            <span>折线图固定展示 1 至 12 月，未产生销售的月份为 0</span>
          </div>
          <el-select v-model="selectedYear" style="width: 130px" @change="loadYearlySales">
            <el-option
              v-for="year in yearOptions"
              :key="year"
              :label="`${year} 年`"
              :value="year"
            />
          </el-select>
        </div>
      </template>
      <BaseChart
        :option="yearlyOption"
        :loading="yearlyState.loading"
        :error="yearlyState.error"
        :empty="yearlyState.data.every((item) => Number(item.salesAmount) === 0)"
        @retry="loadYearlySales"
      />
    </el-card>

    <el-card shadow="never" class="chart-card">
      <template #header>
        <div class="chart-header">
          <div>
            <h2>月度商品类别销量</h2>
            <span>按实际支付月份统计各商品类别的销售件数</span>
          </div>
          <el-date-picker
            v-model="selectedMonth"
            type="month"
            value-format="YYYY-MM"
            placeholder="选择月份"
            :clearable="false"
            @change="loadMonthlyQuantity"
          />
        </div>
      </template>
      <BaseChart
        :option="quantityOption"
        :loading="quantityState.loading"
        :error="quantityState.error"
        :empty="quantityState.data.length === 0"
        @retry="loadMonthlyQuantity"
      />
    </el-card>
  </div>
</template>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dashboard-header,
.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.dashboard-header h1,
.chart-header h2 {
  margin: 0;
  color: #28323c;
}

.dashboard-header h1 {
  font-size: 24px;
}

.dashboard-header p,
.chart-header span {
  margin: 6px 0 0;
  color: #78828c;
  font-size: 13px;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px 22px;
  background: linear-gradient(135deg, #f7fafc, #edf4f8);
  border: 1px solid #dce7ee;
  border-radius: 10px;
}

.metric-card span {
  color: #65717c;
  font-size: 13px;
}

.metric-card strong {
  color: #234f6d;
  font-size: 28px;
}

.chart-card {
  border-radius: 10px;
}

.chart-card :deep(.el-card__header) {
  padding: 18px 22px;
}

@media (max-width: 900px) {
  .dashboard-header,
  .chart-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .metric-grid {
    grid-template-columns: 1fr;
  }
}
</style>
