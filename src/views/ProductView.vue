<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  deleteProduct,
  fetchProductById,
  fetchProductByItemId,
  fetchProductPage,
} from '@/api/product'
import ProductForm from '@/components/ProductForm.vue'
import { useCategoryStore } from '@/stores'
import type { StatusValue } from '@/types/common'
import type { Product, ProductQuery } from '@/types/product'
import { formatDateTime, formatPrice, formatStatusText } from '@/utils/format'

const categoryStore = useCategoryStore()

/* -------------------------------- 列表与分页 -------------------------------- */
const tableData = ref<Product[]>([])
const loading = ref(false)
const page = reactive({ pageNum: 1, pageSize: 10, total: 0 })

/** 后端分页返回里没有 pages 字段，总页数前端算 */
const totalPages = computed(() => Math.max(1, Math.ceil(page.total / page.pageSize)))

/** status / categoryId 都允许空字符串，兼容 el-select 清空时的取值差异 */
interface SearchModel {
  name: string
  categoryId: number | '' | undefined
  status: StatusValue | '' | undefined
}

const search = reactive<SearchModel>({ name: '', categoryId: undefined, status: undefined })

const statusOptions: Array<{ label: string; value: StatusValue }> = [
  { label: '上架', value: 1 },
  { label: '下架', value: 0 },
]

function buildQuery(): ProductQuery {
  const query: ProductQuery = { pageNum: page.pageNum, pageSize: page.pageSize }
  if (search.name.trim()) query.name = search.name.trim()
  if (typeof search.categoryId === 'number') query.categoryId = search.categoryId
  if (search.status === 0 || search.status === 1) query.status = search.status
  return query
}

async function loadPage(): Promise<void> {
  loading.value = true
  try {
    const result = await fetchProductPage(buildQuery())
    tableData.value = result.list
    page.total = result.total
    page.pageNum = result.pageNum
    page.pageSize = result.pageSize
  } catch {
    // 错误提示已由 utils/request.ts 的响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}

function handleSearch(): void {
  page.pageNum = 1
  void loadPage()
}

function handleReset(): void {
  search.name = ''
  search.categoryId = undefined
  search.status = undefined
  page.pageNum = 1
  void loadPage()
}

function handlePageChange(): void {
  void loadPage()
}

function handleSizeChange(size: number): void {
  page.pageSize = size
  page.pageNum = 1
  void loadPage()
}

/* ----------------------------- 按 itemId 精确查询 ----------------------------- */
const itemIdKeyword = ref('')
const itemIdLoading = ref(false)

async function handleQueryByItemId(): Promise<void> {
  const itemId = itemIdKeyword.value.trim()
  if (!itemId) {
    ElMessage.warning('请先输入商品编码')
    return
  }
  itemIdLoading.value = true
  try {
    const found = await fetchProductByItemId(itemId)
    if (!found) {
      ElMessage.warning(`未找到商品编码为「${itemId}」的商品`)
      return
    }
    detail.value = found
    detailVisible.value = true
  } catch {
    // 已统一提示
  } finally {
    itemIdLoading.value = false
  }
}

/* -------------------------------- 详情弹窗 -------------------------------- */
const detail = ref<Product | null>(null)
const detailVisible = ref(false)

async function handleView(row: Product): Promise<void> {
  try {
    // GET /api/products/{id} 返回 ProductVO，带 categoryName
    detail.value = await fetchProductById(row.id)
  } catch {
    return
  }
  detailVisible.value = true
}

/* --------------------------- 新增 / 修改（子组件） --------------------------- */
const formVisible = ref(false)
const editingProduct = ref<Product | null>(null)

function handleCreate(): void {
  editingProduct.value = null
  formVisible.value = true
}

function handleEdit(row: Product): void {
  editingProduct.value = { ...row }
  formVisible.value = true
}

/** 子组件提交成功后 emit('success')，父组件负责提示 + 刷新列表 */
async function handleFormSuccess(): Promise<void> {
  ElMessage.success(editingProduct.value ? '商品修改成功' : '商品新增成功')
  await loadPage()
  // 分类下拉的字典可能有变化（例如刚才改了分类），强制刷新一次缓存
  await categoryStore.loadCategories(true)
}

/* --------------------------------- 删除 --------------------------------- */
async function handleDelete(row: Product): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定要删除商品「${row.name}」（编码 ${row.itemId}）吗？该操作不可恢复。`,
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
    await deleteProduct(row.id)
    ElMessage.success('商品删除成功')
  } catch {
    return // 例如商品已不存在，提示已弹出
  }

  // 删掉当前页最后一条时回退一页，避免停在空页
  if (tableData.value.length === 1 && page.pageNum > 1) {
    page.pageNum -= 1
  }
  await loadPage()
}

onMounted(async () => {
  await categoryStore.loadCategories()
  await loadPage()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="card-header">
        <span>商品管理</span>
        <el-button type="primary" @click="handleCreate">
          <el-icon><Plus /></el-icon>
          新增商品
        </el-button>
      </div>
    </template>

    <el-form :model="search" inline @submit.prevent>
      <el-form-item label="商品名称">
        <el-input
          v-model="search.name"
          placeholder="关键字模糊查询"
          clearable
          style="width: 180px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item label="所属分类">
        <el-select
          v-model="search.categoryId"
          placeholder="全部分类"
          clearable
          style="width: 160px"
        >
          <el-option
            v-for="item in categoryStore.enabledCategoryOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="search.status" placeholder="全部" clearable style="width: 120px">
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="商品编码">
        <el-input
          v-model="itemIdKeyword"
          placeholder="按 itemId 精确查询"
          clearable
          style="width: 190px"
          @keyup.enter="handleQueryByItemId"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="handleSearch">
          <el-icon><Search /></el-icon>
          查询
        </el-button>
        <el-button @click="handleReset">
          <el-icon><Refresh /></el-icon>
          重置
        </el-button>
        <el-button :loading="itemIdLoading" @click="handleQueryByItemId">按编码查详情</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="tableData" border stripe>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column label="主图" width="80" align="center">
        <template #default="{ row }">
          <el-image
            v-if="row.mainImageUrl"
            :src="row.mainImageUrl"
            :preview-src-list="[row.mainImageUrl]"
            preview-teleported
            fit="cover"
            style="width: 40px; height: 40px"
          />
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="itemId" label="商品编码" width="150" />
      <el-table-column prop="name" label="商品名称" min-width="200" show-overflow-tooltip />
      <el-table-column label="所属分类" width="130">
        <template #default="{ row }">
          {{ row.categoryName ?? `分类#${row.categoryId}` }}
        </template>
      </el-table-column>
      <el-table-column label="价格" width="110" align="right">
        <template #default="{ row }">{{ formatPrice(row.price) }}</template>
      </el-table-column>
      <el-table-column prop="stock" label="库存" width="90" align="right" />
      <el-table-column prop="unit" label="单位" width="80" align="center" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" disable-transitions>
            {{ formatStatusText(row.status, 'product') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="180" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleView(row)">详情</el-button>
          <el-button link type="primary" @click="handleEdit(row)">修改</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="table-footer">
      <span class="text-muted"
        >共 {{ page.total }} 条，第 {{ page.pageNum }} / {{ totalPages }} 页</span
      >
      <el-pagination
        v-model:current-page="page.pageNum"
        v-model:page-size="page.pageSize"
        :page-sizes="[5, 10, 20, 50]"
        :total="page.total"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </el-card>

  <!-- 新增 / 修改商品：父子组件通信（props 传商品数据、v-model 控显隐、emit 通知刷新） -->
  <ProductForm
    :model-value="formVisible"
    :product="editingProduct"
    @update:model-value="formVisible = $event"
    @success="handleFormSuccess"
  />

  <el-dialog v-model="detailVisible" title="商品详情" width="640px">
    <el-descriptions v-if="detail" :column="2" border>
      <el-descriptions-item label="ID">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="商品编码">{{ detail.itemId }}</el-descriptions-item>
      <el-descriptions-item label="商品名称">{{ detail.name }}</el-descriptions-item>
      <el-descriptions-item label="所属分类">
        {{ detail.categoryName ?? `分类#${detail.categoryId}` }}
      </el-descriptions-item>
      <el-descriptions-item label="价格">{{ formatPrice(detail.price) }}</el-descriptions-item>
      <el-descriptions-item label="库存">
        {{ detail.stock }} {{ detail.unit ?? '' }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <el-tag :type="detail.status === 1 ? 'success' : 'info'" disable-transitions>
          {{ formatStatusText(detail.status, 'product') }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ formatDateTime(detail.createdAt) }}
      </el-descriptions-item>
      <el-descriptions-item label="主图地址" :span="2">
        {{ detail.mainImageUrl || '—' }}
      </el-descriptions-item>
      <el-descriptions-item label="商品描述" :span="2">
        {{ detail.description || '—' }}
      </el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="detailVisible = false">关闭</el-button>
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
}
</style>
