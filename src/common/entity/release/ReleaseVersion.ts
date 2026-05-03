import type { BaseEntity } from '@common/entity'

export interface ReleaseVersionCore {
  version: string
  publish_time: number
  publish_user: string
}

/**
 * 版本表
 */
export interface ReleaseVersion extends BaseEntity, ReleaseVersionCore {
  /**
   * 所属项目
   */
  project_id: string
}
