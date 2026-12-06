import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

import HomeView from '@/views/HomeView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: '首页' },
  },
  {
    // 分类管理页使用路由懒加载，尽量拆分首屏体积
    path: '/categories',
    name: 'categories',
    component: () => import('@/views/CategoryView.vue'),
    meta: { title: '商品分类管理' },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/ProductView.vue'),
    meta: { title: '商品管理' },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { title: '数据仪表盘' },
  },
  {
    path: '/sale/checkout',
    name: 'sale-checkout',
    component: () => import('@/views/sale/SaleCheckout.vue'),
    meta: { title: '收银台' },
  },
  {
    path: '/sale/unpaid',
    name: 'sale-unpaid',
    component: () => import('@/views/sale/SaleUnpaidView.vue'),
    meta: { title: '挂单管理' },
  },
  {
    path: '/sale/returns',
    name: 'sale-returns',
    component: () => import('@/views/sale/SaleReturnView.vue'),
    meta: { title: '退货管理' },
  },
  {
    path: '/files',
    name: 'files',
    component: () => import('@/views/FileAssetView.vue'),
    meta: { title: '图片资源管理' },
  },
  {
    // 兜底：未匹配的地址回首页
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} · NextGenPOS MIS` : 'NextGenPOS MIS'
})

export default router
