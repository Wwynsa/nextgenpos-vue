import type { StatusValue } from './common'

/**
 * 商品分类，对应后端 `cn.edu.scau.mis.entity.Category`。
 * 后端分类接口没有 VO，列表和详情返回的就是实体本身。
 */
export interface Category {
  id: number
  code: string
  name: string
  description: string | null
  sortOrder: number
  status: StatusValue
  /** 后端 LocalDateTime，JSON 里是 ISO 字符串，例如 2026-10-12T09:30:00 */
  createdAt: string
  updatedAt: string
}

/**
 * 对应后端 `CategoryDTO`。
 * 后端新增和修改接口都带 `@Valid`，因此 code / name 必填，提交时给完整对象。
 */
export interface CategoryFormData {
  id?: number
  code: string
  name: string
  description: string
  sortOrder: number
  status: StatusValue
}

/** `GET /api/categories` 支持的可选筛选条件（后端按 code、name 模糊匹配，status 精确匹配） */
export interface CategoryQuery {
  code?: string
  name?: string
  status?: StatusValue
}

/** el-select 需要的分类下拉选项（商品表单、商品筛选共用） */
export interface CategoryOption {
  label: string
  value: number
}
