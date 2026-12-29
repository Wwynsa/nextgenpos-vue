import type {
  EnterItemRequest,
  MakePaymentRequest,
  MobilePaymentRequest,
  MobilePaymentStart,
  PricingOption,
  SaleDetail,
  SalePage,
  UnpaidSaleQuery,
} from '@/types/sale'
import { get, post } from '@/utils/request'

/** makeNewSale：新开一张 PENDING 销售单 */
export function makeNewSale(): Promise<SaleDetail> {
  return post<SaleDetail>('/sales')
}

/** enterItem：向当前订单加入商品 */
export function enterItem(saleId: number, data: EnterItemRequest): Promise<SaleDetail> {
  return post<SaleDetail>(`/sales/${saleId}/items`, data)
}

/** endSale：结束订单并定稿总额 */
export function endSale(saleId: number): Promise<SaleDetail> {
  return post<SaleDetail>(`/sales/${saleId}/end`)
}

/** 查询当前订单可用的原子策略和组合策略计算结果 */
export function getPricingOptions(saleId: number): Promise<PricingOption[]> {
  return get<PricingOption[]>(`/sales/${saleId}/pricing-options`)
}

/** makePayment：现金收款，正常收银和挂单恢复共用 */
export function makePayment(saleId: number, data: MakePaymentRequest): Promise<SaleDetail> {
  return post<SaleDetail>(`/sales/${saleId}/payment`, data)
}

/** 创建微信二维码或支付宝浏览器收银台链接 */
export function startMobilePayment(
  saleId: number,
  data: MobilePaymentRequest,
): Promise<MobilePaymentStart> {
  return post<MobilePaymentStart>(`/sales/${saleId}/payment/mobile`, data)
}

/** 主动向支付渠道查询结果，成功后才把订单置为 PAID */
export function confirmMobilePayment(
  saleId: number,
  data: MobilePaymentRequest,
): Promise<SaleDetail> {
  return post<SaleDetail>(`/sales/${saleId}/payment/mobile/confirm`, data)
}

/** 查询 PENDING/ENDED 未支付订单 */
export function getUnpaidSales(query: UnpaidSaleQuery = {}): Promise<SalePage> {
  return get<SalePage>('/sales/unpaid', query)
}

/** 查询订单详情，用于恢复挂单 */
export function getSale(saleId: number): Promise<SaleDetail> {
  return get<SaleDetail>(`/sales/${saleId}`)
}
