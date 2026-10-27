import { describe, expect, it, vi } from 'vitest'

import {
  createProduct,
  deleteProduct,
  fetchProductById,
  fetchProductByItemId,
  fetchProductPage,
  updateProduct,
} from '@/api/product'
import type { PageResult } from '@/types/common'
import type { Product, ProductDTO } from '@/types/product'
import { del, get, post, put } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}))

const product: Product = {
  id: 18,
  categoryId: 2,
  categoryName: '休闲零食',
  itemId: '2000000000177',
  name: '测试商品',
  description: null,
  mainImageUrl: null,
  price: 9.9,
  stock: 5,
  unit: '包',
  status: 1,
  createdAt: '2026-10-12T09:30:00',
  updatedAt: '2026-10-12T09:30:00',
}

const dto: ProductDTO = {
  categoryId: 2,
  itemId: '2000000000177',
  name: '测试商品',
  description: '',
  mainImageUrl: '',
  price: 9.9,
  stock: 5,
  unit: '包',
  status: 1,
}

describe('api/product：商品接口封装', () => {
  it('分页查询：GET /products，分页与筛选条件一起带上', async () => {
    const page: PageResult<Product> = { list: [product], total: 1, pageNum: 2, pageSize: 5 }
    vi.mocked(get).mockResolvedValueOnce(page)

    const result = await fetchProductPage({
      name: '饮料',
      categoryId: 1,
      status: 1,
      pageNum: 2,
      pageSize: 5,
    })

    expect(result.total).toBe(1)
    expect(get).toHaveBeenCalledWith('/products', {
      name: '饮料',
      categoryId: 1,
      status: 1,
      pageNum: 2,
      pageSize: 5,
    })
  })

  it('分页查询：不传条件时使用后端默认值', async () => {
    vi.mocked(get).mockResolvedValueOnce({ list: [], total: 0, pageNum: 1, pageSize: 10 })

    await fetchProductPage()

    expect(get).toHaveBeenCalledWith('/products', {})
  })

  it('详情查询：GET /products/{id}', async () => {
    vi.mocked(get).mockResolvedValueOnce(product)

    const result = await fetchProductById(18)

    expect(result.categoryName).toBe('休闲零食')
    expect(get).toHaveBeenCalledWith('/products/18')
  })

  it('按 itemId 查询：命中时返回第一条', async () => {
    vi.mocked(get).mockResolvedValueOnce({
      list: [product],
      total: 1,
      pageNum: 1,
      pageSize: 10,
    })

    const result = await fetchProductByItemId('2000000000177')

    expect(result?.itemId).toBe('2000000000177')
    expect(get).toHaveBeenCalledWith('/products', {
      itemId: '2000000000177',
      pageNum: 1,
      pageSize: 10,
    })
  })

  it('按 itemId 查询：未命中时返回 null', async () => {
    vi.mocked(get).mockResolvedValueOnce({ list: [], total: 0, pageNum: 1, pageSize: 10 })

    const result = await fetchProductByItemId('not-exists')

    expect(result).toBeNull()
  })

  it('新增：POST /products', async () => {
    vi.mocked(post).mockResolvedValueOnce(18)

    const id = await createProduct(dto)

    expect(id).toBe(18)
    expect(post).toHaveBeenCalledWith('/products', dto)
  })

  it('修改：PUT /products/{id}', async () => {
    vi.mocked(put).mockResolvedValueOnce(undefined)

    await updateProduct(18, dto)

    expect(put).toHaveBeenCalledWith('/products/18', dto)
  })

  it('删除：DELETE /products/{id}', async () => {
    vi.mocked(del).mockResolvedValueOnce(undefined)

    await deleteProduct(18)

    expect(del).toHaveBeenCalledWith('/products/18')
  })
})
