import { mount } from '@vue/test-utils'
import ElementPlus, { ElInputNumber, ElMessageBox } from 'element-plus'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import {
  confirmMobilePayment,
  getPricingOptions,
  makePayment,
  startMobilePayment,
} from '@/api/sale'
import SalePayDialog from '@/components/sale/SalePayDialog.vue'
import type { SaleDetail } from '@/types/sale'

vi.mock('@/api/sale', () => ({
  makePayment: vi.fn(),
  startMobilePayment: vi.fn(),
  confirmMobilePayment: vi.fn(),
  getPricingOptions: vi.fn(),
}))

const pricingOptions = [
  {
    strategyCode: 'ORIGINAL',
    strategyName: '不使用优惠',
    originalAmount: 24.68,
    discountAmount: 0,
    finalAmount: 24.68,
    detail: '按商品原价结算',
  },
  {
    strategyCode: 'BEST_PRICE',
    strategyName: '二选一最低应付',
    originalAmount: 24.68,
    discountAmount: 2.47,
    finalAmount: 22.21,
    detail: '自动选择 9 折优惠',
  },
]

const paid: SaleDetail = {
  saleId: 8,
  saleNo: 'S20261103190000123456',
  status: 'PAID',
  originalAmount: 24.68,
  totalAmount: 22.21,
  pricingStrategyCode: 'BEST_PRICE',
  pricingStrategyName: '二选一最低应付',
  discountAmount: 2.47,
  discountedAmount: 22.21,
  finalPaymentAmount: 22.21,
  createdAt: '2026-11-03T19:00:00',
  canAcceptItems: false,
  canEnd: false,
  canPay: false,
  items: [],
  payment: {
    method: 'CASH',
    paymentOrderNo: 'CASH-S20261103190000123456',
    channelTradeNo: null,
    amount: 22.21,
    cashTendered: 50,
    changeAmount: 27.79,
    paidAt: '2026-11-03T19:10:00',
  },
}

async function flush(): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

function mountDialog() {
  return mount(SalePayDialog, {
    props: {
      modelValue: true,
      saleId: 8,
      saleNo: paid.saleNo,
      totalAmount: 24.68,
    },
    global: {
      plugins: [ElementPlus],
    },
  })
}

function findButton(wrapper: ReturnType<typeof mount>, label: string) {
  const button = wrapper.findAll('button').find((item) => item.text().includes(label))
  if (!button) throw new Error(`未找到按钮：${label}`)
  return button
}

describe('components/SalePayDialog：复用现金收款弹窗', () => {
  beforeEach(() => {
    vi.mocked(makePayment).mockReset()
    vi.mocked(startMobilePayment).mockReset()
    vi.mocked(confirmMobilePayment).mockReset()
    vi.mocked(getPricingOptions).mockReset()
    vi.mocked(getPricingOptions).mockResolvedValue(pricingOptions)
    vi.spyOn(ElMessageBox, 'alert').mockResolvedValue('confirm' as never)
  })

  it('输入足额现金后调用统一 makePayment 并返回支付结果', async () => {
    vi.mocked(makePayment).mockResolvedValueOnce(paid)
    const wrapper = mountDialog()
    await flush()

    expect(wrapper.text()).toContain('¥24.68')
    expect(findButton(wrapper, '确认收款').attributes('disabled')).toBeDefined()

    wrapper.findComponent(ElInputNumber).vm.$emit('update:modelValue', 50)
    await flush()
    await findButton(wrapper, '确认收款').trigger('click')
    await flush()

    expect(makePayment).toHaveBeenCalledWith(8, {
      method: 'CASH',
      cashTendered: 50,
      pricingStrategyCode: 'BEST_PRICE',
    })
    expect(wrapper.emitted('paid')?.[0]).toEqual([paid])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('支付失败时不向父组件发送成功事件', async () => {
    vi.mocked(makePayment).mockRejectedValueOnce(new Error('库存不足'))
    const wrapper = mountDialog()
    await flush()

    wrapper.findComponent(ElInputNumber).vm.$emit('update:modelValue', 50)
    await flush()
    await findButton(wrapper, '确认收款').trigger('click')
    await flush()

    expect(wrapper.emitted('paid')).toBeUndefined()
    expect(wrapper.text()).toContain('实收现金')
  })

  it('支付宝先创建支付订单，确认后才发送支付成功事件', async () => {
    vi.mocked(startMobilePayment).mockResolvedValueOnce({
      saleId: 8,
      saleNo: paid.saleNo,
      method: 'ALIPAY',
      state: 'PENDING',
      paymentOrderNo: paid.saleNo,
      qrCode: null,
      paymentUrl: 'https://sandbox.alipay.example/cashier',
      amount: 24.68,
      message: '请使用支付宝沙箱扫码',
    })
    const alipayPaid: SaleDetail = {
      ...paid,
      payment: {
        ...paid.payment!,
        method: 'ALIPAY',
        paymentOrderNo: paid.saleNo,
        channelTradeNo: '2026ALI-SANDBOX-001',
      },
    }
    vi.mocked(confirmMobilePayment).mockResolvedValueOnce(alipayPaid)
    const wrapper = mountDialog()
    await flush()

    await findButton(wrapper, '支付宝').trigger('click')
    await flush()
    await findButton(wrapper, '创建支付宝支付订单').trigger('click')
    await flush()

    expect(startMobilePayment).toHaveBeenCalledWith(8, {
      method: 'ALIPAY',
      pricingStrategyCode: 'BEST_PRICE',
    })
    expect(wrapper.text()).toContain('等待渠道确认')
    expect(wrapper.text()).toContain(paid.saleNo)
    expect(wrapper.text()).toContain('打开支付宝沙箱收银台')

    await findButton(wrapper, '我已完成支付').trigger('click')
    await flush()

    expect(confirmMobilePayment).toHaveBeenCalledWith(8, {
      method: 'ALIPAY',
      pricingStrategyCode: 'BEST_PRICE',
    })
    expect(wrapper.emitted('paid')?.[0]).toEqual([alipayPaid])
  })

  it('收银员可以改为不使用优惠并按原价支付', async () => {
    vi.mocked(makePayment).mockResolvedValueOnce({
      ...paid,
      totalAmount: 24.68,
      pricingStrategyCode: 'ORIGINAL',
      pricingStrategyName: '不使用优惠',
      discountAmount: 0,
      discountedAmount: 24.68,
      finalPaymentAmount: 24.68,
    })
    const wrapper = mountDialog()
    await flush()

    await findButton(wrapper, '不使用优惠').trigger('click')
    wrapper.findComponent(ElInputNumber).vm.$emit('update:modelValue', 50)
    await flush()
    await findButton(wrapper, '确认收款').trigger('click')
    await flush()

    expect(makePayment).toHaveBeenCalledWith(8, {
      method: 'CASH',
      cashTendered: 50,
      pricingStrategyCode: 'ORIGINAL',
    })
  })
})
