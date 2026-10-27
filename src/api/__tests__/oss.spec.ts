import { describe, expect, it, vi } from 'vitest'

import { uploadProductImage } from '@/api/oss'
import { request } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  request: vi.fn(),
}))

describe('api/oss：商品图片上传', () => {
  it('使用 multipart/form-data 调用 POST /oss/images', async () => {
    const file = new File(['image-content'], 'product.png', { type: 'image/png' })
    const uploaded = {
      objectName: 'products/2026/10/21/test.png',
      url: 'http://localhost:9000/mis-images/products/2026/10/21/test.png',
    }
    vi.mocked(request).mockResolvedValueOnce(uploaded)

    const result = await uploadProductImage(file)

    expect(result).toEqual(uploaded)
    expect(request).toHaveBeenCalledTimes(1)

    const config = vi.mocked(request).mock.calls[0][0]
    expect(config.url).toBe('/oss/images')
    expect(config.method).toBe('POST')
    expect(config.timeout).toBe(30000)
    expect(config.headers).toEqual({ 'Content-Type': 'multipart/form-data' })
    expect(config.data).toBeInstanceOf(FormData)
    expect((config.data as FormData).get('file')).toBe(file)
  })
})
