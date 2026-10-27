import type { PageQuery, StatusValue } from './common'

/**
 * 商品，对应后端 `cn.edu.scau.mis.dto.ProductVO`
 * （列表 `GET /api/products` 与详情 `GET /api/products/{id}` 都返回这个结构，
 * 比实体多一个 categoryName）。
 */
export interface Product {
  id: number
  categoryId: number
  categoryName: string | null
  /** 商品编码，数据库是 VARCHAR(64)，务必按字符串处理 */
  itemId: string
  name: string
  description: string | null
  mainImageUrl: string | null
  price: number
  stock: number
  unit: string | null
  status: StatusValue
  createdAt: string
  updatedAt: string
}

/**
 * 商品表单的绑定模型。
 * categoryId 允许为 null（用户还没在下拉框里选），提交前由表单校验兜住，
 * 再通过 `toProductDTO` 转成后端要求的 ProductDTO。
 */
export interface ProductFormData {
  id?: number
  categoryId: number | null
  itemId: string
  name: string
  description: string
  mainImageUrl: string
  price: number
  stock: number
  unit: string
  status: StatusValue
}

/**
 * 真正发给后端的请求体，对应后端 `ProductDTO`。
 * 说明：后端 `ProductMapper.updateById` 用 `<if test="xxx != null">` 拼 SQL，
 * 空字符串可以清空字段，null 表示保持原值，所以这里用 '' 而不是 null。
 */
export interface ProductDTO {
  id?: number
  categoryId: number
  itemId: string
  name: string
  description: string
  mainImageUrl: string
  price: number
  stock: number
  unit: string
  status: StatusValue
}

/**
 * 对应后端 `ProductQuery`。
 * 后端已支持 categoryId 精确筛选、name 关键字模糊查询、status 精确筛选，
 * itemId 为本次迭代新增的精确查询字段。
 */
export interface ProductQuery extends PageQuery {
  categoryId?: number
  itemId?: string
  name?: string
  status?: StatusValue
}
