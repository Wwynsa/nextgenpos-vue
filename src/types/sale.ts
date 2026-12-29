/** 销售单状态：录入中、已结束待支付、已支付 */
export type SaleStatus = 'PENDING' | 'ENDED' | 'PAID'

export type PaymentMethod = 'CASH' | 'WECHAT' | 'ALIPAY'

/** enterItem 请求体 */
export interface EnterItemRequest {
  productId: number
  quantity: number
}

/** makePayment 请求体 */
export interface MakePaymentRequest {
  method: 'CASH'
  cashTendered: number
  pricingStrategyCode: string
}

export interface MobilePaymentRequest {
  method: Exclude<PaymentMethod, 'CASH'>
  pricingStrategyCode: string
}

export interface MobilePaymentStart {
  saleId: number
  saleNo: string
  method: Exclude<PaymentMethod, 'CASH'>
  state: 'PENDING' | 'SUCCEEDED'
  paymentOrderNo: string
  qrCode: string | null
  paymentUrl: string | null
  amount: number
  message: string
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
  paymentOrderNo: string
  channelTradeNo: string | null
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
  originalAmount: number
  totalAmount: number
  pricingStrategyCode: string
  pricingStrategyName: string
  discountAmount: number
  discountedAmount: number
  finalPaymentAmount: number
  createdAt: string
  canAcceptItems: boolean
  canEnd: boolean
  canPay: boolean
  items: SaleItemDetail[]
  payment: PaymentDetail | null
}

export interface PricingOption {
  strategyCode: string
  strategyName: string
  originalAmount: number
  discountAmount: number
  finalAmount: number
  detail: string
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
