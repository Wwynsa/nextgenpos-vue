import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { messageError } = vi.hoisted(() => ({ messageError: vi.fn() }))

// 打桩 ElMessage，单测里不需要真的弹提示
vi.mock('element-plus', () => ({
  ElMessage: { error: messageError, success: vi.fn(), warning: vi.fn() },
}))

import request, { BASE_URL, BusinessError, get, post } from '../request'

/** 用假的 adapter 顶掉真实网络请求，直接决定 axios 拿到什么响应（或抛什么错） */
function useFakeAdapter(handler: (config: InternalAxiosRequestConfig) => unknown): void {
  request.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
    return {
      data: handler(config),
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    } as AxiosResponse
  }) as AxiosAdapter
}

describe('utils/request：Axios 统一封装', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('baseURL 与 Vite proxy 前缀保持一致，并配置了超时时间', () => {
    expect(BASE_URL).toBe('/api')
    expect(request.defaults.baseURL).toBe('/api')
    expect(request.defaults.timeout).toBe(10000)
  })

  it('请求拦截器带上 token，响应拦截器剥掉 Result<T> 外层', async () => {
    localStorage.setItem('mis-vue-token', 'demo-token')
    let seen: InternalAxiosRequestConfig | undefined
    useFakeAdapter((config) => {
      seen = config
      return {
        code: 200,
        message: '操作成功',
        data: { list: [{ id: 1 }], total: 1, pageNum: 1, pageSize: 10 },
      }
    })

    const result = await get<{ list: Array<{ id: number }>; total: number }>('/products', {
      pageNum: 1,
      pageSize: 10,
    })

    expect(result.total).toBe(1)
    expect(seen?.url).toBe('/products')
    expect(seen?.params).toEqual({ pageNum: 1, pageSize: 10 })
    expect(seen?.headers.Authorization).toBe('Bearer demo-token')
    expect(messageError).not.toHaveBeenCalled()
  })

  it('POST 的请求体会被序列化成 JSON', async () => {
    let seen: InternalAxiosRequestConfig | undefined
    useFakeAdapter((config) => {
      seen = config
      return { code: 200, message: '新增成功', data: 18 }
    })

    const id = await post<number>('/products', { itemId: '2000000000015' })

    expect(id).toBe(18)
    expect(seen?.data).toBe(JSON.stringify({ itemId: '2000000000015' }))
  })

  it('业务失败（HTTP 200 但 code !== 200）会 reject 并弹出后端的 message', async () => {
    useFakeAdapter(() => ({ code: 400, message: '该分类下存在商品，无法删除', data: null }))

    await expect(get('/categories/1')).rejects.toBeInstanceOf(BusinessError)
    expect(messageError).toHaveBeenCalledWith('该分类下存在商品，无法删除')
  })

  it('业务失败后调用方可以按 code 分支处理', async () => {
    useFakeAdapter(() => ({ code: 404, message: '分类不存在: 99', data: null }))

    const error = await get('/categories/99').catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(BusinessError)
    expect((error as BusinessError).code).toBe(404)
  })

  it('网络不可用时提示后端未启动', async () => {
    useFakeAdapter(() => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    })

    await expect(get('/categories')).rejects.toBeInstanceOf(AxiosError)
    expect(messageError).toHaveBeenCalledWith(
      '无法连接后端服务，请确认 mis-server 已启动在 http://localhost:8080',
    )
  })

  it('请求超时时提示超时秒数', async () => {
    useFakeAdapter(() => {
      throw new AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED')
    })

    await expect(get('/categories')).rejects.toBeInstanceOf(AxiosError)
    expect(messageError).toHaveBeenCalledWith('请求超时（10s），请确认后端 mis-server 已启动')
  })

  it('HTTP 500 且响应体是 Result 结构时，优先展示后端 message', async () => {
    useFakeAdapter(() => {
      throw new AxiosError(
        'Request failed with status code 500',
        'ERR_BAD_RESPONSE',
        undefined,
        undefined,
        {
          data: { code: 500, message: '系统异常: null', data: null },
          status: 500,
          statusText: 'Internal Server Error',
          headers: {},
          config: {} as InternalAxiosRequestConfig,
        } as AxiosResponse,
      )
    })

    await expect(get('/categories')).rejects.toBeInstanceOf(AxiosError)
    expect(messageError).toHaveBeenCalledWith('系统异常: null')
  })
})
