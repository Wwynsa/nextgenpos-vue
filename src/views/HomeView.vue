<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { useCategoryStore } from '@/stores'

const router = useRouter()
const categoryStore = useCategoryStore()

const techStack = [
  'Vite',
  'Vue 3 组合式 API',
  'TypeScript',
  'Vue Router',
  'Pinia',
  'Element Plus',
  'Axios',
  'ESLint + Prettier',
  'Vitest + Vue Test Utils',
]

onMounted(() => {
  // 首页顺手做一次连通性自检：分类接口能通说明 proxy 与后端都正常
  void categoryStore.loadCategories()
})
</script>

<template>
  <div>
    <el-card shadow="never">
      <template #header>NextGenPOS 第二迭代 · 前端 mis-vue</template>
      <p>
        本页面前端通过 Axios 统一封装访问 mis-server 的 <strong>/api</strong> 接口， 完成商品分类
        Category 与商品 Product 的增删改查、分页、按分类筛选、关键字查询与按 itemId 精确查询。
      </p>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="接口前缀">/api（Axios baseURL）</el-descriptions-item>
        <el-descriptions-item label="后端地址">http://localhost:8080</el-descriptions-item>
        <el-descriptions-item label="跨域方案">Vite dev-server proxy</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card shadow="never" class="mt-16">
      <template #header>后端连通性自检</template>
      <el-alert
        v-if="categoryStore.loadError"
        type="warning"
        :closable="false"
        show-icon
        title="读取分类列表失败"
        :description="`${categoryStore.loadError}。请确认 mis-server 已在 8080 端口启动，并已执行 sql/schema.sql 与 sql/seed_data.sql。`"
      />
      <el-descriptions v-else :column="2" border>
        <el-descriptions-item label="GET /api/categories">
          {{ categoryStore.loading ? '请求中…' : '请求成功' }}
        </el-descriptions-item>
        <el-descriptions-item label="分类条数">
          {{ categoryStore.categories.length }}
        </el-descriptions-item>
        <el-descriptions-item label="启用的分类">
          {{ categoryStore.enabledCategoryOptions.length }}
        </el-descriptions-item>
        <el-descriptions-item label="数据来源">
          Pinia store（useCategoryStore）
        </el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-row :gutter="16" class="mt-16">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>商品分类 Category</template>
          <p>分类列表查询、新增、修改、删除，全部 CRUD 在同一个组件内完成。</p>
          <el-button type="primary" @click="router.push('/categories')">进入分类管理</el-button>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>商品 Product</template>
          <p>分页列表、关键字与分类筛选、itemId 精确查询、新增/修改/删除。</p>
          <el-button type="primary" @click="router.push('/products')">进入商品管理</el-button>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="mt-16">
      <template #header>本迭代用到的前端技术</template>
      <el-tag v-for="item in techStack" :key="item" class="tech-tag" type="info" effect="plain">
        {{ item }}
      </el-tag>
    </el-card>
  </div>
</template>

<style scoped>
p {
  margin: 0 0 12px;
  line-height: 1.7;
  color: #606266;
}

.tech-tag {
  margin: 0 8px 8px 0;
}
</style>
