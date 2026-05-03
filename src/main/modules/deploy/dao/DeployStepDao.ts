import type { DeployStep, DeployStepStatus, DeployStepType } from '@common/entity/deploy/DeployStep'
import { deployDatabase } from '$/global/BeanFactory'
import { useSnowflake } from '@common/lib'

export class DeployStepDao {
  static create(step: Omit<DeployStep, 'id' | 'created_at' | 'updated_at'>): string {
    const id = useSnowflake().nextId()
    const now = Date.now()
    deployDatabase
      .prepare(
        `
      INSERT INTO deploy_step (id, project_id, instance_id, deploy_id, script_id, record_id, step_type, step_name, status, started_at, finished_at, error, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
      )
      .run(
        id,
        step.project_id,
        step.instance_id,
        step.deploy_id,
        step.script_id,
        step.record_id,
        step.step_type,
        step.step_name,
        step.status,
        step.started_at,
        step.finished_at,
        step.error,
        now,
        now
      )
    return id
  }

  static createBatch(steps: Array<Omit<DeployStep, 'id' | 'created_at' | 'updated_at'>>): string[] {
    const ids: string[] = []
    const now = Date.now()
    const insert = deployDatabase.prepare(`
      INSERT INTO deploy_step (id, project_id, instance_id, deploy_id, script_id, record_id, step_type, step_name, status, started_at, finished_at, error, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const insertMany = deployDatabase.transaction(
      (stepsList: Array<Omit<DeployStep, 'id' | 'created_at' | 'updated_at'>>) => {
        for (const step of stepsList) {
          const id = useSnowflake().nextId()
          ids.push(id)
          insert.run(
            id,
            step.project_id,
            step.instance_id,
            step.deploy_id,
            step.script_id,
            step.record_id,
            step.step_type,
            step.step_name,
            step.status,
            step.started_at,
            step.finished_at,
            step.error,
            now,
            now
          )
        }
      }
    )
    insertMany(steps)
    return ids
  }

  static updateStatus(
    id: string,
    status: DeployStepStatus,
    error?: string,
    startedAt?: string,
    finishedAt?: string
  ): void {
    const now = Date.now()
    deployDatabase
      .prepare(
        `
      UPDATE deploy_step SET status = ?, error = ?, started_at = ?, finished_at = ?, updated_at = ? WHERE id = ?
    `
      )
      .run(status, error ?? '', startedAt ?? '', finishedAt ?? '', now, id)
  }

  static updateStatusByType(
    recordId: string,
    stepType: DeployStepType,
    status: DeployStepStatus,
    error?: string,
    startedAt?: string,
    finishedAt?: string
  ): void {
    const now = Date.now()
    deployDatabase
      .prepare(
        `
      UPDATE deploy_step SET status = ?, error = ?, started_at = ?, finished_at = ?, updated_at = ?
      WHERE record_id = ? AND step_type = ?
    `
      )
      .run(status, error ?? '', startedAt ?? '', finishedAt ?? '', now, recordId, stepType)
  }

  static markPendingAsFailed(recordId: string, afterStepType: DeployStepType): void {
    const stepOrder: DeployStepType[] = [
      'local_build',
      'local_post',
      'remote_pre',
      'remote_deploy',
      'remote_post'
    ]
    const afterIndex = stepOrder.indexOf(afterStepType)
    if (afterIndex < 0) return

    const typesToFail = stepOrder.slice(afterIndex + 1)
    if (typesToFail.length === 0) return

    const now = new Date().toISOString()
    for (const stepType of typesToFail) {
      deployDatabase
        .prepare(
          `
        UPDATE deploy_step
        SET status = 'failed', error = '前序步骤执行失败', finished_at = ?, updated_at = ?
        WHERE record_id = ? AND step_type = ? AND status = 'pending'
      `
        )
        .run(now, now, recordId, stepType)
    }
  }

  static getByRecordId(recordId: string): DeployStep[] {
    return deployDatabase
      .prepare(
        `
      SELECT * FROM deploy_step WHERE record_id = ? ORDER BY
        CASE step_type
          WHEN 'local_build' THEN 1
          WHEN 'local_post' THEN 2
          WHEN 'remote_pre' THEN 3
          WHEN 'remote_deploy' THEN 4
          WHEN 'remote_post' THEN 5
        END
    `
      )
      .all(recordId) as DeployStep[]
  }

  static getById(id: string): DeployStep | undefined {
    return deployDatabase
      .prepare(
        `
      SELECT * FROM deploy_step WHERE id = ?
    `
      )
      .get(id) as DeployStep | undefined
  }

  static getByType(recordId: string, stepType: DeployStepType): DeployStep | undefined {
    return deployDatabase
      .prepare(
        `
      SELECT * FROM deploy_step WHERE record_id = ? AND step_type = ?
    `
      )
      .get(recordId, stepType) as DeployStep | undefined
  }
}
