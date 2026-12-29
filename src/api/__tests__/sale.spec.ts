import { describe, expect, it, vi } from 'vitest'

import {
  endSale,
  enterItem,
  confirmMobilePayment,
  getPricingOptions,
  getSale,
  getUnpaidSales,
  makeNewSale,
  makePayment,
  startMobilePayment,
} from '@/api/sale'
import type { SaleDetail, SalePage } from '@/types/sale'
import { get, post } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
}))

const sale: SaleDetail = {
  saleId: 8,
  saleNo: 'S20261103190000123456',
  status: 'PENDING',
  originalAmount: 24.68,
  totalAmount: 24.68,
  pricingStrategyCode: 'ORIGINAL',
  pricingStrategyName: '不使用优惠',
  discountAmount: 0,
  discountedAmount: 24.68,
  finalPaymentAmount: 24.68,
  createdAt: '2026-11-03T19:00:00',
  canAcceptItems: true,
  canEnd: true,
  canPay: false,
  items: [
    {
      itemId: 1,
      productId: 1,
      productName: '测试商品',
      price: 12.34,
      quantity: 2,
      subtotal: 24.68,
    },
  ],
  payment: null,
}

const page: SalePage = {
  list: [
    {
      saleId: 8,
      saleNo: sale.saleNo,
      status: 'PENDING',
      createdAt: sale.createdAt,
      itemCount: 2,
      itemSummary: '测试商品',
      totalAmount: 24.68,
    },
  ],
  total: 1,
  pageNum: 1,
  pageSize: 10,
}

describe('api/sale：四个系统事件与挂单接口', () => {
  it('makeNewSale：POST /sales', async () => {
    vi.mocked(post).mockResolvedValueOnce(sale)

    await makeNewSale()

    expect(post).toHaveBeenCalledWith('/sales')
  })

  it('enterItem：POST /sales/{id}/items', async () => {
    vi.mocked(post).mockResolvedValueOnce(sale)
    const request = { productId: 1, quantity: 2 }

    await enterItem(8, request)

    expect(post).toHaveBeenCalledWith('/sales/8/items', request)
  })

  it('endSale：POST /sales/{id}/end', async () => {
    vi.mocked(post).mockResolvedValueOnce(sale)

    await endSale(8)

    expect(post).toHaveBeenCalledWith('/sales/8/end')
  })

  it('makePayment：POST /sales/{id}/payment', async () => {
    vi.mocked(post).mockResolvedValueOnce({ ...sale, status: 'PAID' })
    const request = {
      method: 'CASH' as const,
      cashTendered: 50,
      pricingStrategyCode: 'BEST_PRICE',
    }

    await makePayment(8, request)

    expect(post).toHaveBeenCalledWith('/sales/8/payment', request)
  })

  it('startMobilePayment：POST /sales/{id}/payment/mobile', async () => {
    vi.mocked(post).mockResolvedValueOnce({})
    const request = { method: 'ALIPAY' as const, pricingStrategyCode: 'BEST_PRICE' }

    await startMobilePayment(8, request)

    expect(post).toHaveBeenCalledWith('/sales/8/payment/mobile', request)
  })

  it('confirmMobilePayment：POST /sales/{id}/payment/mobile/confirm', async () => {
    vi.mocked(post).mockResolvedValueOnce({ ...sale, status: 'PAID' })
    const request = { method: 'WECHAT' as const, pricingStrategyCode: 'BEST_PRICE' }

    await confirmMobilePayment(8, request)

    expect(post).toHaveBeenCalledWith('/sales/8/payment/mobile/confirm', request)
  })

  it('getPricingOptions：GET /sales/{id}/pricing-options', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await getPricingOptions(8)

    expect(get).toHaveBeenCalledWith('/sales/8/pricing-options')
  })

  it('getUnpaidSales：GET /sales/unpaid', async () => {
    vi.mocked(get).mockResolvedValueOnce(page)
    const query = { status: 'PENDING' as const, keyword: '测试', pageNum: 1, pageSize: 10 }

    await getUnpaidSales(query)

    expect(get).toHaveBeenCalledWith('/sales/unpaid', query)
  })

  it('getSale：GET /sales/{id}', async () => {
    vi.mocked(get).mockResolvedValueOnce(sale)

    await getSale(8)

    expect(get).toHaveBeenCalledWith('/sales/8')
  })
})
