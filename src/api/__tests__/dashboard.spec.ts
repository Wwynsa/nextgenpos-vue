import { describe, expect, it, vi } from 'vitest'

import { fetchCategorySales, fetchMonthlyCategoryQuantity, fetchYearlySales } from '@/api/dashboard'
import { get } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
}))

describe('api/dashboard：数据仪表盘接口', () => {
  it('按日期范围查询类别销售额', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await fetchCategorySales({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    })

    expect(get).toHaveBeenCalledWith('/dashboard/category-sales', {
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    })
  })

  it('按年度查询月度销售额', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await fetchYearlySales(2025)

    expect(get).toHaveBeenCalledWith('/dashboard/yearly-sales', { year: 2025 })
  })

  it('按月份查询类别销量', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await fetchMonthlyCategoryQuantity({ month: '2025-02' })

    expect(get).toHaveBeenCalledWith('/dashboard/monthly-category-quantity', {
      month: '2025-02',
    })
  })
})
