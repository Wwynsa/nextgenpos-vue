import type { UploadedImage } from '@/types/oss'
import { request } from '@/utils/request'

/** 上传商品主图。后端会再次校验图片类型和 5 MB 大小限制 */
export function uploadProductImage(file: File): Promise<UploadedImage> {
  const formData = new FormData()
  formData.append('file', file)

  return request<UploadedImage>({
    url: '/oss/images',
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 30000,
  })
}
