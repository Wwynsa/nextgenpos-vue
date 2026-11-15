import { mount } from '@vue/test-utils'
import { Refresh } from '@element-plus/icons-vue'
import ElementPlus from 'element-plus'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'

import { fetchCategorySales, fetchMonthlyCategoryQuantity, fetchYearlySales } from '@/api/dashboard'
import DashboardView from '@/views/DashboardView.vue'

vi.mock('@/api/dashboard', () => ({
  fetchCategorySales: vi.fn(),
  fetchYearlySales: vi.fn(),
  fetchMonthlyCategoryQuantity: vi.fn(),
}))

const BaseChartStub = defineComponent({
  name: 'BaseChart',
  props: {
    option: { type: Object, required: true },
    loading: Boolean,
    empty: Boolean,
    error: { type: String, default: '' },
    height: { type: String, default: '360px' },
  },
  template: '<div class="chart-stub" />',
})

async function flush(): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

describe('views/DashboardView：经营数据仪表盘', () => {
  beforeEach(() => {
    vi.mocked(fetchCategorySales).mockResolvedValue([
      { categoryId: 1, categoryName: '饮料', salesAmount: 20 },
    ])
    vi.mocked(fetchYearlySales).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => ({
        month: index + 1,
        salesAmount: index === 0 ? 20 : 0,
      })),
    )
    vi.mocked(fetchMonthlyCategoryQuantity).mockResolvedValue([
      { categoryId: 1, categoryName: '饮料', quantity: 3 },
    ])
  })

  it('加载三个报表并渲染三个通用图表容器', async () => {
    const wrapper = mount(DashboardView, {
      global: {
        plugins: [ElementPlus],
        stubs: { BaseChart: BaseChartStub, Refresh },
      },
    })
    await flush()

    expect(fetchCategorySales).toHaveBeenCalledTimes(1)
    expect(fetchYearlySales).toHaveBeenCalledTimes(1)
    expect(fetchMonthlyCategoryQuantity).toHaveBeenCalledTimes(1)
    expect(wrapper.findAllComponents(BaseChartStub)).toHaveLength(3)
    expect(wrapper.text()).toContain('商品类别销售额占比')
    expect(wrapper.text()).toContain('年度月度销售额趋势')
    expect(wrapper.text()).toContain('月度商品类别销量')
    expect(wrapper.text()).toContain('¥20.00')
    expect(wrapper.text()).toContain('3')
  })

  it('接口失败时把错误传给通用图表组件', async () => {
    vi.mocked(fetchCategorySales).mockRejectedValueOnce(new Error('类别统计失败'))

    const wrapper = mount(DashboardView, {
      global: {
        plugins: [ElementPlus],
        stubs: { BaseChart: BaseChartStub, Refresh },
      },
    })
    await flush()

    const charts = wrapper.findAllComponents(BaseChartStub)
    expect(charts[0].props('error')).toBe('类别统计失败')
  })
})
