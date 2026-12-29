<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, h, ref, watch } from 'vue'

import {
  confirmMobilePayment,
  getPricingOptions,
  makePayment,
  startMobilePayment,
} from '@/api/sale'
import type {
  MobilePaymentStart,
  PaymentMethod,
  PricingOption,
  SaleDetail,
} from '@/types/sale'
import { formatPrice } from '@/utils/format'

const props = defineProps<{
  modelValue: boolean
  saleId: number
  saleNo: string
  totalAmount: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  paid: [sale: SaleDetail]
}>()

const method = ref<PaymentMethod>('CASH')
const cashTendered = ref<number | null>(null)
const mobilePayment = ref<MobilePaymentStart | null>(null)
const pricingOptions = ref<PricingOption[]>([])
const selectedPricingCode = ref('ORIGINAL')
const loadingPricing = ref(false)
const submitting = ref(false)

const methodOptions: Array<{
  value: PaymentMethod
  label: string
  caption: string
}> = [
  { value: 'CASH', label: '现金', caption: '输入实收金额并计算找零' },
  { value: 'WECHAT', label: '微信支付', caption: '微信 Native 扫码支付' },
  { value: 'ALIPAY', label: '支付宝', caption: '支付宝沙箱网页支付' },
]

const selectedPricing = computed(
  () =>
    pricingOptions.value.find((option) => option.strategyCode === selectedPricingCode.value) ??
    null,
)
const payableCents = computed(() =>
  Math.round((selectedPricing.value?.finalAmount ?? props.totalAmount) * 100),
)
const cashCents = computed(() =>
  cashTendered.value === null ? 0 : Math.round(cashTendered.value * 100),
)
const canPay = computed(() => {
  if (submitting.value || loadingPricing.value || !selectedPricing.value) return false
  if (method.value !== 'CASH') return true
  return cashTendered.value !== null && cashCents.value >= payableCents.value
})
const quickAmounts = computed(() => {
  const candidates = [payableCents.value, 10000, 20000, 50000]
  return [...new Set(candidates)].map((cents) => cents / 100)
})
const methodLabel = computed(
  () => methodOptions.find((option) => option.value === method.value)?.label ?? '',
)
const actionLabel = computed(() => {
  if (mobilePayment.value) return '我已完成支付'
  if (method.value === 'CASH') return '确认收款'
  return `创建${methodLabel.value}支付订单`
})

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      reset()
      void loadPricingOptions()
    }
  },
  { immediate: true },
)

function reset(): void {
  method.value = 'CASH'
  cashTendered.value = null
  mobilePayment.value = null
  pricingOptions.value = []
  selectedPricingCode.value = 'ORIGINAL'
  loadingPricing.value = false
}

async function loadPricingOptions(): Promise<void> {
  loadingPricing.value = true
  try {
    pricingOptions.value = await getPricingOptions(props.saleId)
    const best = pricingOptions.value.find((option) => option.strategyCode === 'BEST_PRICE')
    const original = pricingOptions.value.find((option) => option.strategyCode === 'ORIGINAL')
    selectedPricingCode.value = best?.strategyCode ?? original?.strategyCode ?? 'ORIGINAL'
  } catch {
    pricingOptions.value = [
      {
        strategyCode: 'ORIGINAL',
        strategyName: '原价结算',
        originalAmount: props.totalAmount,
        discountAmount: 0,
        finalAmount: props.totalAmount,
        detail: '优惠策略加载失败，按原价结算',
      },
    ]
    selectedPricingCode.value = 'ORIGINAL'
  } finally {
    loadingPricing.value = false
  }
}

function close(): void {
  if (!submitting.value) {
    emit('update:modelValue', false)
  }
}

function beforeClose(done: () => void): void {
  if (!submitting.value) done()
}

function selectMethod(value: PaymentMethod): void {
  if (submitting.value || mobilePayment.value) return
  method.value = value
  cashTendered.value = null
}

function selectPricing(code: string): void {
  if (submitting.value || mobilePayment.value) return
  selectedPricingCode.value = code
}

async function handlePay(): Promise<void> {
  if (method.value === 'CASH') {
    await handleCashPayment()
    return
  }
  if (mobilePayment.value) {
    await handleMobileConfirm()
    return
  }
  await handleMobileStart()
}

async function handleCashPayment(): Promise<void> {
  if (cashTendered.value === null) {
    ElMessage.warning('请输入实收现金')
    return
  }
  if (cashCents.value < payableCents.value) {
    ElMessage.warning('实收现金不足')
    return
  }

  submitting.value = true
  try {
    const result = await makePayment(props.saleId, {
      method: 'CASH',
      cashTendered: cashCents.value / 100,
      pricingStrategyCode: selectedPricingCode.value,
    })
    await showSuccess(result)
  } catch {
    // request.ts 统一提示；失败时订单保持 ENDED。
  } finally {
    submitting.value = false
  }
}

async function handleMobileStart(): Promise<void> {
  if (method.value === 'CASH') return
  submitting.value = true
  try {
    mobilePayment.value = await startMobilePayment(props.saleId, {
      method: method.value,
      pricingStrategyCode: selectedPricingCode.value,
    })
    ElMessage.success('支付订单已创建，请完成扫码后确认')
  } catch {
    // request.ts 统一提示
  } finally {
    submitting.value = false
  }
}

async function handleMobileConfirm(): Promise<void> {
  if (method.value === 'CASH') return
  submitting.value = true
  try {
    const result = await confirmMobilePayment(props.saleId, {
      method: method.value,
      pricingStrategyCode: selectedPricingCode.value,
    })
    await showSuccess(result)
  } catch {
    // 未支付或渠道未确认时订单仍保持 ENDED。
  } finally {
    submitting.value = false
  }
}

async function copyPaymentUrl(): Promise<void> {
  const url = mobilePayment.value?.paymentUrl
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('支付宝沙箱收银台链接已复制')
  } catch {
    ElMessage.warning('复制失败，请手动选择链接复制')
  }
}

async function showSuccess(result: SaleDetail): Promise<void> {
  emit('update:modelValue', false)
  const payment = result.payment
  const rows = [
    h('p', [h('strong', '销售单号：'), result.saleNo]),
    h('p', [h('strong', '支付方式：'), payment ? methodName(payment.method) : '']),
    h('p', [h('strong', '订单原价：'), formatPrice(result.originalAmount)]),
    h('p', [h('strong', '优惠策略：'), result.pricingStrategyName]),
    h('p', [h('strong', '优惠金额：'), formatPrice(result.discountAmount)]),
    h('p', [h('strong', '最终实付：'), formatPrice(result.finalPaymentAmount)]),
  ]
  if (payment?.method === 'CASH') {
    rows.push(
      h('p', [h('strong', '实收现金：'), formatPrice(payment.cashTendered)]),
      h('p', { class: 'sale-pay-success-change' }, [
        h('strong', '找零金额：'),
        formatPrice(payment.changeAmount),
      ]),
    )
  } else if (payment) {
    rows.push(
      h('p', [h('strong', '支付订单号：'), payment.paymentOrderNo]),
      h('p', [h('strong', '渠道交易号：'), payment.channelTradeNo ?? '-']),
    )
  }
  const content = h('div', { class: 'sale-pay-success' }, rows)
  await ElMessageBox.alert(content, '收款成功', {
    type: 'success',
    confirmButtonText: '完成',
  })
  emit('paid', result)
}

function methodName(value: PaymentMethod): string {
  return methodOptions.find((option) => option.value === value)?.label ?? value
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="选择支付方式"
    width="580px"
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    :before-close="beforeClose"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="pay-summary">
      <p>订单号：{{ saleNo }}</p>
      <div class="original-total">
        <span>订单原价</span>
        <span>{{ formatPrice(totalAmount) }}</span>
      </div>
      <div class="pay-total">
        <span>优惠后应付</span>
        <strong>{{ formatPrice(payableCents / 100) }}</strong>
      </div>
    </div>

    <section v-loading="loadingPricing" class="pricing-section">
      <div class="pricing-heading">
        <span>选择优惠策略</span>
        <small>系统会自动计算可用优惠并优先选择最低应付</small>
      </div>
      <div class="pricing-options">
        <button
          v-for="option in pricingOptions"
          :key="option.strategyCode"
          type="button"
          class="pricing-option"
          :class="{
            active: selectedPricingCode === option.strategyCode,
            featured: option.strategyCode === 'BEST_PRICE',
          }"
          :disabled="submitting || mobilePayment !== null"
          @click="selectPricing(option.strategyCode)"
        >
          <span class="pricing-name">
            {{ option.strategyName }}
            <el-tag
              v-if="option.strategyCode === 'BEST_PRICE'"
              size="small"
              type="success"
              effect="plain"
            >
              自动推荐
            </el-tag>
          </span>
          <span class="pricing-detail">{{ option.detail }}</span>
          <span class="pricing-amount">
            优惠 {{ formatPrice(option.discountAmount) }}，应付
            <strong>{{ formatPrice(option.finalAmount) }}</strong>
          </span>
        </button>
      </div>
    </section>

    <div class="method-grid" :class="{ locked: mobilePayment !== null }">
      <button
        v-for="option in methodOptions"
        :key="option.value"
        type="button"
        class="method-card"
        :class="{ active: method === option.value }"
        :disabled="submitting || mobilePayment !== null"
        @click="selectMethod(option.value)"
      >
        <span class="method-name">{{ option.label }}</span>
        <span class="method-caption">{{ option.caption }}</span>
      </button>
    </div>

    <el-form
      v-if="method === 'CASH'"
      label-width="92px"
      class="cash-form"
      @submit.prevent="handlePay"
    >
      <el-form-item label="实收现金" required>
        <el-input-number
          v-model="cashTendered"
          :min="0"
          :precision="2"
          :step="1"
          :disabled="submitting"
          controls-position="right"
          placeholder="请输入实收金额"
          style="width: 220px"
        />
        <span class="unit">元</span>
      </el-form-item>
    </el-form>

    <div v-if="method === 'CASH'" class="quick-amounts">
      <span>快捷金额</span>
      <el-button
        v-for="amount in quickAmounts"
        :key="amount"
        size="small"
        :disabled="submitting"
        @click="cashTendered = amount"
      >
        {{ formatPrice(amount) }}
      </el-button>
    </div>

    <p
      v-if="method === 'CASH' && cashTendered !== null && cashCents < payableCents"
      class="insufficient"
    >
      实收金额不足，还差 {{ formatPrice((payableCents - cashCents) / 100) }}
    </p>

    <div v-if="method !== 'CASH' && !mobilePayment" class="mobile-tip">
      <template v-if="method === 'ALIPAY'">
        <p>创建支付宝订单后，在浏览器中打开沙箱收银台并登录沙箱买家账号完成付款。</p>
        <p>不需要安卓手机；电脑浏览器和 iPhone Safari 均可打开收银台链接。</p>
      </template>
      <template v-else>
        <p>点击下方按钮创建微信支付订单，系统会返回支付订单号与二维码内容。</p>
        <p>微信支付没有公开沙箱，当前使用 mock 模式验证项目内部流程。</p>
      </template>
    </div>

    <div v-if="mobilePayment" class="mobile-pending">
      <div class="pending-heading">
        <el-tag type="warning" effect="plain">等待渠道确认</el-tag>
        <span>{{ mobilePayment.message }}</span>
      </div>
      <dl>
        <dt>支付订单号</dt>
        <dd>{{ mobilePayment.paymentOrderNo }}</dd>
        <template v-if="mobilePayment.paymentUrl">
          <dt>沙箱收银台</dt>
          <dd class="browser-cashier">
            <a
              :href="mobilePayment.paymentUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="cashier-link"
            >
              打开支付宝沙箱收银台
            </a>
            <el-button size="small" plain @click="copyPaymentUrl">复制链接</el-button>
          </dd>
        </template>
        <template v-if="mobilePayment.qrCode">
          <dt>二维码内容</dt>
          <dd class="qr-content">{{ mobilePayment.qrCode }}</dd>
        </template>
      </dl>
      <p class="confirm-hint">
        完成支付后回到收银台点击“我已完成支付”，后端查询渠道成功才登记支付记录。
      </p>
    </div>

    <template #footer>
      <el-button :disabled="submitting" @click="close">取消</el-button>
      <el-button
        type="primary"
        :loading="submitting"
        :disabled="!canPay"
        @click="handlePay"
      >
        {{ actionLabel }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.pay-summary {
  margin-bottom: 18px;
  padding: 16px 18px;
  background: #f5f7fa;
  border-radius: 8px;
}

.pay-summary p {
  margin: 0 0 12px;
  color: #606266;
}

.pay-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.pay-total strong {
  color: #f56c6c;
  font-size: 30px;
}

.original-total {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  color: #909399;
  font-size: 13px;
}

.pricing-section {
  margin-bottom: 18px;
}

.pricing-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  color: #303133;
  font-weight: 600;
}

.pricing-heading small {
  color: #909399;
  font-size: 12px;
  font-weight: 400;
}

.pricing-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.pricing-option {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-height: 88px;
  padding: 11px 12px;
  color: #303133;
  text-align: left;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
}

.pricing-option:hover:not(:disabled) {
  border-color: #67c23a;
}

.pricing-option.active {
  background: #f0f9eb;
  border-color: #67c23a;
  box-shadow: 0 0 0 1px #67c23a inset;
}

.pricing-option.featured:not(.active) {
  background: #fafcff;
  border-color: #c6e2ff;
}

.pricing-option:disabled {
  cursor: not-allowed;
  opacity: 0.72;
}

.pricing-name {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
}

.pricing-detail {
  color: #909399;
  font-size: 12px;
  line-height: 1.35;
}

.pricing-amount {
  color: #606266;
  font-size: 12px;
}

.pricing-amount strong {
  color: #f56c6c;
  font-size: 15px;
}

.method-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 20px;
}

.method-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 12px;
  text-align: left;
  color: #303133;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.method-card:hover:not(:disabled) {
  border-color: #409eff;
}

.method-card.active {
  background: #ecf5ff;
  border-color: #409eff;
  box-shadow: 0 0 0 1px #409eff inset;
}

.method-card:disabled {
  cursor: not-allowed;
  opacity: 0.72;
}

.method-name {
  font-size: 15px;
  font-weight: 600;
}

.method-caption {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
}

.cash-form {
  margin-top: 4px;
}

.unit {
  margin-left: 8px;
  color: #606266;
}

.quick-amounts {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-left: 92px;
  color: #606266;
}

.quick-amounts > span {
  margin-right: 4px;
}

.insufficient {
  margin: 12px 0 0 92px;
  color: #f56c6c;
}

.mobile-tip {
  padding: 14px 16px;
  color: #606266;
  background: #f4f4f5;
  border-radius: 8px;
}

.mobile-tip p {
  margin: 5px 0;
}

.mobile-pending {
  padding: 16px;
  background: #fff8e6;
  border: 1px solid #faecd8;
  border-radius: 8px;
}

.pending-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  color: #8a5a00;
}

.mobile-pending dl {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 10px 12px;
  margin: 0;
}

.mobile-pending dt {
  color: #909399;
}

.mobile-pending dd {
  margin: 0;
  word-break: break-all;
}

.qr-content {
  max-height: 70px;
  overflow: auto;
  padding: 8px;
  font-family: Consolas, monospace;
  font-size: 12px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.browser-cashier {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.cashier-link {
  color: #1677ff;
  font-weight: 600;
  text-decoration: none;
}

.cashier-link:hover {
  text-decoration: underline;
}

.confirm-hint {
  margin: 14px 0 0;
  color: #8a5a00;
  font-size: 13px;
}

:deep(.sale-pay-success p) {
  margin: 10px 0;
}

:deep(.sale-pay-success-change) {
  color: #f56c6c;
  font-size: 18px;
}

@media (max-width: 600px) {
  .method-grid,
  .pricing-options {
    grid-template-columns: 1fr;
  }

  .quick-amounts,
  .insufficient {
    padding-left: 0;
    margin-left: 0;
  }
}
</style>
