import { describe, expect, it, vi } from 'vitest'

import { deleteFileAsset, fetchFileAssets, uploadFileAsset } from '@/api/file'
import type { FileAsset } from '@/types/file'
import { del, get, request } from '@/utils/request'

vi.mock('@/utils/request', () => ({
  get: vi.fn(),
  del: vi.fn(),
  request: vi.fn(),
}))

const asset: FileAsset = {
  objectName: 'products/2026/10/21/test.png',
  url: 'http://localhost:9000/mis-images/products/2026/10/21/test.png',
  size: 1024,
  lastModified: '2026-10-21T08:00:00Z',
}

describe('api/file：图片资源管理接口', () => {
  it('查询图片资源', async () => {
    vi.mocked(get).mockResolvedValueOnce([asset])

    await expect(fetchFileAssets()).resolves.toEqual([asset])
    expect(get).toHaveBeenCalledWith('/files/images')
  })

  it('使用 multipart/form-data 上传图片', async () => {
    const file = new File(['image-content'], 'product.png', { type: 'image/png' })
    vi.mocked(request).mockResolvedValueOnce({
      objectName: asset.objectName,
      url: asset.url,
    })

    await uploadFileAsset(file)

    const config = vi.mocked(request).mock.calls[0][0]
    expect(config.url).toBe('/files/images')
    expect(config.method).toBe('POST')
    expect(config.data).toBeInstanceOf(FormData)
    expect((config.data as FormData).get('file')).toBe(file)
  })

  it('按 objectName 删除图片资源', async () => {
    vi.mocked(del).mockResolvedValueOnce(undefined)

    await deleteFileAsset(asset.objectName)

    expect(del).toHaveBeenCalledWith('/files/images', {
      objectName: asset.objectName,
    })
  })
})
