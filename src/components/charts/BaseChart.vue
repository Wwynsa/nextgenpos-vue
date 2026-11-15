<script setup lang="ts">
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { init, use, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

use([
  PieChart,
  LineChart,
  BarChart,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  CanvasRenderer,
])

const props = withDefaults(
  defineProps<{
    option: EChartsCoreOption
    loading?: boolean
    empty?: boolean
    error?: string
    height?: string
  }>(),
  {
    loading: false,
    empty: false,
    error: '',
    height: '360px',
  },
)

const emit = defineEmits<{
  retry: []
}>()

const chartRoot = ref<HTMLDivElement | null>(null)
let chart: ECharts | null = null
let resizeObserver: ResizeObserver | null = null

async function renderChart(): Promise<void> {
  await nextTick()
  if (!chart || props.error || props.empty) return
  chart.resize()
  chart.setOption(props.option, { notMerge: true })
}

function syncLoading(): void {
  if (!chart) return
  if (props.loading) {
    chart.showLoading('default', {
      text: '正在加载统计数据…',
      color: '#409eff',
      textColor: '#606266',
      maskColor: 'rgba(255, 255, 255, 0.82)',
    })
  } else {
    chart.hideLoading()
  }
}

onMounted(() => {
  if (!chartRoot.value) return
  chart = init(chartRoot.value)
  syncLoading()
  void renderChart()
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(chartRoot.value)
})

watch(
  () => props.option,
  () => void renderChart(),
  { deep: true, flush: 'post' },
)

watch(
  () => [props.loading, props.empty, props.error],
  () => {
    syncLoading()
    void renderChart()
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div class="base-chart" :style="{ height }">
    <div ref="chartRoot" v-show="!empty && !error" class="chart-canvas" :aria-busy="loading" />

    <el-alert
      v-if="error"
      class="chart-state"
      type="error"
      :closable="false"
      show-icon
      :title="error"
    >
      <el-button type="primary" link @click="emit('retry')">重新加载</el-button>
    </el-alert>

    <el-empty
      v-else-if="empty && !loading"
      class="chart-state"
      :image-size="90"
      description="当前筛选条件下暂无数据"
    />
  </div>
</template>

<style scoped>
.base-chart {
  position: relative;
  width: 100%;
  min-height: 260px;
}

.chart-canvas {
  width: 100%;
  height: 100%;
}

.chart-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
}
</style>
