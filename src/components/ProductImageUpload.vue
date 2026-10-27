<script setup lang="ts">
import { Picture } from '@element-plus/icons-vue'
import { ElMessage, type UploadRawFile, type UploadRequestOptions } from 'element-plus'
import { computed, ref } from 'vue'

import { fetchFileAssets } from '@/api/file'
import { uploadProductImage } from '@/api/oss'
import type { FileAsset } from '@/types/file'

interface Props {
  modelValue: string
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|gif|webp)$/i

const uploading = ref(false)
const pickerVisible = ref(false)
const pickerLoading = ref(false)
const fileAssets = ref<FileAsset[]>([])
const hasImage = computed(() => Boolean(props.modelValue))

function beforeImageUpload(file: UploadRawFile): boolean {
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
    const result = await uploadProductImage(options.file)
    emit('update:modelValue', result.url)
    ElMessage.success('主图上传成功')
  } finally {
    uploading.value = false
  }
}

function clearImage(): void {
  emit('update:modelValue', '')
}

async function openAssetPicker(): Promise<void> {
  pickerVisible.value = true
  pickerLoading.value = true
  try {
    fileAssets.value = await fetchFileAssets()
  } catch {
    fileAssets.value = []
  } finally {
    pickerLoading.value = false
  }
}

function selectAsset(asset: FileAsset): void {
  emit('update:modelValue', asset.url)
  pickerVisible.value = false
  ElMessage.success('已选择图片资源')
}

function assetName(objectName: string): string {
  return objectName.split('/').at(-1) ?? objectName
}
</script>

<template>
  <div class="product-image-upload">
    <div class="image-preview">
      <el-image
        v-if="hasImage"
        :src="modelValue"
        :preview-src-list="[modelValue]"
        preview-teleported
        fit="cover"
        class="image-thumbnail"
      />
      <div v-else class="image-placeholder">
        <el-icon :size="28"><Picture /></el-icon>
        <span>暂无主图</span>
      </div>
    </div>

    <div class="image-actions">
      <el-upload
        action="#"
        accept=".jpg,.jpeg,.png,.gif,.webp"
        :show-file-list="false"
        :disabled="disabled || uploading"
        :before-upload="beforeImageUpload"
        :http-request="handleUpload"
      >
        <el-button type="primary" plain :loading="uploading" :disabled="disabled">
          {{ hasImage ? '更换主图' : '上传主图' }}
        </el-button>
      </el-upload>
      <el-button plain :disabled="disabled" @click="openAssetPicker">从文件库选择</el-button>
      <el-button v-if="hasImage" link type="danger" :disabled="disabled" @click="clearImage">
        移除主图
      </el-button>
      <span class="image-tip">支持 JPG、PNG、GIF、WebP，最大 5MB</span>
    </div>
  </div>

  <el-dialog v-model="pickerVisible" title="选择图片资源" width="760px" append-to-body>
    <div v-loading="pickerLoading" class="asset-picker">
      <button
        v-for="asset in fileAssets"
        :key="asset.objectName"
        type="button"
        class="asset-option"
        :title="asset.objectName"
        @click="selectAsset(asset)"
      >
        <el-image :src="asset.url" fit="cover" class="asset-option-image" />
        <span class="asset-option-name">{{ assetName(asset.objectName) }}</span>
      </button>
      <el-empty
        v-if="!pickerLoading && fileAssets.length === 0"
        description="暂无图片资源，请先到“图片资源”页面上传"
      />
    </div>
  </el-dialog>
</template>

<style scoped>
.product-image-upload {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
}

.image-preview {
  flex: 0 0 96px;
  width: 96px;
  height: 96px;
}

.image-thumbnail,
.image-placeholder {
  width: 96px;
  height: 96px;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
}

.image-thumbnail {
  display: block;
  border-style: solid;
}

.image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-lighter);
  font-size: 12px;
}

.image-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  min-height: 32px;
}

.image-tip {
  flex-basis: 100%;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 20px;
}

.asset-picker {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
  min-height: 180px;
}

.asset-option {
  padding: 8px;
  overflow: hidden;
  text-align: left;
  background: var(--el-fill-color-blank);
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
}

.asset-option:hover {
  border-color: var(--el-color-primary);
}

.asset-option-image {
  width: 100%;
  height: 100px;
  border-radius: 4px;
}

.asset-option-name {
  display: block;
  overflow: hidden;
  margin-top: 7px;
  color: var(--el-text-color-regular);
  font-family: Consolas, monospace;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
