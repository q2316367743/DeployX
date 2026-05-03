import type { DeployLog } from '@common/entity/deploy/DeployLog'
import { deployDatabase } from '$/global/BeanFactory'
import { useSnowflake } from '@common/lib'

export class DeployLogDao {
  static create(log: Omit<DeployLog, 'id' | 'created_at' | 'updated_at'>): void {
    const id = useSnowflake().nextId()
    const now = Date.now()
    deployDatabase
      .prepare(
        `
      INSERT INTO deploy_log (id, project_id, instance_id, deploy_id, record_id, step_id, line_num, stream, content, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
      )
      .run(
        id,
        log.project_id,
        log.instance_id,
        log.deploy_id,
        log.record_id,
        log.step_id,
        log.line_num,
        log.stream,
        log.content,
        now,
        now
      )
  }

  static append(
    recordId: string,
    stepId: string,
    stream: 'stdout' | 'stderr',
    content: string
  ): void {
    const lines = content.split('\n').filter((line) => line.length > 0)
    if (lines.length === 0) return

    const record = deployDatabase
      .prepare(
        `
      SELECT project_id, instance_id, deploy_id FROM deploy_record WHERE id = ?
    `
      )
      .get(recordId) as { project_id: string; instance_id: string; deploy_id: string } | undefined

    if (!record) return

    // Get current max line_num for this step
    const maxLine = deployDatabase
      .prepare(
        `
      SELECT COALESCE(MAX(line_num), 0) as max_line FROM deploy_log WHERE step_id = ?
    `
      )
      .get(stepId) as { max_line: number } | undefined

    let lineNum = (maxLine?.max_line ?? 0) + 1
    const now = Date.now()

    const insert = deployDatabase.prepare(`
      INSERT INTO deploy_log (id, project_id, instance_id, deploy_id, record_id, step_id, line_num, stream, content, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const insertMany = deployDatabase.transaction(
      (logLines: Array<{ line: string; num: number }>) => {
        for (const { line, num } of logLines) {
          const id = useSnowflake().nextId()
          insert.run(
            id,
            record.project_id,
            record.instance_id,
            record.deploy_id,
            recordId,
            stepId,
            num,
            stream,
            line,
            now,
            now
          )
          lineNum++
        }
      }
    )

    insertMany(lines.map((line) => ({ line, num: lineNum++ })))
  }
}
