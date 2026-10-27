import type { FileAsset, FileUploadResult } from '@/types/file'
import { del, get, request } from '@/utils/request'

/** 查询 mis-images 中的商品图片资源 */
export function fetchFileAssets(): Promise<FileAsset[]> {
  return get<FileAsset[]>('/files/images')
}

/** 从文件管理模块上传图片 */
export function uploadFileAsset(file: File): Promise<FileUploadResult> {
  const formData = new FormData()
  formData.append('file', file)

  return request<FileUploadResult>({
    url: '/files/images',
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 30000,
  })
}

/** 删除图片资源。删除前由调用方确认，避免误删商品仍在使用的图片 */
export function deleteFileAsset(objectName: string): Promise<void> {
  return del<void>('/files/images', { objectName })
}
