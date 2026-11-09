<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, h, ref, watch } from 'vue'

import { makePayment } from '@/api/sale'
import type { SaleDetail } from '@/types/sale'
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

const cashTendered = ref<number | null>(null)
const submitting = ref(false)

const totalCents = computed(() => Math.round(props.totalAmount * 100))
const cashCents = computed(() =>
  cashTendered.value === null ? 0 : Math.round(cashTendered.value * 100),
)
const canSubmit = computed(
  () => cashTendered.value !== null && cashCents.value >= totalCents.value && !submitting.value,
)
const quickAmounts = computed(() => {
  const candidates = [totalCents.value, 5000, 10000, 20000]
  return [...new Set(candidates)].map((cents) => cents / 100)
})

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      cashTendered.value = null
    }
  },
)

function close(): void {
  if (!submitting.value) {
    emit('update:modelValue', false)
  }
}

function beforeClose(done: () => void): void {
  if (!submitting.value) done()
}

async function handlePay(): Promise<void> {
  if (cashTendered.value === null) {
    ElMessage.warning('请输入实收现金')
    return
  }
  if (cashCents.value < totalCents.value) {
    ElMessage.warning('实收现金不足')
    return
  }

  submitting.value = true
  try {
    const result = await makePayment(props.saleId, {
      cashTendered: cashCents.value / 100,
    })
    emit('update:modelValue', false)
    const content = h('div', { class: 'sale-pay-success' }, [
      h('p', [h('strong', '销售单号：'), result.saleNo]),
      h('p', [h('strong', '应付金额：'), formatPrice(result.totalAmount)]),
      h('p', [h('strong', '实收现金：'), formatPrice(result.payment?.cashTendered ?? 0)]),
      h('p', { class: 'change-line' }, [
        h('strong', '找零金额：'),
        formatPrice(result.payment?.changeAmount ?? 0),
      ]),
    ])
    await ElMessageBox.alert(content, '收款成功', {
      type: 'success',
      confirmButtonText: '完成',
    })
    emit('paid', result)
  } catch {
    // 后端错误由 request.ts 统一提示；支付失败时订单保持 ENDED。
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="现金收款"
    width="520px"
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    :before-close="beforeClose"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="pay-summary">
      <p>订单号：{{ saleNo }}</p>
      <div class="pay-total">
        <span>应付金额</span>
        <strong>{{ formatPrice(totalAmount) }}</strong>
      </div>
    </div>

    <el-form label-width="92px" @submit.prevent="handlePay">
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

    <div class="quick-amounts">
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

    <p v-if="cashTendered !== null && cashCents < totalCents" class="insufficient">
      实收金额不足，还差 {{ formatPrice((totalCents - cashCents) / 100) }}
    </p>

    <template #footer>
      <el-button :disabled="submitting" @click="close">取消</el-button>
      <el-button type="primary" :loading="submitting" :disabled="!canSubmit" @click="handlePay">
        确认收款
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.pay-summary {
  margin-bottom: 20px;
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

:deep(.sale-pay-success p) {
  margin: 10px 0;
}

:deep(.sale-pay-success .change-line) {
  color: #f56c6c;
  font-size: 18px;
}

@media (max-width: 600px) {
  .quick-amounts,
  .insufficient {
    padding-left: 0;
    margin-left: 0;
  }
}
</style>
