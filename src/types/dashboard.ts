export interface CategorySalesItem {
  categoryId: number
  categoryName: string
  salesAmount: number
}

export interface MonthlySalesItem {
  month: number
  salesAmount: number
}

export interface CategoryQuantityItem {
  categoryId: number
  categoryName: string
  quantity: number
}

export interface CategorySalesQuery {
  startDate: string
  endDate: string
}

export interface MonthlyCategoryQuantityQuery {
  month: string
}
