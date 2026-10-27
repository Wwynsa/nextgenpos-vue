/**
 * 与后端 `cn.edu.scau.mis.common.Result<T>` 一一对应的统一响应类型。
 * 字段：code / message / data，成功时 code = 200。
 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

/** 后端成功码，见 `Result.success(...)` */
export const SUCCESS_CODE = 200

/** 后端业务错误码，见 `BusinessException` 与 `GlobalExceptionHandler` */
export const ERROR_CODE = {
  /** 参数校验失败 / 业务校验失败（编码重复、分类下存在商品等） */
  BAD_REQUEST: 400,
  /** 资源不存在 */
  NOT_FOUND: 404,
  /** 系统异常兜底 */
  SERVER_ERROR: 500,
} as const

/**
 * `GET /api/products` 分页返回的 data 结构。
 * 后端用 `Map<String, Object>` 拼装，只有 list / total / pageNum / pageSize，
 * 没有 pages 字段，总页数由前端计算。
 */
export interface PageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

/** 分页请求参数公共部分 */
export interface PageQuery {
  pageNum?: number
  pageSize?: number
}

/**
 * 0/1 状态值。
 * category.status：1-启用、0-停用；product.status：1-上架、0-下架。
 */
export type StatusValue = 0 | 1
