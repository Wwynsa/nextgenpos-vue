<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { createSaleReturn, fetchReturnablePaidSales, fetchReturnableSale } from '@/api/saleReturn'
import type {
  ReturnItemRequest,
  ReturnableSale,
  ReturnableSaleSummary,
  SaleReturnResult,
} from '@/types/saleReturn'
import { formatDateTime, formatPrice } from '@/utils/format'

interface ReturnQuantity {
  saleItemId: number
  quantity: number | null
}

const keyword = ref('')
const loading = ref(false)
const submitting = ref(false)
const tableData = ref<ReturnableSaleSummary[]>([])
const page = reactive({ pageNum: 1, pageSize: 10, total: 0 })
const selectedSale = ref<ReturnableSale | null>(null)
const returnQuantities = ref<ReturnQuantity[]>([])
const reason = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(page.total / page.pageSize)))

const returnItems = computed<ReturnItemRequest[]>(() =>
  returnQuantities.value
    .filter((item) => item.quantity !== null && item.quantity > 0)
    .map((item) => ({
      saleItemId: item.saleItemId,
      quantity: item.quantity ?? 0,
    })),
)

const estimatedRefund = computed(() => {
  if (!selectedSale.value) return 0
  const quantityByItem = new Map(returnItems.value.map((item) => [item.saleItemId, item.quantity]))
  return selectedSale.value.items.reduce((total, item) => {
    const quantity = quantityByItem.get(item.saleItemId) ?? 0
    return total + Number(item.price) * quantity
  }, 0)
})

const canSubmit = computed(
  () =>
    selectedSale.value !== null &&
    returnItems.value.length > 0 &&
    reason.value.trim().length > 0 &&
    !submitting.value,
)

async function loadPage(): Promise<void> {
  loading.value = true
  try {
    const result = await fetchReturnablePaidSales(keyword.value.trim(), page.pageNum, page.pageSize)
    tableData.value = result.list
    page.total = result.total
    page.pageNum = result.pageNum
    page.pageSize = result.pageSize
  } catch {
    // request.ts 统一提示
  } finally {
    loading.value = false
  }
}

async function selectSale(row: ReturnableSaleSummary): Promise<void> {
  try {
    selectedSale.value = await fetchReturnableSale(row.saleId)
    reason.value = ''
    returnQuantities.value = selectedSale.value.items.map((item) => ({
      saleItemId: item.saleItemId,
      quantity: 0,
    }))
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  } catch {
    // request.ts 统一提示
  }
}

function clearSelection(): void {
  selectedSale.value = null
  returnQuantities.value = []
  reason.value = ''
}

function quantityFor(saleItemId: number): number | null {
  return returnQuantities.value.find((item) => item.saleItemId === saleItemId)?.quantity ?? 0
}

function setQuantity(saleItemId: number, quantity: number | null): void {
  const target = returnQuantities.value.find((item) => item.saleItemId === saleItemId)
  if (target) target.quantity = quantity
}

function showSuccess(result: SaleReturnResult): Promise<unknown> {
  const content = h('div', { class: 'return-success-detail' }, [
    h('p', [h('strong', '退货单号：'), result.returnNo]),
    h('p', [h('strong', '原销售单号：'), result.saleNo]),
    h('p', [h('strong', '退款方式：'), '现金']),
    h('p', { class: 'refund-amount' }, [
      h('strong', '退款金额：'),
      formatPrice(result.refundAmount),
    ]),
    h('p', [h('strong', '退款时间：'), formatDateTime(result.refundedAt)]),
  ])
  return ElMessageBox.alert(content, '退货成功', {
    type: 'success',
    confirmButtonText: '完成',
  })
}

async function submitReturn(): Promise<void> {
  if (!selectedSale.value) {
    ElMessage.warning('请先选择要退货的订单')
    return
  }
  if (returnItems.value.length === 0) {
    ElMessage.warning('请至少填写一件退货数量')
    return
  }
  if (!reason.value.trim()) {
    ElMessage.warning('请填写退货原因')
    return
  }

  submitting.value = true
  try {
    const result = await createSaleReturn({
      saleId: selectedSale.value.saleId,
      reason: reason.value.trim(),
      items: returnItems.value,
    })
    await showSuccess(result)
    clearSelection()
    await loadPage()
  } catch {
    // request.ts 统一提示
  } finally {
    submitting.value = false
  }
}

function handleSearch(): void {
  page.pageNum = 1
  void loadPage()
}

onMounted(() => {
  void loadPage()
})
</script>

<template>
  <div class="return-page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <div>
            <span class="page-title">退货管理</span>
            <el-tag type="warning" effect="plain" disable-transitions>现金原路退款</el-tag>
          </div>
          <el-button @click="$router.push('/sale/checkout')">返回收银台</el-button>
        </div>
      </template>

      <el-alert
        title="只有已支付订单可以退货；每件商品最多退原购买数量，退款金额按销售时的价格快照计算。"
        type="info"
        :closable="false"
        show-icon
        class="page-alert"
      />

      <el-form inline @submit.prevent="handleSearch">
        <el-form-item label="订单关键词">
          <el-input
            v-model="keyword"
            clearable
            placeholder="销售单号或商品名称"
            style="width: 260px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleSearch">
            <el-icon><Search /></el-icon>
            查询
          </el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="saleNo" label="销售单号" min-width="230" />
        <el-table-column label="销售金额" width="130" align="right">
          <template #default="{ row }">{{ formatPrice(row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column label="支付时间" width="180">
          <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="returnableQuantity" label="可退件数" width="100" align="right" />
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="selectSale(row)">办理退货</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-footer">
        <span class="text-muted">
          共 {{ page.total }} 单，第 {{ page.pageNum }} / {{ totalPages }} 页
        </span>
        <el-pagination
          v-model:current-page="page.pageNum"
          v-model:page-size="page.pageSize"
          :page-sizes="[5, 10, 20, 50]"
          :total="page.total"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="loadPage"
          @size-change="handleSearch"
        />
      </div>
    </el-card>

    <el-card v-if="selectedSale" shadow="never" class="return-form-card">
      <template #header>
        <div class="card-header">
          <div>
            <span class="form-title">选择退货商品</span>
            <span class="sale-no">{{ selectedSale.saleNo }}</span>
          </div>
          <el-button :disabled="submitting" @click="clearSelection">取消本次退货</el-button>
        </div>
      </template>

      <el-table :data="selectedSale.items" border>
        <el-table-column prop="productName" label="商品" min-width="240" />
        <el-table-column label="销售单价" width="120" align="right">
          <template #default="{ row }">{{ formatPrice(row.price) }}</template>
        </el-table-column>
        <el-table-column prop="purchasedQuantity" label="购买数量" width="100" align="center" />
        <el-table-column prop="returnedQuantity" label="已退数量" width="100" align="center" />
        <el-table-column prop="returnableQuantity" label="可退数量" width="100" align="center" />
        <el-table-column label="本次退货" width="160" align="center">
          <template #default="{ row }">
            <el-input-number
              :model-value="quantityFor(row.saleItemId)"
              :min="0"
              :max="row.returnableQuantity"
              :precision="0"
              :disabled="submitting || row.returnableQuantity === 0"
              controls-position="right"
              @update:model-value="setQuantity(row.saleItemId, $event)"
            />
          </template>
        </el-table-column>
        <el-table-column label="预计退款" width="120" align="right">
          <template #default="{ row }">
            {{ formatPrice(row.price * (quantityFor(row.saleItemId) ?? 0)) }}
          </template>
        </el-table-column>
      </el-table>

      <el-form label-width="90px" class="return-form">
        <el-form-item label="退货原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="请填写顾客退货原因"
          />
        </el-form-item>
      </el-form>

      <div class="return-summary">
        <div>
          <span>预计退款金额</span>
          <strong>{{ formatPrice(estimatedRefund) }}</strong>
        </div>
        <el-button
          type="danger"
          size="large"
          :loading="submitting"
          :disabled="!canSubmit"
          @click="submitReturn"
        >
          确认退货并退款
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.return-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.card-header,
.table-footer,
.return-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.card-header > div {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
}

.page-alert {
  margin-bottom: 18px;
}

.table-footer {
  margin-top: 16px;
}

.form-title {
  font-weight: 600;
}

.sale-no {
  color: #909399;
  font-size: 13px;
}

.return-form {
  margin-top: 20px;
}

.return-summary {
  padding: 18px 20px;
  background: #f7f8fa;
  border-radius: 8px;
}

.return-summary > div {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: #606266;
}

.return-summary strong {
  color: #f56c6c;
  font-size: 28px;
}

:deep(.return-success-detail p) {
  margin: 10px 0;
}

:deep(.return-success-detail .refund-amount) {
  color: #f56c6c;
  font-size: 18px;
}

@media (max-width: 800px) {
  .card-header,
  .table-footer,
  .return-summary {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
