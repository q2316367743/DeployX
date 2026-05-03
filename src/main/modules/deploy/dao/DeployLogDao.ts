import type { DeployLog } from '@common/entity/deploy/DeployLog'
import { deployDatabase } from '$/global/BeanFactory'
import { useSnowflake } from '@common/lib'
import { logError } from '$/global/Logger'

// 日志缓冲区 - 按 stepId 分组
const logBuffers = new Map<
  string,
  Array<{ recordId: string; stepId: string; stream: 'stdout' | 'stderr'; content: string }>
>()

// 刷新定时器引用
const flushTimers = new Map<string, NodeJS.Timeout>()

// 缓冲区大小阈值
const BUFFER_SIZE_THRESHOLD = 50

// 刷新间隔（毫秒）
const FLUSH_INTERVAL_MS = 500

/**
 * 日志 DAO - 支持缓冲批量写入
 */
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

  /**
   * 追加日志（缓冲模式）
   * 高频调用时先缓冲，达到阈值或超时后批量写入
   */
  static append(
    recordId: string,
    stepId: string,
    stream: 'stdout' | 'stderr',
    content: string
  ): void {
    // 获取或创建缓冲区
    let buffer = logBuffers.get(stepId)
    if (!buffer) {
      buffer = []
      logBuffers.set(stepId, buffer)
    }

    buffer.push({ recordId, stepId, stream, content })

    // 如果达到阈值，立即刷新
    if (buffer.length >= BUFFER_SIZE_THRESHOLD) {
      this.flush(stepId)
      return
    }

    // 否则设置定时器延迟刷新
    if (!flushTimers.has(stepId)) {
      const timer = setTimeout(() => {
        this.flush(stepId)
        flushTimers.delete(stepId)
      }, FLUSH_INTERVAL_MS)
      flushTimers.set(stepId, timer)
    }
  }

  /**
   * 立即刷新指定 step 的日志缓冲
   */
  static flush(stepId: string): void {
    const buffer = logBuffers.get(stepId)
    if (!buffer || buffer.length === 0) return

    // 清除定时器
    const timer = flushTimers.get(stepId)
    if (timer) {
      clearTimeout(timer)
      flushTimers.delete(stepId)
    }

    // 清空缓冲区并获取数据
    logBuffers.delete(stepId)

    try {
      // 按 recordId 分组处理（同一个 stepId 应该只属于一个 recordId）
      const firstLog = buffer[0]
      const { recordId } = firstLog

      const record = deployDatabase
        .prepare(
          `
        SELECT project_id, instance_id, deploy_id FROM deploy_record WHERE id = ?
      `
        )
        .get(recordId) as { project_id: string; instance_id: string; deploy_id: string } | undefined

      if (!record) {
        logError(`刷新日志失败：找不到记录 ${recordId}`)
        return
      }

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
              firstLog.stream,
              line,
              now,
              now
            )
          }
        }
      )

      // 将内容按行拆分后批量插入
      const allLines: Array<{ line: string; num: number }> = []
      for (const log of buffer) {
        const lines = log.content.split('\n').filter((l) => l.length > 0)
        for (const line of lines) {
          allLines.push({ line, num: lineNum++ })
        }
      }

      if (allLines.length > 0) {
        insertMany(allLines)
      }
    } catch (error) {
      logError(`刷新日志缓冲失败: ${error instanceof Error ? error.message : error}`)
    }
  }

  /**
   * 刷新所有日志缓冲
   * 在部署结束时调用，确保所有日志都已写入
   */
  static flushAll(): void {
    for (const stepId of logBuffers.keys()) {
      this.flush(stepId)
    }
  }

  /**
   * 清理指定 step 的缓冲（不写入）
   */
  static clear(stepId: string): void {
    const timer = flushTimers.get(stepId)
    if (timer) {
      clearTimeout(timer)
      flushTimers.delete(stepId)
    }
    logBuffers.delete(stepId)
  }
}
