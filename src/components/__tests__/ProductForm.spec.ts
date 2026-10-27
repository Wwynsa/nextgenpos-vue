import { mount, type VueWrapper } from '@vue/test-utils'
import ElementPlus, { ElInputNumber, ElSelect } from 'element-plus'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { fetchCategoryList } from '@/api/category'
import { createProduct, updateProduct } from '@/api/product'
import ProductForm from '@/components/ProductForm.vue'
import { useCategoryStore } from '@/stores/category'
import type { Category } from '@/types/category'
import type { Product } from '@/types/product'

// 组件依赖的两个接口模块都打桩：只验证“组件发出的请求对不对、父子通信对不对”
vi.mock('@/api/category', () => ({ fetchCategoryList: vi.fn() }))
vi.mock('@/api/product', () => ({ createProduct: vi.fn(), updateProduct: vi.fn() }))

const categories: Category[] = [
  {
    id: 1,
    code: 'BEV',
    name: '饮料',
    description: '瓶装水、碳酸饮料',
    sortOrder: 10,
    status: 1,
    createdAt: '2026-10-12T09:30:00',
    updatedAt: '2026-10-12T09:30:00',
  },
  {
    id: 5,
    code: 'HOM',
    name: '家居用品',
    description: null,
    sortOrder: 50,
    status: 0,
    createdAt: '2026-10-12T09:30:00',
    updatedAt: '2026-10-12T09:30:00',
  },
]

const existingProduct: Product = {
  id: 18,
  categoryId: 2,
  categoryName: '休闲零食',
  itemId: '2000000000177',
  name: '测试商品',
  description: '单测用的商品描述',
  mainImageUrl: '',
  price: 9.9,
  stock: 5,
  unit: '包',
  status: 1,
  createdAt: '2026-10-12T09:30:00',
  updatedAt: '2026-10-12T09:30:00',
}

/** 每次都用全新的 Pinia，避免上一个用例的 store 缓存影响断言 */
function mountForm(product: Product | null = null): {
  wrapper: VueWrapper
  testPinia: ReturnType<typeof createPinia>
} {
  const testPinia = createPinia()
  const wrapper = mount(ProductForm, {
    props: { modelValue: true, product },
    global: {
      plugins: [ElementPlus, testPinia],
    },
  })
  return { wrapper, testPinia }
}

/** 等 watch、异步请求和表单校验都跑完；delay 用来等 el-form-item 的错误提示（内部有 100ms 防抖） */
async function flush(delay = 0): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, delay))
  await nextTick()
}

/** 按可见文案找按钮（Element Plus 的按钮内部结构不适合用选择器直接定位） */
function findButton(wrapper: VueWrapper, label: string) {
  const button = wrapper.findAll('button').find((item) => item.text().includes(label))
  if (!button) {
    throw new Error(`弹窗里没有找到「${label}」按钮`)
  }
  return button
}

function itemIdInput(wrapper: VueWrapper) {
  return wrapper.find<HTMLInputElement>('input[placeholder="商品编码（唯一），如 2000000000015"]')
}

function nameInput(wrapper: VueWrapper) {
  return wrapper.find<HTMLInputElement>('input[placeholder="请输入商品名称"]')
}

describe('components/ProductForm：新增 / 修改商品的子组件', () => {
  beforeEach(() => {
    vi.mocked(fetchCategoryList).mockResolvedValue(categories)
    vi.mocked(createProduct).mockResolvedValue(99)
    vi.mocked(updateProduct).mockResolvedValue(undefined)
  })

  it('新增模式：父组件不传 product 时标题为“新增商品”，提交走 createProduct', async () => {
    const { wrapper } = mountForm(null)
    await flush()

    expect(wrapper.text()).toContain('新增商品')

    await itemIdInput(wrapper).setValue('2000000000999')
    await nameInput(wrapper).setValue('  新商品  ')
    await wrapper.findComponent(ElSelect).vm.$emit('update:modelValue', 1)
    const numberInputs = wrapper.findAllComponents(ElInputNumber)
    numberInputs[0].vm.$emit('update:modelValue', 12.5)
    numberInputs[1].vm.$emit('update:modelValue', 30)
    await wrapper.find('input[placeholder="如 瓶 / 盒 / kg"]').setValue('盒')
    await flush()

    await findButton(wrapper, '保存').trigger('click')
    await flush()

    expect(createProduct).toHaveBeenCalledTimes(1)
    expect(createProduct).toHaveBeenCalledWith({
      categoryId: 1,
      itemId: '2000000000999',
      name: '新商品',
      description: '',
      mainImageUrl: '',
      price: 12.5,
      stock: 30,
      unit: '盒',
      status: 1,
    })
    // 父子通信：emit('success') 通知父组件刷新，v-model 回传 false 关闭弹窗
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(updateProduct).not.toHaveBeenCalled()
  })

  it('修改模式：用 props 传入的商品预填表单，提交走 updateProduct', async () => {
    const { wrapper } = mountForm({ ...existingProduct })
    await flush()

    expect(wrapper.text()).toContain('修改商品')
    expect(itemIdInput(wrapper).element.value).toBe('2000000000177')
    expect(nameInput(wrapper).element.value).toBe('测试商品')

    await itemIdInput(wrapper).setValue('2000000000178')
    await findButton(wrapper, '保存').trigger('click')
    await flush()

    expect(updateProduct).toHaveBeenCalledTimes(1)
    expect(updateProduct).toHaveBeenCalledWith(18, {
      id: 18,
      categoryId: 2,
      itemId: '2000000000178',
      name: '测试商品',
      description: '单测用的商品描述',
      mainImageUrl: '',
      price: 9.9,
      stock: 5,
      unit: '包',
      status: 1,
    })
    expect(createProduct).not.toHaveBeenCalled()
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('必填校验不通过时不会发请求，并展示校验提示', async () => {
    const { wrapper } = mountForm(null)
    await flush()

    await findButton(wrapper, '保存').trigger('click')
    // el-form-item 的错误文案是 refDebounced(validateState, 100) 出来的，多等一会儿
    await flush(250)

    expect(createProduct).not.toHaveBeenCalled()
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.text()).toContain('请选择所属分类')
    expect(wrapper.text()).toContain('请输入商品编码')
    expect(wrapper.text()).toContain('请输入商品名称')
  })

  it('后端报错时保留弹窗、不通知父组件刷新', async () => {
    vi.mocked(createProduct).mockRejectedValueOnce(new Error('商品编码已存在: 2000000000999'))

    const { wrapper } = mountForm(null)
    await flush()

    await itemIdInput(wrapper).setValue('2000000000999')
    await nameInput(wrapper).setValue('新商品')
    await wrapper.findComponent(ElSelect).vm.$emit('update:modelValue', 1)
    await flush()

    await findButton(wrapper, '保存').trigger('click')
    await flush()

    expect(createProduct).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('点击取消会被 v-model 回传 false', async () => {
    const { wrapper } = mountForm(null)
    await flush()

    await findButton(wrapper, '取消').trigger('click')
    await flush()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(createProduct).not.toHaveBeenCalled()
  })

  it('分类下拉的选项来自 GET /api/categories，停用的分类会加后缀', async () => {
    const { wrapper, testPinia } = mountForm(null)
    await flush()

    const store = useCategoryStore(testPinia)

    expect(fetchCategoryList).toHaveBeenCalledTimes(1)
    expect(store.categories).toHaveLength(2)
    expect(store.categoryOptions).toEqual([
      { label: '饮料', value: 1 },
      { label: '家居用品（已停用）', value: 5 },
    ])
    expect(store.enabledCategoryOptions).toEqual([{ label: '饮料', value: 1 }])
    expect(wrapper.findComponent(ElSelect).props('placeholder')).toBe('请选择所属分类')
  })
})
