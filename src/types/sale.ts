/** 销售单状态：录入中、已结束待支付、已支付 */
export type SaleStatus = 'PENDING' | 'ENDED' | 'PAID'

/** 当前仅支持现金 */
export type PaymentMethod = 'CASH'

/** enterItem 请求体 */
export interface EnterItemRequest {
  productId: number
  quantity: number
}

/** makePayment 请求体 */
export interface MakePaymentRequest {
  cashTendered: number
}

/** 挂单列表筛选参数 */
export interface UnpaidSaleQuery {
  status?: Exclude<SaleStatus, 'PAID'>
  keyword?: string
  pageNum?: number
  pageSize?: number
}

export interface SaleItemDetail {
  itemId: number
  productId: number
  productName: string
  price: number
  quantity: number
  subtotal: number
}

export interface PaymentDetail {
  method: PaymentMethod
  amount: number
  cashTendered: number
  changeAmount: number
  paidAt: string
}

/** 四个销售系统事件和详情查询共用的订单响应 */
export interface SaleDetail {
  saleId: number
  saleNo: string
  status: SaleStatus
  totalAmount: number
  createdAt: string
  canAcceptItems: boolean
  canEnd: boolean
  canPay: boolean
  items: SaleItemDetail[]
  payment: PaymentDetail | null
}

/** 未支付订单列表行 */
export interface UnpaidSale {
  saleId: number
  saleNo: string
  status: Exclude<SaleStatus, 'PAID'>
  createdAt: string
  itemCount: number
  itemSummary: string
  totalAmount: number
}

export interface SalePage {
  list: UnpaidSale[]
  total: number
  pageNum: number
  pageSize: number
}
