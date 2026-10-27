import { describe, expect, it, vi } from 'vitest'

import {
  createCategory,
  deleteCategory,
  fetchCategoryById,
  fetchCategoryList,
  updateCategory,
} from '@/api/category'
import type { CategoryFormData } from '@/types/category'
import { del, get, post, put } from '@/utils/request'

// 只验证 api 层发出的请求是否正确，不关心 axios 具体怎么发
vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}))

const form: CategoryFormData = {
  code: 'TEST',
  name: '测试分类',
  description: '单测用',
  sortOrder: 90,
  status: 1,
}

describe('api/category：分类接口封装', () => {
  it('查询列表：GET /categories，筛选条件原样透传', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await fetchCategoryList({ name: '饮料', status: 1 })

    expect(get).toHaveBeenCalledWith('/categories', { name: '饮料', status: 1 })
  })

  it('查询列表：不传条件时也返回全量', async () => {
    vi.mocked(get).mockResolvedValueOnce([])

    await fetchCategoryList()

    expect(get).toHaveBeenCalledWith('/categories', {})
  })

  it('查询详情：GET /categories/{id}', async () => {
    vi.mocked(get).mockResolvedValueOnce(null)

    await fetchCategoryById(3)

    expect(get).toHaveBeenCalledWith('/categories/3')
  })

  it('新增：POST /categories，返回新主键', async () => {
    vi.mocked(post).mockResolvedValueOnce(6)

    const id = await createCategory(form)

    expect(id).toBe(6)
    expect(post).toHaveBeenCalledWith('/categories', form)
  })

  it('修改：PUT /categories/{id}', async () => {
    vi.mocked(put).mockResolvedValueOnce(undefined)

    await updateCategory(6, form)

    expect(put).toHaveBeenCalledWith('/categories/6', form)
  })

  it('删除：DELETE /categories/{id}', async () => {
    vi.mocked(del).mockResolvedValueOnce(undefined)

    await deleteCategory(6)

    expect(del).toHaveBeenCalledWith('/categories/6')
  })
})
