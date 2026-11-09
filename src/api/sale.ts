import type {
  EnterItemRequest,
  MakePaymentRequest,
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

/** makePayment：现金收款，正常收银和挂单恢复共用 */
export function makePayment(saleId: number, data: MakePaymentRequest): Promise<SaleDetail> {
  return post<SaleDetail>(`/sales/${saleId}/payment`, data)
}

/** 查询 PENDING/ENDED 未支付订单 */
export function getUnpaidSales(query: UnpaidSaleQuery = {}): Promise<SalePage> {
  return get<SalePage>('/sales/unpaid', query)
}

/** 查询订单详情，用于恢复挂单 */
export function getSale(saleId: number): Promise<SaleDetail> {
  return get<SaleDetail>(`/sales/${saleId}`)
}
