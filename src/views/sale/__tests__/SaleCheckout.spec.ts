import { mount } from '@vue/test-utils'
import { Plus } from '@element-plus/icons-vue'
import ElementPlus, { ElSelect } from 'element-plus'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { endSale, enterItem, getSale, makeNewSale } from '@/api/sale'
import { fetchProductPage } from '@/api/product'
import SalePayDialog from '@/components/sale/SalePayDialog.vue'
import SaleCheckout from '@/views/sale/SaleCheckout.vue'
import type { Product } from '@/types/product'
import type { SaleDetail } from '@/types/sale'

const routeQuery: { saleId?: string } = {}
const router = {
  replace: vi.fn().mockResolvedValue(undefined),
  push: vi.fn().mockResolvedValue(undefined),
}

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery }),
  useRouter: () => router,
}))
vi.mock('@/api/sale', () => ({
  makeNewSale: vi.fn(),
  enterItem: vi.fn(),
  endSale: vi.fn(),
  getSale: vi.fn(),
  getPricingOptions: vi.fn(),
}))
vi.mock('@/api/product', () => ({ fetchProductPage: vi.fn() }))

const product: Product = {
  id: 1,
  categoryId: 1,
  categoryName: '饮料',
  itemId: 'TEST-001',
  name: '测试饮料',
  description: null,
  mainImageUrl: null,
  price: 12.34,
  stock: 10,
  unit: '瓶',
  status: 1,
  createdAt: '2026-11-03T18:00:00',
  updatedAt: '2026-11-03T18:00:00',
}

const pending: SaleDetail = {
  saleId: 8,
  saleNo: 'S20261103190000123456',
  status: 'PENDING',
  originalAmount: 0,
  totalAmount: 0,
  pricingStrategyCode: 'ORIGINAL',
  pricingStrategyName: '不使用优惠',
  discountAmount: 0,
  discountedAmount: 0,
  finalPaymentAmount: 0,
  createdAt: '2026-11-03T19:00:00',
  canAcceptItems: true,
  canEnd: false,
  canPay: false,
  items: [],
  payment: null,
}

const ended: SaleDetail = {
  ...pending,
  status: 'ENDED',
  originalAmount: 12.34,
  totalAmount: 12.34,
  discountedAmount: 12.34,
  finalPaymentAmount: 12.34,
  canAcceptItems: false,
  canEnd: false,
  canPay: true,
  items: [
    {
      itemId: 1,
      productId: 1,
      productName: '测试饮料',
      price: 12.34,
      quantity: 1,
      subtotal: 12.34,
    },
  ],
}

const pendingWithItem: SaleDetail = {
  ...pending,
  originalAmount: 12.34,
  totalAmount: 12.34,
  discountedAmount: 12.34,
  finalPaymentAmount: 12.34,
  canEnd: true,
  items: ended.items,
}

async function flush(): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

function findButton(wrapper: ReturnType<typeof mount>, label: string) {
  return wrapper.findAll('button').find((item) => item.text().includes(label))
}

describe('views/SaleCheckout：流程式收银与挂单恢复', () => {
  beforeEach(() => {
    routeQuery.saleId = undefined
    router.replace.mockClear()
    router.push.mockClear()
    vi.mocked(fetchProductPage).mockResolvedValue({
      list: [product],
      total: 1,
      pageNum: 1,
      pageSize: 100,
    })
    vi.mocked(makeNewSale).mockResolvedValue(pending)
    vi.mocked(enterItem).mockResolvedValue(pendingWithItem)
    vi.mocked(endSale).mockResolvedValue(ended)
    vi.mocked(getSale).mockResolvedValue(ended)
  })

  it('新开单、选商品、结束订单后显示挂单与收款入口', async () => {
    const wrapper = mount(SaleCheckout, {
      global: { plugins: [ElementPlus], components: { Plus } },
    })
    await flush()

    await findButton(wrapper, '新开一单')?.trigger('click')
    await flush()
    expect(makeNewSale).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain(pending.saleNo)

    wrapper.findComponent(ElSelect).vm.$emit('update:modelValue', product.id)
    await flush()
    await findButton(wrapper, '加入清单')?.trigger('click')
    await flush()

    expect(enterItem).toHaveBeenCalledWith(8, { productId: 1, quantity: 1 })
    expect(findButton(wrapper, '结束订单')).toBeDefined()
    await findButton(wrapper, '结束订单')?.trigger('click')
    await flush()

    expect(endSale).toHaveBeenCalledWith(8)
    expect(findButton(wrapper, '挂单')).toBeDefined()
    expect(findButton(wrapper, '收款')).toBeDefined()
  })

  it('恢复 ENDED 挂单时复用同一个 SalePayDialog', async () => {
    routeQuery.saleId = '8'
    const wrapper = mount(SaleCheckout, {
      global: { plugins: [ElementPlus], components: { Plus } },
    })
    await flush()

    expect(getSale).toHaveBeenCalledWith(8)
    expect(wrapper.text()).toContain('待支付')
    await findButton(wrapper, '收款')?.trigger('click')
    await flush()

    const payDialog = wrapper.findComponent(SalePayDialog)
    expect(payDialog.exists()).toBe(true)
    expect(payDialog.props()).toMatchObject({
      saleId: 8,
      totalAmount: 12.34,
    })
  })
})
