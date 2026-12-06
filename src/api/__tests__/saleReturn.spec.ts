import { describe, expect, it, vi } from 'vitest'

import { createSaleReturn, fetchReturnablePaidSales, fetchReturnableSale } from '@/api/saleReturn'
import { get, post } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
}))

describe('api/saleReturn：退货与退款接口', () => {
  it('查询仍有可退商品的已支付订单', async () => {
    vi.mocked(get).mockResolvedValueOnce({
      list: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
    })

    await fetchReturnablePaidSales('S001', 1, 10)

    expect(get).toHaveBeenCalledWith('/returns/paid-sales', {
      keyword: 'S001',
      pageNum: 1,
      pageSize: 10,
    })
  })

  it('查询销售单可退明细', async () => {
    vi.mocked(get).mockResolvedValueOnce({
      saleId: 9,
      saleNo: 'S009',
      totalAmount: 20,
      createdAt: '2026-11-15T10:00:00',
      items: [],
    })

    await fetchReturnableSale(9)

    expect(get).toHaveBeenCalledWith('/returns/sales/9/returnable')
  })

  it('创建退货并生成退款记录', async () => {
    vi.mocked(post).mockResolvedValueOnce({})
    const request = {
      saleId: 9,
      reason: '顾客退货',
      items: [{ saleItemId: 3, quantity: 1 }],
    }

    await createSaleReturn(request)

    expect(post).toHaveBeenCalledWith('/returns', request)
  })
})
