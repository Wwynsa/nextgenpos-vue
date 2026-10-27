import type { PageResult } from '@/types/common'
import type { Product, ProductDTO, ProductQuery } from '@/types/product'
import { del, get, post, put } from '@/utils/request'

/**
 * 商品分页 / 条件查询。
 * GET /api/products?categoryId=&itemId=&name=&status=&pageNum=&pageSize=
 * 返回 { list, total, pageNum, pageSize }。
 */
export function fetchProductPage(query: ProductQuery = {}): Promise<PageResult<Product>> {
  return get<PageResult<Product>>('/products', query)
}

/** 查询商品详情（含 categoryName）。GET /api/products/{id} */
export function fetchProductById(id: number): Promise<Product> {
  return get<Product>(`/products/${id}`)
}

/**
 * 根据 itemId 精确查询商品。
 * 复用分页接口的 itemId 精确匹配条件（后端 ProductQuery.itemId），
 * 命中时返回第一条，未命中返回 null。
 */
export function fetchProductByItemId(itemId: string): Promise<Product | null> {
  return get<PageResult<Product>>('/products', { itemId, pageNum: 1, pageSize: 10 }).then(
    (page) => page.list[0] ?? null,
  )
}

/** 新增商品。POST /api/products，返回新商品主键 */
export function createProduct(data: ProductDTO): Promise<number> {
  return post<number>('/products', data)
}

/** 修改商品。PUT /api/products/{id}，后端带 @Valid，需要提交完整的 ProductDTO */
export function updateProduct(id: number, data: ProductDTO): Promise<void> {
  return put<void>(`/products/${id}`, data)
}

/** 删除商品。DELETE /api/products/{id} */
export function deleteProduct(id: number): Promise<void> {
  return del<void>(`/products/${id}`)
}
