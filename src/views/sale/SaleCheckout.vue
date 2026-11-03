<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, h, onMounted, ref } from 'vue'

import { fetchProductPage } from '@/api/product'
import { createSale } from '@/api/sale'
import type { Product } from '@/types/product'
import type { CreateSaleItemRequest, SaleDetail } from '@/types/sale'
import { formatPrice } from '@/utils/format'

interface CartLine {
  productId: number
  productName: string
  unit: string | null
  price: number
  priceCents: number
  quantity: number
  stock: number
}

const products = ref<Product[]>([])
const loadingProducts = ref(false)
const selectedProductId = ref<number | null>(null)
const addQuantity = ref<number | null>(1)
const cart = ref<CartLine[]>([])
const cashTendered = ref<number | null>(null)
const submitting = ref(false)

const availableProducts = computed(() =>
  products.value.filter((product) => product.status === 1 && product.stock > 0),
)

const selectedProduct = computed(
  () => availableProducts.value.find((product) => product.id === selectedProductId.value) ?? null,
)

const totalCents = computed(() =>
  cart.value.reduce((total, line) => total + line.priceCents * line.quantity, 0),
)

const totalAmount = computed(() => totalCents.value / 100)

function toCents(amount: number): number {
  return Math.round(amount * 100)
}

function formatProductOption(product: Product): string {
  return `${product.name} · ${formatPrice(product.price)} · 库存 ${product.stock}`
}

async function loadProducts(): Promise<void> {
  loadingProducts.value = true
  try {
    const result = await fetchProductPage({
      status: 1,
      pageNum: 1,
      pageSize: 100,
    })
    products.value = result.list
    if (
      selectedProductId.value !== null &&
      !availableProducts.value.some((product) => product.id === selectedProductId.value)
    ) {
      selectedProductId.value = null
    }
  } catch {
    // 错误提示由 request.ts 拦截器统一弹出
  } finally {
    loadingProducts.value = false
  }
}

function handleProductChange(): void {
  addQuantity.value = 1
}

function handleAddLine(): void {
  const product = selectedProduct.value
  const quantity = addQuantity.value
  if (!product) {
    ElMessage.warning('请先选择商品')
    return
  }
  if (quantity === null || !Number.isInteger(quantity) || quantity <= 0) {
    ElMessage.warning('购买数量必须为正整数')
    return
  }

  const currentLine = cart.value.find((line) => line.productId === product.id)
  const nextQuantity = (currentLine?.quantity ?? 0) + quantity
  if (nextQuantity > product.stock) {
    ElMessage.warning(`商品库存不足，当前库存 ${product.stock}`)
    return
  }

  if (currentLine) {
    currentLine.quantity = nextQuantity
  } else {
    cart.value.push({
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      price: product.price,
      priceCents: toCents(product.price),
      quantity,
      stock: product.stock,
    })
  }
  addQuantity.value = 1
  ElMessage.success('商品已加入清单')
}

function handleRemoveLine(index: number): void {
  cart.value.splice(index, 1)
}

async function handleClear(): Promise<void> {
  if (cart.value.length === 0) return
  try {
    await ElMessageBox.confirm('确定清空当前购物清单并重新开始吗？', '清空清单', {
      type: 'warning',
      confirmButtonText: '清空',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  resetCheckout(false)
  ElMessage.success('购物清单已清空')
}

function resetCheckout(clearCash = true): void {
  cart.value = []
  selectedProductId.value = null
  addQuantity.value = 1
  if (clearCash) {
    cashTendered.value = null
  }
}

function showSuccess(result: SaleDetail): Promise<unknown> {
  const content = h('div', { class: 'sale-success-detail' }, [
    h('p', [h('strong', '销售单号：'), result.saleNo]),
    h('p', [h('strong', '应付金额：'), formatPrice(result.totalAmount)]),
    h('p', [h('strong', '实收现金：'), formatPrice(result.cashTendered)]),
    h('p', { class: 'change-amount' }, [
      h('strong', '找零金额：'),
      formatPrice(result.changeAmount),
    ]),
  ])
  return ElMessageBox.alert(content, '收银成功', {
    type: 'success',
    confirmButtonText: '继续收银',
  })
}

async function handleCheckout(): Promise<void> {
  if (cart.value.length === 0) {
    ElMessage.warning('购物清单为空，请先加入商品')
    return
  }
  if (cashTendered.value === null) {
    ElMessage.warning('请输入实收现金')
    return
  }

  const cashCents = toCents(cashTendered.value)
  if (cashCents < totalCents.value) {
    ElMessage.warning('实收金额不足')
    return
  }

  const items: CreateSaleItemRequest[] = cart.value.map((line) => ({
    productId: line.productId,
    quantity: line.quantity,
  }))

  submitting.value = true
  try {
    const result = await createSale({
      items,
      cashTendered: cashCents / 100,
    })
    resetCheckout()
    void loadProducts()
    await showSuccess(result)
  } catch {
    // 后端业务错误（库存不足/现金不足等）已由 request.ts 统一弹出 ElMessage
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  void loadProducts()
})
</script>

<template>
  <div class="checkout-page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <div>
            <span class="page-title">收银台</span>
            <el-tag type="success" effect="plain" disable-transitions>现金支付</el-tag>
          </div>
          <span class="text-muted">选择商品 → 核对清单 → 输入实收 → 结账</span>
        </div>
      </template>

      <el-alert
        title="本收银台仅支持现金支付，结账成功后会立即扣减商品库存。"
        type="info"
        :closable="false"
        show-icon
        class="checkout-alert"
      />

      <section class="product-picker">
        <h3>选择商品</h3>
        <el-form inline @submit.prevent="handleAddLine">
          <el-form-item label="商品">
            <el-select
              v-model="selectedProductId"
              filterable
              clearable
              placeholder="按名称搜索商品"
              style="width: 430px"
              :loading="loadingProducts"
              @change="handleProductChange"
            >
              <el-option
                v-for="product in availableProducts"
                :key="product.id"
                :label="formatProductOption(product)"
                :value="product.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="数量">
            <el-input-number
              v-model="addQuantity"
              :min="1"
              :max="selectedProduct?.stock ?? 1"
              :precision="0"
              :step="1"
              controls-position="right"
              style="width: 130px"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" native-type="submit">
              <el-icon><Plus /></el-icon>
              加入清单
            </el-button>
          </el-form-item>
        </el-form>
        <p v-if="selectedProduct" class="product-hint">
          当前商品：{{ selectedProduct.name }}，单价
          {{ formatPrice(selectedProduct.price) }}，可用库存 {{ selectedProduct.stock }}
          {{ selectedProduct.unit ?? '' }}
        </p>
        <p v-else class="text-muted">仅展示上架且库存大于 0 的商品。</p>
      </section>

      <section class="cart-section">
        <div class="section-heading">
          <h3>购物清单</h3>
          <el-button :disabled="cart.length === 0 || submitting" @click="handleClear">
            <el-icon><Delete /></el-icon>
            清空重开
          </el-button>
        </div>

        <el-table :data="cart" border stripe empty-text="尚未加入商品">
          <el-table-column prop="productName" label="商品" min-width="240" />
          <el-table-column label="单价" width="130" align="right">
            <template #default="{ row }">{{ formatPrice(row.price) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="100" align="center" />
          <el-table-column label="小计" width="140" align="right">
            <template #default="{ row }">
              {{ formatPrice((row.priceCents * row.quantity) / 100) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template #default="{ $index }">
              <el-button
                link
                type="danger"
                :disabled="submitting"
                @click="handleRemoveLine($index)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <section class="settlement">
        <div class="total-block">
          <span>合计金额</span>
          <strong>{{ formatPrice(totalAmount) }}</strong>
        </div>
        <div class="cash-block">
          <el-form label-width="92px" @submit.prevent="handleCheckout">
            <el-form-item label="实收现金">
              <el-input-number
                v-model="cashTendered"
                :min="0"
                :precision="2"
                :step="10"
                :disabled="submitting"
                placeholder="请输入实收金额"
                controls-position="right"
                style="width: 210px"
              />
              <span class="cash-unit">元</span>
            </el-form-item>
          </el-form>
          <el-button
            type="primary"
            size="large"
            :loading="submitting"
            :disabled="cart.length === 0"
            @click="handleCheckout"
          >
            结账
          </el-button>
        </div>
      </section>
    </el-card>
  </div>
</template>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.page-title {
  margin-right: 12px;
  font-size: 18px;
  font-weight: 600;
}

.checkout-alert {
  margin-bottom: 20px;
}

.product-picker h3,
.cart-section h3 {
  margin: 0 0 14px;
  font-size: 16px;
}

.product-hint {
  margin: -4px 0 0;
  color: #606266;
}

.cart-section {
  margin-top: 24px;
}

.section-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.settlement {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.cash-block {
  display: flex;
  align-items: center;
  gap: 16px;
}

.cash-block :deep(.el-form-item) {
  margin-bottom: 0;
}

.cash-unit {
  margin-left: 8px;
  color: #606266;
}

:deep(.sale-success-detail p) {
  margin: 10px 0;
}

:deep(.sale-success-detail .change-amount) {
  color: #f56c6c;
  font-size: 18px;
}

@media (max-width: 900px) {
  .settlement {
    align-items: stretch;
    flex-direction: column;
  }

  .cash-block {
    flex-wrap: wrap;
  }
}
</style>
