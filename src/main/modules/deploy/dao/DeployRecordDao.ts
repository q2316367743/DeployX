import type { DeployRecord, DeployRecordStatus } from '@common/entity/deploy/DeployRecord'
import { deployDatabase } from '$/global/BeanFactory'
import { useSnowflake } from '@common/lib'

export class DeployRecordDao {
  static create(record: Omit<DeployRecord, 'id' | 'created_at' | 'updated_at'>): string {
    const id = useSnowflake().nextId()
    const now = Date.now()
    deployDatabase
      .prepare(
        `
      INSERT INTO deploy_record (id, project_id, instance_id, deploy_id, script_id, status, error_summary, started_at, finished_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
      )
      .run(
        id,
        record.project_id,
        record.instance_id,
        record.deploy_id,
        record.script_id,
        record.status,
        record.error_summary,
        record.started_at,
        record.finished_at,
        now,
        now
      )
    return id
  }

  static updateStatus(
    id: string,
    status: DeployRecordStatus,
    errorSummary?: string,
    finishedAt?: string
  ): void {
    const now = Date.now()
    if (errorSummary !== undefined || finishedAt !== undefined) {
      deployDatabase
        .prepare(
          `
        UPDATE deploy_record SET status = ?, error_summary = ?, finished_at = ?, updated_at = ? WHERE id = ?
      `
        )
        .run(status, errorSummary ?? '', finishedAt ?? '', now, id)
    } else {
      deployDatabase
        .prepare(
          `
        UPDATE deploy_record SET status = ?, updated_at = ? WHERE id = ?
      `
        )
        .run(status, now, id)
    }
  }

  static getById(id: string): DeployRecord | undefined {
    return deployDatabase
      .prepare(
        `
      SELECT * FROM deploy_record WHERE id = ?
    `
      )
      .get(id) as DeployRecord | undefined
  }
}
