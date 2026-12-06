import type {
  CreateSaleReturnRequest,
  ReturnPageResult,
  ReturnableSale,
  SaleReturnResult,
} from '@/types/saleReturn'
import { get, post } from '@/utils/request'

export function fetchReturnablePaidSales(
  keyword: string,
  pageNum: number,
  pageSize: number,
): Promise<ReturnPageResult> {
  return get<ReturnPageResult>('/returns/paid-sales', {
    keyword: keyword || undefined,
    pageNum,
    pageSize,
  })
}

export function fetchReturnableSale(saleId: number): Promise<ReturnableSale> {
  return get<ReturnableSale>(`/returns/sales/${saleId}/returnable`)
}

export function createSaleReturn(data: CreateSaleReturnRequest): Promise<SaleReturnResult> {
  return post<SaleReturnResult>('/returns', data)
}
