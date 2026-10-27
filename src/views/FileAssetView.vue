<script setup lang="ts">
import { Picture } from '@element-plus/icons-vue'
import {
  ElMessage,
  ElMessageBox,
  type UploadRawFile,
  type UploadRequestOptions,
} from 'element-plus'
import { computed, onMounted, ref } from 'vue'

import { deleteFileAsset, fetchFileAssets, uploadFileAsset } from '@/api/file'
import type { FileAsset } from '@/types/file'
import { formatDateTime } from '@/utils/format'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|gif|webp)$/i

const assets = ref<FileAsset[]>([])
const loading = ref(false)
const uploading = ref(false)
const keyword = ref('')

const filteredAssets = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  if (!value) return assets.value
  return assets.value.filter((asset) => asset.objectName.toLowerCase().includes(value))
})

async function loadAssets(): Promise<void> {
  loading.value = true
  try {
    assets.value = await fetchFileAssets()
  } catch {
    // request.ts 已统一提示
  } finally {
    loading.value = false
  }
}

function beforeUpload(file: UploadRawFile): boolean {
  const typeAllowed = ALLOWED_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.test(file.name)
  if (!typeAllowed) {
    ElMessage.warning('仅支持 JPG、PNG、GIF、WebP 图片')
    return false
  }
  if (file.size > MAX_IMAGE_SIZE) {
    ElMessage.warning('图片大小不能超过 5MB')
    return false
  }
  return true
}

async function handleUpload(options: UploadRequestOptions): Promise<void> {
  uploading.value = true
  try {
    await uploadFileAsset(options.file)
    ElMessage.success('图片上传成功')
    await loadAssets()
  } finally {
    uploading.value = false
  }
}

async function copyUrl(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('图片 URL 已复制')
  } catch {
    ElMessage.warning('浏览器未允许复制，请打开图片预览后复制地址')
  }
}

async function handleDelete(asset: FileAsset): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定删除图片「${assetName(asset.objectName)}」吗？如果商品仍引用该 URL，图片会无法显示。`,
      '删除图片',
      {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    )
  } catch {
    return
  }

  try {
    await deleteFileAsset(asset.objectName)
    ElMessage.success('图片删除成功')
    await loadAssets()
  } catch {
    // request.ts 已统一提示
  }
}

function assetName(objectName: string): string {
  return objectName.split('/').at(-1) ?? objectName
}

function formatSize(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}

onMounted(() => {
  void loadAssets()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="card-header">
        <div>
          <span class="page-title">图片资源</span>
          <span class="page-subtitle">集中管理 MinIO 中的商品图片</span>
        </div>
        <el-upload
          action="#"
          accept=".jpg,.jpeg,.png,.gif,.webp"
          :show-file-list="false"
          :disabled="uploading"
          :before-upload="beforeUpload"
          :http-request="handleUpload"
        >
          <el-button type="primary" :loading="uploading">
            <el-icon><Plus /></el-icon>
            上传图片
          </el-button>
        </el-upload>
      </div>
    </template>

    <div class="toolbar">
      <el-input v-model="keyword" placeholder="按对象路径筛选" clearable style="width: 280px">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button :loading="loading" @click="loadAssets">
        <el-icon><Refresh /></el-icon>
        刷新
      </el-button>
      <span class="asset-count">共 {{ filteredAssets.length }} 张图片</span>
    </div>

    <div v-loading="loading" class="asset-grid">
      <el-card
        v-for="asset in filteredAssets"
        :key="asset.objectName"
        shadow="hover"
        class="asset-card"
      >
        <el-image
          :src="asset.url"
          :preview-src-list="[asset.url]"
          preview-teleported
          fit="cover"
          class="asset-image"
        >
          <template #error>
            <div class="image-error">
              <el-icon :size="28"><Picture /></el-icon>
              <span>图片无法加载</span>
            </div>
          </template>
        </el-image>

        <div class="asset-name" :title="asset.objectName">
          {{ assetName(asset.objectName) }}
        </div>
        <div class="asset-meta">
          <span>{{ formatSize(asset.size) }}</span>
          <span>{{ formatDateTime(asset.lastModified) }}</span>
        </div>
        <div class="asset-actions">
          <el-button link type="primary" @click="copyUrl(asset.url)">复制 URL</el-button>
          <el-button link type="danger" @click="handleDelete(asset)">删除</el-button>
        </div>
      </el-card>

      <el-empty
        v-if="!loading && filteredAssets.length === 0"
        description="暂无图片资源"
        class="asset-empty"
      />
    </div>
  </el-card>
</template>

<style scoped>
.card-header,
.toolbar {
  display: flex;
  align-items: center;
}

.card-header {
  justify-content: space-between;
}

.page-title {
  font-size: 16px;
  font-weight: 600;
}

.page-subtitle {
  margin-left: 10px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.toolbar {
  gap: 12px;
  margin-bottom: 18px;
}

.asset-count {
  margin-left: auto;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  min-height: 180px;
}

.asset-card {
  overflow: hidden;
}

.asset-image,
.image-error {
  width: 100%;
  height: 130px;
  border-radius: 4px;
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-lighter);
  font-size: 12px;
}

.asset-name {
  overflow: hidden;
  margin-top: 10px;
  font-family: Consolas, monospace;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.asset-meta {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.asset-actions {
  margin-top: 8px;
}

.asset-empty {
  grid-column: 1 / -1;
}
</style>
