import type { DeployStep } from '@common/entity'
import { useLogSql } from '@/lib/sql'

export async function deployStepList(recordId: string): Promise<Array<DeployStep>> {
  return useLogSql().query<DeployStep>('deploy_step').eq('record_id', recordId).list()
}
