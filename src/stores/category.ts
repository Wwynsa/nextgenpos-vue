import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { fetchCategoryList } from '@/api/category'
import type { Category, CategoryOption } from '@/types/category'

/**
 * 分类字典 store。
 *
 * 为什么值得放 Pinia：分类列表被三处用到 —— 分类管理页的表格、商品页的分类筛选下拉、
 * 商品新增/修改表单的分类下拉。这是典型的“多页面共享字典数据”，
 * 缓存在 store 里并用 loaded 标记，可以避免每个页面重复请求同一个接口。
 * 注意：具体的增删改交互仍然留在各自的组件里，store 只负责数据与加载状态，
 * 不要把组件的业务逻辑全塞进 Pinia。
 */
export const useCategoryStore = defineStore('category', () => {
  const categories = ref<Category[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const loadError = ref('')

  /** 全部分类（含已停用，文案上加提示），给商品表单的分类下拉用 */
  const categoryOptions = computed<CategoryOption[]>(() =>
    categories.value.map((item) => ({
      label: item.status === 1 ? item.name : `${item.name}（已停用）`,
      value: item.id,
    })),
  )

  /** 只保留启用状态的分类，给商品列表的筛选下拉用 */
  const enabledCategoryOptions = computed<CategoryOption[]>(() =>
    categories.value
      .filter((item) => item.status === 1)
      .map((item) => ({ label: item.name, value: item.id })),
  )

  /**
   * 加载分类列表。
   * 已加载过就直接复用缓存；增删改之后需要拿到最新数据时传 force = true。
   * 失败时只记录 loadError 不向外抛异常 —— 错误提示已经由 request.ts 统一弹出，
   * 这里再抛一次会导致页面出现重复提示。
   */
  async function loadCategories(force = false): Promise<Category[]> {
    if (loaded.value && !force) {
      return categories.value
    }
    loading.value = true
    loadError.value = ''
    try {
      categories.value = await fetchCategoryList()
      loaded.value = true
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : '加载分类列表失败'
    } finally {
      loading.value = false
    }
    return categories.value
  }

  /** 清空缓存（例如后续加入登录/切换用户时使用） */
  function reset(): void {
    categories.value = []
    loaded.value = false
    loading.value = false
    loadError.value = ''
  }

  return {
    categories,
    loading,
    loaded,
    loadError,
    categoryOptions,
    enabledCategoryOptions,
    loadCategories,
    reset,
  }
})
