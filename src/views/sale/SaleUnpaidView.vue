<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getUnpaidSales } from '@/api/sale'
import type { SaleStatus, UnpaidSale } from '@/types/sale'
import { formatDateTime, formatPrice } from '@/utils/format'

type UnpaidStatus = Exclude<SaleStatus, 'PAID'>

const router = useRouter()
const rows = ref<UnpaidSale[]>([])
const loading = ref(false)
const page = reactive({ pageNum: 1, pageSize: 10, total: 0 })
const search = reactive<{ status: UnpaidStatus | ''; keyword: string }>({
  status: '',
  keyword: '',
})

const totalPages = computed(() => Math.max(1, Math.ceil(page.total / page.pageSize)))

async function loadPage(): Promise<void> {
  loading.value = true
  try {
    const result = await getUnpaidSales({
      status: search.status || undefined,
      keyword: search.keyword.trim() || undefined,
      pageNum: page.pageNum,
      pageSize: page.pageSize,
    })
    rows.value = result.list
    page.total = result.total
    page.pageNum = result.pageNum
    page.pageSize = result.pageSize
  } catch {
    // request.ts 统一提示
  } finally {
    loading.value = false
  }
}

function handleSearch(): void {
  page.pageNum = 1
  void loadPage()
}

function handleReset(): void {
  search.status = ''
  search.keyword = ''
  page.pageNum = 1
  void loadPage()
}

function handleResume(row: UnpaidSale): void {
  void router.push({
    path: '/sale/checkout',
    query: { saleId: row.saleId },
  })
}

onMounted(() => {
  void loadPage()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="card-header">
        <div>
          <span class="page-title">挂单管理</span>
          <el-tag type="warning" effect="plain" disable-transitions>未支付订单</el-tag>
        </div>
        <el-button type="primary" @click="router.push('/sale/checkout')">返回收银台</el-button>
      </div>
    </template>

    <el-alert
      title="PENDING 订单可继续录入，ENDED 订单可直接恢复收款。挂单期间不扣减库存。"
      type="info"
      :closable="false"
      show-icon
      class="page-alert"
    />

    <el-form inline @submit.prevent="handleSearch">
      <el-form-item label="订单状态">
        <el-select v-model="search.status" clearable placeholder="全部未支付" style="width: 150px">
          <el-option label="录入中" value="PENDING" />
          <el-option label="待支付" value="ENDED" />
        </el-select>
      </el-form-item>
      <el-form-item label="关键词">
        <el-input
          v-model="search.keyword"
          clearable
          placeholder="单号或商品名称"
          style="width: 240px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="handleSearch">
          <el-icon><Search /></el-icon>
          查询
        </el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border stripe empty-text="暂无未支付订单">
      <el-table-column prop="saleNo" label="销售单号" min-width="230" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'PENDING' ? 'info' : 'warning'" disable-transitions>
            {{ row.status === 'PENDING' ? '录入中' : '待支付' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="开单时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column prop="itemCount" label="件数" width="80" align="right" />
      <el-table-column
        prop="itemSummary"
        label="明细摘要"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column label="当前总额" width="140" align="right">
        <template #default="{ row }">{{ formatPrice(row.totalAmount) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="center">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleResume(row)">
            {{ row.status === 'PENDING' ? '继续录入' : '继续支付' }}
          </el-button>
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
        layout="total, sizes, prev, pager, next, jumper"
        background
        @current-change="loadPage"
        @size-change="handleSearch"
      />
    </div>
  </el-card>
</template>

<style scoped>
.card-header,
.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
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
</style>
