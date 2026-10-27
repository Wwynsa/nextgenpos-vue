<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { createProduct, updateProduct } from '@/api/product'
import ProductImageUpload from '@/components/ProductImageUpload.vue'
import { useCategoryStore } from '@/stores'
import type { Product, ProductDTO, ProductFormData } from '@/types/product'

interface Props {
  /** 弹窗显隐，由父组件用 v-model 控制 */
  modelValue: boolean
  /** 传入商品对象表示“修改”，为 null 表示“新增” */
  product?: Product | null
}

const props = withDefaults(defineProps<Props>(), { product: null })

const emit = defineEmits<{
  /** 支撑父组件的 v-model，子组件关闭弹窗时把 false 回传 */
  (e: 'update:modelValue', value: boolean): void
  /** 提交成功，父组件收到后刷新列表并提示 */
  (e: 'success'): void
}>()

const categoryStore = useCategoryStore()

const formRef = ref<FormInstance>()
const submitting = ref(false)

/** 有 product 就是修改，没有就是新增；标题与提交接口都由它决定 */
const isEdit = computed(() => Boolean(props.product))

/** 用 computed 的 get/set 桥接父组件的 v-model */
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})

function createEmptyForm(): ProductFormData {
  return {
    categoryId: null,
    itemId: '',
    name: '',
    description: '',
    mainImageUrl: '',
    price: 0,
    stock: 0,
    unit: '',
    status: 1,
  }
}

const form = reactive<ProductFormData>(createEmptyForm())

const rules: FormRules<ProductFormData> = {
  categoryId: [{ required: true, message: '请选择所属分类', trigger: 'change' }],
  itemId: [
    { required: true, message: '请输入商品编码', trigger: 'blur' },
    { max: 64, message: '商品编码长度不能超过 64', trigger: 'blur' },
  ],
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' },
    { max: 128, message: '商品名称长度不能超过 128', trigger: 'blur' },
  ],
  price: [
    { required: true, type: 'number', message: '请输入价格', trigger: 'change' },
    { type: 'number', min: 0, message: '价格不能为负数', trigger: 'change' },
  ],
  stock: [
    { required: true, type: 'number', message: '请输入库存', trigger: 'change' },
    { type: 'number', min: 0, message: '库存不能为负数', trigger: 'change' },
  ],
  description: [{ max: 500, message: '描述长度不能超过 500', trigger: 'blur' }],
  mainImageUrl: [{ max: 500, message: '主图地址长度不能超过 500', trigger: 'blur' }],
  unit: [{ max: 16, message: '单位长度不能超过 16', trigger: 'blur' }],
}

/** 父组件传入的 Product -> 表单模型 */
function fillForm(product: Product | null | undefined): void {
  Object.assign(form, createEmptyForm())
  if (!product) return
  form.id = product.id
  form.categoryId = product.categoryId
  form.itemId = product.itemId
  form.name = product.name
  form.description = product.description ?? ''
  form.mainImageUrl = product.mainImageUrl ?? ''
  form.price = product.price
  form.stock = product.stock
  form.unit = product.unit ?? ''
  form.status = product.status
}

/**
 * 表单模型 -> 后端 ProductDTO。
 * 后端字段是可空的（description / mainImageUrl / unit 用 '' 表示清空，
 * null 表示保持原值，见 ProductMapper.xml 里的 <if test="xxx != null">）。
 */
function toProductDTO(source: ProductFormData): ProductDTO {
  return {
    ...(source.id !== undefined ? { id: source.id } : {}),
    // 已经通过 el-form 的 required 校验，这里断定不为 null
    categoryId: source.categoryId as number,
    itemId: source.itemId.trim(),
    name: source.name.trim(),
    description: source.description,
    mainImageUrl: source.mainImageUrl,
    price: source.price,
    stock: source.stock,
    unit: source.unit,
    status: source.status,
  }
}

// 每次打开弹窗都重新填充：新增和修改复用同一个表单，不能残留上一次的数据
watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) return
    fillForm(props.product)
    formRef.value?.clearValidate()
    // 分类下拉的数据来自 Pinia 缓存，没有加载过时才真正发请求
    void categoryStore.loadCategories()
  },
  { immediate: true },
)

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  // el-form 的 validate() 校验失败会 reject，这里统一转成 false
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const payload = toProductDTO(form)
    if (form.id !== undefined) {
      await updateProduct(form.id, payload)
    } else {
      await createProduct(payload)
    }
  } catch {
    // 后端业务异常（商品编码已存在 / 分类不存在）提示已由 request.ts 弹出，保留弹窗
    return
  } finally {
    submitting.value = false
  }

  emit('success')
  dialogVisible.value = false
}

/** 弹窗关闭动画结束后把表单复位，避免下次打开看到旧数据 */
function handleClosed(): void {
  fillForm(null)
  formRef.value?.clearValidate()
}
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    :title="isEdit ? '修改商品' : '新增商品'"
    width="720px"
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="商品编码" prop="itemId">
            <el-input
              v-model="form.itemId"
              placeholder="商品编码（唯一），如 2000000000015"
              maxlength="64"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="商品名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入商品名称" maxlength="128" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="所属分类" prop="categoryId">
            <el-select v-model="form.categoryId" placeholder="请选择所属分类" style="width: 100%">
              <el-option
                v-for="item in categoryStore.categoryOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio :value="1">上架</el-radio>
              <el-radio :value="0">下架</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="价格(元)" prop="price">
            <el-input-number
              v-model="form.price"
              :min="0"
              :precision="2"
              :step="1"
              placeholder="0.00"
              controls-position="right"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="库存" prop="stock">
            <el-input-number
              v-model="form.stock"
              :min="0"
              :precision="0"
              :step="1"
              placeholder="0"
              controls-position="right"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="单位" prop="unit">
            <el-input v-model="form.unit" placeholder="如 瓶 / 盒 / kg" maxlength="16" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="商品主图" prop="mainImageUrl">
            <ProductImageUpload v-model="form.mainImageUrl" :disabled="submitting" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="商品描述" prop="description">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="3"
              placeholder="选填，不超过 500 字"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>
