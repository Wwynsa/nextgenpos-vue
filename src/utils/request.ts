import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ElMessage } from 'element-plus'

import { SUCCESS_CODE, type ApiResponse } from '@/types/common'

/** 与 vite.config.ts 中 proxy 的匹配前缀保持一致（后端 mis-server 没有 context-path） */
export const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api'

/** 请求超时时间（毫秒） */
export const REQUEST_TIMEOUT = 10000

/** 登录态 token 的 localStorage key；本期后端没有鉴权，仅用于演示请求拦截器能力 */
export const TOKEN_KEY = 'mis-vue-token'

/**
 * 后端业务失败时抛出的错误。
 * 注意：后端 `GlobalExceptionHandler` 直接返回 `Result<Void>`，
 * HTTP 状态码仍然是 200，所以业务失败不会进 axios 的 error 分支，
 * 需要在这里自己 reject，调用方可以按 code 分支处理。
 */
export class BusinessError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'BusinessError'
    this.code = code
  }
}

const HTTP_STATUS_TEXT: Record<number, string> = {
  400: '请求参数有误（400）',
  401: '未登录或登录已过期（401）',
  403: '没有访问权限（403）',
  404: '请求的接口不存在（404）',
  405: '请求方法不被允许（405）',
  500: '服务器内部错误（500）',
  502: '网关错误（502）',
  503: '服务暂不可用（503）',
}

/** 判断响应体是不是后端的 Result<T> 结构 */
function isApiResponse(payload: unknown): payload is ApiResponse<unknown> {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'code' in payload &&
    'message' in payload &&
    'data' in payload
  )
}

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json;charset=utf-8',
  },
})

/* ------------------------------ 请求拦截器 ------------------------------ */
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 统一塞入登录态（本期后端没有鉴权，本地没 token 时直接跳过）
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    if (import.meta.env.DEV) {
      const method = (config.method ?? 'get').toUpperCase()
      console.debug(`[mis-vue] ${method} ${config.baseURL ?? ''}${config.url ?? ''}`, {
        params: config.params,
        data: config.data,
      })
    }
    return config
  },
  (error: unknown) => Promise.reject(error),
)

/* ------------------------------ 响应拦截器 ------------------------------ */
service.interceptors.response.use(
  (response: AxiosResponse<unknown>) => {
    const body = response.data

    // 不是 Result 结构的响应（例如直接返回字符串）原样透出
    if (!isApiResponse(body)) {
      return body as never
    }

    if (body.code === SUCCESS_CODE) {
      // 成功时剥掉 Result<T> 这一层，调用方直接拿到 data
      return body.data as never
    }

    const message = body.message || `请求失败（code=${body.code}）`
    ElMessage.error(message)
    return Promise.reject(new BusinessError(body.code, message))
  },
  (error: AxiosError<unknown>) => {
    ElMessage.error(resolveHttpError(error))
    return Promise.reject(error)
  },
)

/** 把 axios 层面的错误（网络中断、超时、4xx/5xx）翻译成人类可读的提示 */
function resolveHttpError(error: AxiosError<unknown>): string {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return `请求超时（${REQUEST_TIMEOUT / 1000}s），请确认后端 mis-server 已启动`
  }
  if (!error.response) {
    return '无法连接后端服务，请确认 mis-server 已启动在 http://localhost:8080'
  }
  const { status, data } = error.response
  if (isApiResponse(data) && data.message) {
    return data.message
  }
  return HTTP_STATUS_TEXT[status] ?? `请求失败（HTTP ${status}）`
}

/**
 * 统一请求方法。
 * 返回值已经是后端 `Result<T>` 里的 data，
 * 因此 api 层可以直接声明 `Promise<Category[]>` 这类精确类型。
 */
export function get<T>(url: string, params?: unknown): Promise<T> {
  return service.get(url, { params }) as unknown as Promise<T>
}

export function post<T>(url: string, data?: unknown): Promise<T> {
  return service.post(url, data) as unknown as Promise<T>
}

export function put<T>(url: string, data?: unknown): Promise<T> {
  return service.put(url, data) as unknown as Promise<T>
}

export function del<T>(url: string, params?: unknown): Promise<T> {
  return service.delete(url, { params }) as unknown as Promise<T>
}

export function request<T>(config: AxiosRequestConfig): Promise<T> {
  return service.request(config) as unknown as Promise<T>
}

export default service
