/** 收银请求中的商品行，对应后端 CreateSaleItemDTO */
export interface CreateSaleItemRequest {
  productId: number
  quantity: number
}

/** 现金收银请求，对应后端 CreateSaleDTO */
export interface CreateSaleRequest {
  items: CreateSaleItemRequest[]
  cashTendered: number
}

export type SaleStatus = 'PAID'
export type PaymentMethod = 'CASH'

/** 销售明细，对应后端 SaleItemVO */
export interface SaleItemDetail {
  productId: number
  productName: string
  price: number
  quantity: number
  subtotal: number
}

/** 销售单及支付结果，对应后端 SaleVO */
export interface SaleDetail {
  saleId: number
  saleNo: string
  status: SaleStatus
  totalAmount: number
  cashTendered: number
  changeAmount: number
  paymentMethod: PaymentMethod
  createdAt: string
  items: SaleItemDetail[]
}
