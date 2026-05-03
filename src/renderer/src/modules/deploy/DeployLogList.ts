import type { DeployLog } from '@/entity'
import { useLogSql } from '@/lib/sql'

export async function deployLogList(stepId: string): Promise<Array<DeployLog>> {
  return useLogSql().query<DeployLog>('deploy_log').eq('step_id', stepId).list()
}
