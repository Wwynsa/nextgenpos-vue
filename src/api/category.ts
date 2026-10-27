import type { Category, CategoryFormData, CategoryQuery } from '@/types/category'
import { del, get, post, put } from '@/utils/request'

/**
 * 查询分类列表。
 * GET /api/categories?code=&name=&status=
 * 后端没有分页，直接返回全量（按 sort_order ASC, id ASC 排序）。
 */
export function fetchCategoryList(params: CategoryQuery = {}): Promise<Category[]> {
  return get<Category[]>('/categories', params)
}

/** 查询分类详情。GET /api/categories/{id} */
export function fetchCategoryById(id: number): Promise<Category> {
  return get<Category>(`/categories/${id}`)
}

/** 新增分类。POST /api/categories，返回新分类主键 */
export function createCategory(data: CategoryFormData): Promise<number> {
  return post<number>('/categories', data)
}

/** 修改分类。PUT /api/categories/{id}，后端带 @Valid，需要提交完整的 CategoryDTO */
export function updateCategory(id: number, data: CategoryFormData): Promise<void> {
  return put<void>(`/categories/${id}`, data)
}

/** 删除分类。DELETE /api/categories/{id}，分类下存在商品时后端会返回 400 */
export function deleteCategory(id: number): Promise<void> {
  return del<void>(`/categories/${id}`)
}
