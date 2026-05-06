import type { BaseEntity } from '@common/entity'

export interface DeployLog extends BaseEntity {
  project_id: string
  instance_id: string
  deploy_id: string
  record_id: string
  step_id: string

  line_num: number
  stream: 'stdout' | 'stderr'
  content: string
}
