/** MinIO 中的图片资源 */
export interface FileAsset {
  objectName: string
  url: string
  size: number
  lastModified: string
}

/** 图片上传结果 */
export interface FileUploadResult {
  objectName: string
  url: string
}
