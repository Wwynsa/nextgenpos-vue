import type {
  CategoryQuantityItem,
  CategorySalesItem,
  CategorySalesQuery,
  MonthlyCategoryQuantityQuery,
  MonthlySalesItem,
} from '@/types/dashboard'
import { get } from '@/utils/request'

export function fetchCategorySales(query: CategorySalesQuery): Promise<CategorySalesItem[]> {
  return get<CategorySalesItem[]>('/dashboard/category-sales', query)
}

export function fetchYearlySales(year: number): Promise<MonthlySalesItem[]> {
  return get<MonthlySalesItem[]>('/dashboard/yearly-sales', { year })
}

export function fetchMonthlyCategoryQuantity(
  query: MonthlyCategoryQuantityQuery,
): Promise<CategoryQuantityItem[]> {
  return get<CategoryQuantityItem[]>('/dashboard/monthly-category-quantity', query)
}
