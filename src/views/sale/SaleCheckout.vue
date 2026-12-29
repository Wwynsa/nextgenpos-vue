<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { endSale, enterItem, getSale, makeNewSale } from '@/api/sale'
import { fetchProductPage } from '@/api/product'
import SalePayDialog from '@/components/sale/SalePayDialog.vue'
import type { Product } from '@/types/product'
import type { SaleDetail, SaleStatus } from '@/types/sale'
import { formatDateTime, formatPrice } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const products = ref<Product[]>([])
const loadingProducts = ref(false)
const selectedProductId = ref<number | null>(null)
const quantity = ref<number | null>(1)
const currentSale = ref<SaleDetail | null>(null)
const creating = ref(false)
const entering = ref(false)
const ending = ref(false)
const payVisible = ref(false)

const statusMeta: Record<SaleStatus, { label: string; type: 'info' | 'warning' | 'success' }> = {
  PENDING: { label: '录入中', type: 'info' },
  ENDED: { label: '待支付', type: 'warning' },
  PAID: { label: '已支付', type: 'success' },
}

const availableProducts = computed(() =>
  products.value.filter((product) => product.status === 1 && product.stock > 0),
)
const selectedProduct = computed(
  () => availableProducts.value.find((product) => product.id === selectedProductId.value) ?? null,
)
const status = computed(() =>
  currentSale.value ? statusMeta[currentSale.value.status] : null,
)

function productLabel(product: Product): string {
  return `${product.name} · ${formatPrice(product.price)} · 库存 ${product.stock}`
}

async function loadProducts(): Promise<void> {
  loadingProducts.value = true
  try {
    const result = await fetchProductPage({ status: 1, pageNum: 1, pageSize: 100 })
    products.value = result.list
  } catch {
    // request.ts 统一提示
  } finally {
    loadingProducts.value = false
  }
}

async function startNewSale(skipConfirm = false): Promise<void> {
  if (!skipConfirm && currentSale.value && currentSale.value.status !== 'PAID') {
    try {
      await ElMessageBox.confirm(
        `当前订单 ${currentSale.value.saleNo} 尚未支付。离开后可在“挂单管理”中恢复，是否继续？`,
        '新开一单',
        {
          type: 'warning',
          confirmButtonText: '新开一单',
          cancelButtonText: '留在本单',
        },
      )
    } catch {
      return
    }
  }

  creating.value = true
  try {
    currentSale.value = await makeNewSale()
    selectedProductId.value = null
    quantity.value = 1
    await router.replace({ path: '/sale/checkout' })
  } catch {
    // request.ts 统一提示
  } finally {
    creating.value = false
  }
}

async function restoreSale(saleId: number): Promise<void> {
  creating.value = true
  try {
    currentSale.value = await getSale(saleId)
  } catch {
    await router.replace({ path: '/sale/checkout' })
  } finally {
    creating.value = false
  }
}

async function handleAddItem(): Promise<void> {
  const sale = currentSale.value
  const product = selectedProduct.value
  const buyQuantity = quantity.value
  if (!sale) {
    ElMessage.warning('请先新开一单或恢复挂单')
    return
  }
  if (!sale.canAcceptItems) {
    ElMessage.warning('订单已结束，不能再添加商品')
    return
  }
  if (!product) {
    ElMessage.warning('请选择商品')
    return
  }
  if (buyQuantity === null || !Number.isInteger(buyQuantity) || buyQuantity <= 0) {
    ElMessage.warning('购买数量必须为正整数')
    return
  }

  entering.value = true
  try {
    currentSale.value = await enterItem(sale.saleId, {
      productId: product.id,
      quantity: buyQuantity,
    })
    quantity.value = 1
    ElMessage.success('商品已加入订单')
  } catch {
    // request.ts 统一提示
  } finally {
    entering.value = false
  }
}

async function handleEndSale(): Promise<void> {
  if (!currentSale.value) return
  ending.value = true
  try {
    currentSale.value = await endSale(currentSale.value.saleId)
    selectedProductId.value = null
    ElMessage.success('订单已结束，请收款或挂单')
  } catch {
    // request.ts 统一提示
  } finally {
    ending.value = false
  }
}

async function handleHold(): Promise<void> {
  if (!currentSale.value || currentSale.value.status !== 'ENDED') return
  const saleNo = currentSale.value.saleNo
  currentSale.value = null
  selectedProductId.value = null
  await router.replace({ path: '/sale/checkout' })
  ElMessage.success(`订单 ${saleNo} 已挂起，可在挂单管理中恢复`)
}

function handlePaid(): void {
  currentSale.value = null
  selectedProductId.value = null
  quantity.value = 1
  void router.replace({ path: '/sale/checkout' })
  void loadProducts()
}

onMounted(async () => {
  await loadProducts()
  const saleId = Number(route.query.saleId)
  if (Number.isInteger(saleId) && saleId > 0) {
    await restoreSale(saleId)
  }
})

watch(
  () => route.query.saleId,
  (value) => {
    const saleId = Number(value)
    if (Number.isInteger(saleId) && saleId > 0 && currentSale.value?.saleId !== saleId) {
      void restoreSale(saleId)
    }
  },
)
</script>

<template>
  <div class="checkout-page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <div class="title-group">
            <span class="page-title">收银台</span>
            <el-tag v-if="status" :type="status.type" effect="plain">
              {{ status.label }}
            </el-tag>
          </div>
          <div class="header-actions">
            <el-button @click="router.push('/sale/unpaid')">挂单管理</el-button>
            <el-button type="primary" :loading="creating" @click="startNewSale()">
              <el-icon><Plus /></el-icon>
              新开一单
            </el-button>
          </div>
        </div>
      </template>

      <div v-if="currentSale" class="sale-status-bar">
        <div>
          <span class="label">订单号</span>
          <strong>{{ currentSale.saleNo }}</strong>
        </div>
        <div>
          <span class="label">状态</span>
          <el-tag :type="statusMeta[currentSale.status].type" disable-transitions>
            {{ statusMeta[currentSale.status].label }}
          </el-tag>
        </div>
        <div>
          <span class="label">开单时间</span>
          <span>{{ formatDateTime(currentSale.createdAt) }}</span>
        </div>
      </div>

      <el-empty v-else description="请新开一单，或从挂单管理恢复未支付订单">
        <el-button type="primary" :loading="creating" @click="startNewSale(true)">
          新开一单
        </el-button>
      </el-empty>

      <template v-if="currentSale">
        <section class="product-picker">
          <h3>选择商品</h3>
          <el-form inline @submit.prevent="handleAddItem">
            <el-form-item label="商品">
              <el-select
                v-model="selectedProductId"
                filterable
                clearable
                placeholder="按名称搜索商品"
                style="width: 430px"
                :loading="loadingProducts"
                :disabled="!currentSale.canAcceptItems"
              >
                <el-option
                  v-for="product in availableProducts"
                  :key="product.id"
                  :label="productLabel(product)"
                  :value="product.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="数量">
              <el-input-number
                v-model="quantity"
                :min="1"
                :max="selectedProduct?.stock ?? 1"
                :precision="0"
                :step="1"
                controls-position="right"
                :disabled="!currentSale.canAcceptItems"
                style="width: 130px"
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                native-type="button"
                :loading="entering"
                :disabled="!currentSale.canAcceptItems"
                @click="handleAddItem"
              >
                加入清单
              </el-button>
            </el-form-item>
          </el-form>
          <p v-if="currentSale.status !== 'PENDING'" class="locked-tip">
            订单已结束，明细已锁定。请选择现金、微信或支付宝收款，或先挂单稍后恢复。
          </p>
        </section>

        <section class="cart-section">
          <div class="section-heading">
            <h3>购物清单</h3>
            <span class="text-muted">共 {{ currentSale.items.length }} 行商品</span>
          </div>
          <el-table :data="currentSale.items" border stripe empty-text="尚未加入商品">
            <el-table-column prop="productName" label="商品" min-width="260" />
            <el-table-column label="单价" width="130" align="right">
              <template #default="{ row }">{{ formatPrice(row.price) }}</template>
            </el-table-column>
            <el-table-column prop="quantity" label="数量" width="100" align="center" />
            <el-table-column label="小计" width="150" align="right">
              <template #default="{ row }">{{ formatPrice(row.subtotal) }}</template>
            </el-table-column>
          </el-table>
        </section>

        <section class="settlement">
          <div class="total-block">
            <span>{{ currentSale.status === 'PENDING' ? '当前合计' : '应付金额' }}</span>
            <strong>{{ formatPrice(currentSale.totalAmount) }}</strong>
          </div>
          <div class="settlement-actions">
            <el-button
              v-if="currentSale.canEnd"
              type="warning"
              size="large"
              :loading="ending"
              @click="handleEndSale"
            >
              结束订单
            </el-button>
            <el-button
              v-if="currentSale.status === 'ENDED'"
              size="large"
              @click="handleHold"
            >
              挂单
            </el-button>
            <el-button
              v-if="currentSale.canPay"
              type="primary"
              size="large"
              @click="payVisible = true"
            >
              收款
            </el-button>
          </div>
        </section>
      </template>
    </el-card>

    <SalePayDialog
      v-if="currentSale"
      v-model="payVisible"
      :sale-id="currentSale.saleId"
      :sale-no="currentSale.saleNo"
      :total-amount="currentSale.totalAmount"
      @paid="handlePaid"
    />
  </div>
</template>

<style scoped>
.card-header,
.title-group,
.header-actions,
.sale-status-bar,
.section-heading,
.settlement,
.settlement-actions {
  display: flex;
  align-items: center;
}

.card-header,
.section-heading,
.settlement {
  justify-content: space-between;
}

.card-header {
  gap: 16px;
}

.title-group,
.header-actions,
.settlement-actions {
  gap: 10px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
}

.sale-status-bar {
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
  padding: 14px 18px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

.sale-status-bar > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sale-status-bar .label {
  color: #909399;
  font-size: 13px;
}

.product-picker h3,
.cart-section h3 {
  margin: 0 0 14px;
  font-size: 16px;
}

.locked-tip {
  margin: 0;
  color: #b88230;
}

.cart-section {
  margin-top: 22px;
}

.settlement {
  gap: 24px;
  margin-top: 20px;
  padding: 20px 24px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

.total-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #606266;
}

.total-block strong {
  color: #f56c6c;
  font-size: 30px;
  line-height: 1;
}

@media (max-width: 900px) {
  .card-header,
  .sale-status-bar,
  .settlement {
    align-items: stretch;
    flex-direction: column;
  }

  .header-actions,
  .settlement-actions {
    flex-wrap: wrap;
  }
}
</style>
