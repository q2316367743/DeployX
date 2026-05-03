import type { BaseEntity } from '@common/entity'

export interface ReleaseProjectCore {
  /**
   * 项目名称
   */
  name: string
  /**
   * 项目描述
   */
  desc: string
}

/**
 * 发版项目
 */
export interface ReleaseProject extends BaseEntity, ReleaseProjectCore {}
