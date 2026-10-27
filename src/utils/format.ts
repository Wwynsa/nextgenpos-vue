/** 把后端返回的时间字符串（LocalDateTime，如 2026-10-12T09:30:00）格式化为 yyyy-MM-dd HH:mm:ss */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (num: number): string => String(num).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

/** 价格展示：39.9 -> ¥39.90 */
export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-'
  return `¥${value.toFixed(2)}`
}

/** 状态文案：分类 1-启用/0-停用，商品 1-上架/0-下架 */
export function formatStatusText(status: number, type: 'category' | 'product'): string {
  if (type === 'category') {
    return status === 1 ? '启用' : '停用'
  }
  return status === 1 ? '上架' : '下架'
}
