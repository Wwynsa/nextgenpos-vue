<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

/** el-menu 的 default-active 跟着当前路由走，保证刷新后菜单高亮正确 */
const activeMenu = computed(() => route.path)
</script>

<template>
  <el-container class="app-layout">
    <el-header class="app-header">
      <div class="app-brand">NextGenPOS MIS <span>· mis-vue</span></div>
      <el-menu
        class="app-menu"
        mode="horizontal"
        router
        :default-active="activeMenu"
        :ellipsis="false"
      >
        <el-menu-item index="/">首页</el-menu-item>
        <el-menu-item index="/categories">商品分类</el-menu-item>
        <el-menu-item index="/products">商品管理</el-menu-item>
        <el-menu-item index="/dashboard">数据仪表盘</el-menu-item>
        <el-menu-item index="/sale/checkout">收银台</el-menu-item>
        <el-menu-item index="/sale/unpaid">挂单管理</el-menu-item>
        <el-menu-item index="/sale/returns">退货管理</el-menu-item>
        <el-menu-item index="/files">图片资源</el-menu-item>
      </el-menu>
    </el-header>

    <el-main class="app-main">
      <router-view />
    </el-main>
  </el-container>
</template>

<style scoped>
.app-layout {
  min-height: 100%;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 24px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
}

.app-brand {
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
  white-space: nowrap;
}

.app-brand span {
  font-size: 13px;
  font-weight: 400;
  color: #909399;
}

.app-menu {
  flex: 1;
  border-bottom: none;
}

.app-main {
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: 20px 24px 40px;
}
</style>
