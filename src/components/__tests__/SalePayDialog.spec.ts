import { mount } from '@vue/test-utils'
import ElementPlus, { ElInputNumber, ElMessageBox } from 'element-plus'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { makePayment } from '@/api/sale'
import SalePayDialog from '@/components/sale/SalePayDialog.vue'
import type { SaleDetail } from '@/types/sale'

vi.mock('@/api/sale', () => ({ makePayment: vi.fn() }))

const paid: SaleDetail = {
  saleId: 8,
  saleNo: 'S20261103190000123456',
  status: 'PAID',
  totalAmount: 24.68,
  createdAt: '2026-11-03T19:00:00',
  canAcceptItems: false,
  canEnd: false,
  canPay: false,
  items: [],
  payment: {
    method: 'CASH',
    amount: 24.68,
    cashTendered: 50,
    changeAmount: 25.32,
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

    expect(makePayment).toHaveBeenCalledWith(8, { cashTendered: 50 })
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
})
