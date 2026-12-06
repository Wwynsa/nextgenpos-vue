export interface ReturnableSaleSummary {
  saleId: number
  saleNo: string
  totalAmount: number
  createdAt: string
  returnableQuantity: number
}

export interface ReturnPageResult {
  list: ReturnableSaleSummary[]
  total: number
  pageNum: number
  pageSize: number
}

export interface ReturnableSaleItem {
  saleItemId: number
  productId: number
  productName: string
  price: number
  purchasedQuantity: number
  returnedQuantity: number
  returnableQuantity: number
}

export interface ReturnableSale {
  saleId: number
  saleNo: string
  totalAmount: number
  createdAt: string
  items: ReturnableSaleItem[]
}

export interface ReturnItemRequest {
  saleItemId: number
  quantity: number
}

export interface CreateSaleReturnRequest {
  saleId: number
  reason: string
  items: ReturnItemRequest[]
}

export interface ReturnItemResult {
  saleItemId: number
  productId: number
  productName: string
  price: number
  quantity: number
  refundSubtotal: number
}

export interface SaleReturnResult {
  returnId: number
  returnNo: string
  saleId: number
  saleNo: string
  reason: string
  refundAmount: number
  refundMethod: 'CASH'
  refundedAt: string
  items: ReturnItemResult[]
}
