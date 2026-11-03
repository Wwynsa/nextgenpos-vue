import { describe, expect, it, vi } from 'vitest'

import { createSale, getSale } from '@/api/sale'
import type { CreateSaleRequest, SaleDetail } from '@/types/sale'
import { get, post } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
}))

const request: CreateSaleRequest = {
  items: [
    { productId: 1, quantity: 2 },
    { productId: 2, quantity: 1 },
  ],
  cashTendered: 100,
}

const sale: SaleDetail = {
  saleId: 8,
  saleNo: 'S20261027210000000ABCDEF',
  status: 'PAID',
  totalAmount: 27.18,
  cashTendered: 100,
  changeAmount: 72.82,
  paymentMethod: 'CASH',
  createdAt: '2026-10-27T21:00:00',
  items: [
    {
      productId: 1,
      productName: '测试商品',
      price: 12.34,
      quantity: 2,
      subtotal: 24.68,
    },
  ],
}

describe('api/sale：现金收银接口封装', () => {
  it('创建销售：POST /sales', async () => {
    vi.mocked(post).mockResolvedValueOnce(sale)

    const result = await createSale(request)

    expect(result.changeAmount).toBe(72.82)
    expect(post).toHaveBeenCalledWith('/sales', request)
  })

  it('查询销售：GET /sales/{id}', async () => {
    vi.mocked(get).mockResolvedValueOnce(sale)

    const result = await getSale(8)

    expect(result.saleNo).toBe('S20261027210000000ABCDEF')
    expect(get).toHaveBeenCalledWith('/sales/8')
  })
})
