import type { PageResponse } from '@common/global'
import type { DeployRecord } from '@common/entity'
import { useLogSql } from '@/lib/sql'

export async function deployRecordPage(
  pageNum: number,
  pageSize: number,
  scriptId: string,
  deployId?: string
): Promise<PageResponse<DeployRecord>> {
  return useLogSql()
    .query<DeployRecord>('deploy_record')
    .eq('script_id', scriptId)
    .eq('deploy_id', deployId)
    .orderByDesc('created_at')
    .page(pageNum, pageSize)
}
