import { mount } from '@vue/test-utils'
import { Search } from '@element-plus/icons-vue'
import ElementPlus, { ElInputNumber, ElMessageBox } from 'element-plus'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { createSaleReturn, fetchReturnablePaidSales, fetchReturnableSale } from '@/api/saleReturn'
import SaleReturnView from '@/views/sale/SaleReturnView.vue'

vi.mock('@/api/saleReturn', () => ({
  createSaleReturn: vi.fn(),
  fetchReturnablePaidSales: vi.fn(),
  fetchReturnableSale: vi.fn(),
}))

async function flush(): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

function findButton(wrapper: ReturnType<typeof mount>, label: string) {
  const button = wrapper.findAll('button').find((item) => item.text().includes(label))
  if (!button) throw new Error(`未找到按钮：${label}`)
  return button
}

describe('views/SaleReturnView：退货与退款', () => {
  beforeEach(() => {
    vi.mocked(fetchReturnablePaidSales).mockResolvedValue({
      list: [
        {
          saleId: 9,
          saleNo: 'S202611150001',
          totalAmount: 24.68,
          createdAt: '2026-11-15T10:00:00',
          returnableQuantity: 2,
        },
      ],
      total: 1,
      pageNum: 1,
      pageSize: 10,
    })
    vi.mocked(fetchReturnableSale).mockResolvedValue({
      saleId: 9,
      saleNo: 'S202611150001',
      totalAmount: 24.68,
      createdAt: '2026-11-15T10:00:00',
      items: [
        {
          saleItemId: 3,
          productId: 1,
          productName: '测试商品',
          price: 12.34,
          purchasedQuantity: 2,
          returnedQuantity: 0,
          returnableQuantity: 2,
        },
      ],
    })
    vi.mocked(createSaleReturn).mockResolvedValue({
      returnId: 5,
      returnNo: 'R202611150001',
      saleId: 9,
      saleNo: 'S202611150001',
      reason: '顾客退货',
      refundAmount: 12.34,
      refundMethod: 'CASH',
      refundedAt: '2026-11-15T11:00:00',
      items: [
        {
          saleItemId: 3,
          productId: 1,
          productName: '测试商品',
          price: 12.34,
          quantity: 1,
          refundSubtotal: 12.34,
        },
      ],
    })
    vi.spyOn(ElMessageBox, 'alert').mockResolvedValue('confirm' as never)
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  it('选择订单、填写退货数量与原因后提交统一退货接口', async () => {
    const wrapper = mount(SaleReturnView, {
      global: {
        plugins: [ElementPlus],
        stubs: { Search },
        mocks: { $router: { push: vi.fn() } },
      },
    })
    await flush()

    expect(wrapper.text()).toContain('S202611150001')
    await findButton(wrapper, '办理退货').trigger('click')
    await flush()

    expect(fetchReturnableSale).toHaveBeenCalledWith(9)
    expect(wrapper.text()).toContain('测试商品')

    const quantityInput = wrapper.findComponent(ElInputNumber)
    quantityInput.vm.$emit('update:modelValue', 1)
    await wrapper.find('textarea[placeholder="请填写顾客退货原因"]').setValue('顾客退货')
    await flush()

    await findButton(wrapper, '确认退货并退款').trigger('click')
    await flush()

    expect(createSaleReturn).toHaveBeenCalledWith({
      saleId: 9,
      reason: '顾客退货',
      items: [{ saleItemId: 3, quantity: 1 }],
    })
    expect(ElMessageBox.alert).toHaveBeenCalled()
  })
})
