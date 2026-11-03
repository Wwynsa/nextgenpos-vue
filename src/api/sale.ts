import type { CreateSaleRequest, SaleDetail } from '@/types/sale'
import { get, post } from '@/utils/request'

/** 创建销售并完成现金支付。POST /api/sales */
export function createSale(data: CreateSaleRequest): Promise<SaleDetail> {
  return post<SaleDetail>('/sales', data)
}

/** 查询销售单、明细与支付结果。GET /api/sales/{id} */
export function getSale(id: number): Promise<SaleDetail> {
  return get<SaleDetail>(`/sales/${id}`)
}
