export interface CommonOption<V = string> {
  label: string
  value: V
}

export type YesOrNo = 1 | 0

export interface PageResponse<T> {
  total: number
  records: Array<T>
  pageNum: number
  pageSize: number
}

export type DatabaseExecuteResult = {
  rowsAffected: number
  lastInsertId: number | bigint | null
}
