import type { BaseEntity } from '@common/entity'

export interface ReleaseCredentialGroupCore {
  name: string
  desc: string
}

export interface ReleaseCredentialGroup extends BaseEntity, ReleaseCredentialGroupCore {
  project_id: string
  instance_id: string
}
