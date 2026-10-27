<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import { createCategory, deleteCategory, fetchCategoryList, updateCategory } from '@/api/category'
import { useCategoryStore } from '@/stores'
import type { Category, CategoryFormData, CategoryQuery } from '@/types/category'
import type { StatusValue } from '@/types/common'
import { formatDateTime, formatStatusText } from '@/utils/format'

const categoryStore = useCategoryStore()

/** 表格数据用页面自己的一份状态：分类管理页支持带条件查询，
 *  而 store 里的 categories 是给商品下拉用的“全量字典”，两者不能互相污染。 */
const tableData = ref<Category[]>([])
const loading = ref(false)

/** status 允许空字符串：el-select 清空时给的值不一定是 undefined，两种都兜住 */
interface SearchModel {
  code: string
  name: string
  status: StatusValue | '' | undefined
}

const search = reactive<SearchModel>({ code: '', name: '', status: undefined })

const statusOptions: Array<{ label: string; value: StatusValue }> = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
]

function buildQuery(): CategoryQuery {
  const query: CategoryQuery = {}
  if (search.code.trim()) query.code = search.code.trim()
  if (search.name.trim()) query.name = search.name.trim()
  if (search.status === 0 || search.status === 1) query.status = search.status
  return query
}

async function loadList(): Promise<void> {
  loading.value = true
  try {
    tableData.value = await fetchCategoryList(buildQuery())
  } catch {
    // 错误提示已由 utils/request.ts 的响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}

/** 增删改之后：刷新表格，同时强制刷新 Pinia 里的分类字典缓存 */
async function refreshAll(): Promise<void> {
  await loadList()
  await categoryStore.loadCategories(true)
}

function handleReset(): void {
  search.code = ''
  search.name = ''
  search.status = undefined
  void loadList()
}

/* ----------------------------- 新增 / 修改弹窗 ----------------------------- */
const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const submitting = ref(false)
const formRef = ref<FormInstance>()

const dialogTitle = computed(() => (dialogMode.value === 'create' ? '新增分类' : '修改分类'))

function createEmptyForm(): CategoryFormData {
  return { code: '', name: '', description: '', sortOrder: 0, status: 1 }
}

const form = reactive<CategoryFormData>(createEmptyForm())

const rules: FormRules<CategoryFormData> = {
  code: [
    { required: true, message: '请输入分类编码', trigger: 'blur' },
    { max: 32, message: '分类编码长度不能超过 32', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9_-]+$/,
      message: '分类编码只能包含字母、数字、下划线、短横线',
      trigger: 'blur',
    },
  ],
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { max: 64, message: '分类名称长度不能超过 64', trigger: 'blur' },
  ],
  description: [{ max: 255, message: '描述长度不能超过 255', trigger: 'blur' }],
  sortOrder: [{ required: true, type: 'number', message: '请输入排序值', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

/** 新增和修改复用同一个弹窗与表单，靠 dialogMode + form.id 区分 */
function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, createEmptyForm())
  form.id = undefined
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: Category): void {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? '',
    sortOrder: row.sortOrder ?? 0,
    status: row.status,
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  // 后端 CategoryDTO 上带 @Valid，修改时也要提交完整的 code / name
  const payload: CategoryFormData = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description,
    sortOrder: form.sortOrder,
    status: form.status,
  }

  submitting.value = true
  try {
    if (dialogMode.value === 'edit' && form.id !== undefined) {
      await updateCategory(form.id, payload)
      ElMessage.success('分类修改成功')
    } else {
      await createCategory(payload)
      ElMessage.success('分类新增成功')
    }
  } catch {
    // 例如“分类编码已存在”，提示已弹出，保留弹窗让用户修改
    return
  } finally {
    submitting.value = false
  }

  dialogVisible.value = false
  await refreshAll()
}

/** 删除前二次确认 */
async function handleDelete(row: Category): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类「${row.name}」（编码 ${row.code}）吗？该操作不可恢复。`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    )
  } catch {
    return // 用户点了取消
  }

  try {
    await deleteCategory(row.id)
    ElMessage.success('分类删除成功')
  } catch {
    // 典型情况：后端返回 400“该分类下存在商品，无法删除”，提示已弹出
    return
  }
  await refreshAll()
}

onMounted(() => {
  void loadList()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="card-header">
        <span>商品分类管理</span>
        <el-button type="primary" @click="openCreate">
          <el-icon><Plus /></el-icon>
          新增分类
        </el-button>
      </div>
    </template>

    <el-form :model="search" inline @submit.prevent>
      <el-form-item label="分类编码">
        <el-input
          v-model="search.code"
          placeholder="支持模糊查询"
          clearable
          style="width: 180px"
          @keyup.enter="loadList"
        />
      </el-form-item>
      <el-form-item label="分类名称">
        <el-input
          v-model="search.name"
          placeholder="支持模糊查询"
          clearable
          style="width: 180px"
          @keyup.enter="loadList"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="search.status" placeholder="全部" clearable style="width: 140px">
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="loadList">
          <el-icon><Search /></el-icon>
          查询
        </el-button>
        <el-button @click="handleReset">
          <el-icon><Refresh /></el-icon>
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="tableData" border stripe>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="code" label="分类编码" width="120" />
      <el-table-column prop="name" label="分类名称" min-width="140" />
      <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
      <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" disable-transitions>
            {{ formatStatusText(row.status, 'category') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="更新时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">修改</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="table-footer text-muted">
      共 {{ tableData.length }} 条分类。后端 GET /api/categories
      未提供分页，返回符合条件的全量数据。
    </div>
  </el-card>

  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="520px"
    :close-on-click-modal="false"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="分类编码" prop="code">
        <el-input
          v-model="form.code"
          placeholder="如 BEV，只能是字母/数字/下划线/短横线"
          maxlength="32"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="分类名称" prop="name">
        <el-input v-model="form.name" placeholder="如 饮料" maxlength="64" show-word-limit />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="3"
          placeholder="选填，不超过 255 字"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="排序值" prop="sortOrder">
        <el-input-number v-model="form.sortOrder" :min="0" :step="10" controls-position="right" />
        <span class="form-tip text-muted">值越小越靠前</span>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio :value="1">启用</el-radio>
          <el-radio :value="0">停用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.table-footer {
  margin-top: 12px;
  font-size: 13px;
}

.form-tip {
  margin-left: 12px;
  font-size: 12px;
}
</style>
