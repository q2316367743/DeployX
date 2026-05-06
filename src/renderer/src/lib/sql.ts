import { LOG_MIGRATE_FILES, MAIN_MIGRATE_FILES } from '@/global/Constants'
import { logError, logDebug } from '@/lib/log'
import { BaseMapper, QueryChain, generatePlaceholders, type TableLike } from '@/util'
import { DatabaseExecuteResult } from '@common/global'

type TableName =
  | 'release_project'
  | 'release_version'
  | 'release_version_log'
  | 'release_instance'
  | 'release_deploy'
  | 'release_asset_meta'
  | 'release_asset_content'
  | 'release_credential_group'
  | 'release_credential_item'
  | 'host'
  | 'host_credential'
  | 'deploy_script'

type LogTableName = 'deploy_record' | 'deploy_step' | 'deploy_log'

export class SqlBase<N extends string> {
  private executionChain: Promise<void> = Promise.resolve()
  private readonly type: 'main' | 'deploy'

  constructor(type: 'main' | 'deploy') {
    this.type = type
  }

  /**
   * 串行执行 SQL 命令，确保同一时间只有一个查询在运行
   */
  public async execute(query: string, bindValues?: unknown[]): Promise<DatabaseExecuteResult> {
    // 封装当前操作为一个函数
    const operation = () => window.sqlAPI.execute(this.type, query, bindValues)

    // 将操作加入执行链
    const result = this.executionChain.then(() => operation())

    // 更新执行链：下一个操作必须等这个完成
    this.executionChain = result.then(
      () => {}, // 成功时继续
      () => {} // 失败也继续（避免链断裂）
    )

    // 延迟 50 ms
    await new Promise((resolve) => setTimeout(resolve, 50))

    // 返回原始结果（带类型）
    return result
  }

  async select<T>(query: string, bindValues?: unknown[]): Promise<T> {
    return window.sqlAPI.select<T>(this.type, query, bindValues)
  }

  query<T extends TableLike>(tableName: N) {
    return new QueryChain<T, N>(tableName, this)
  }

  mapper<T extends TableLike>(tableName: N) {
    return new BaseMapper<T, N>(tableName, this)
  }
}

export class SqlWrapper<N extends string> extends SqlBase<N> {
  private readonly migrateFiles: Array<{ file: string; version: number }>

  constructor(type: 'main' | 'deploy', migrateFiles: Array<{ file: string; version: number }>) {
    super(type)
    this.migrateFiles = migrateFiles
  }

  private async getLatestVersion() {
    const rows = await this.select<
      Array<{
        version: number
      }>
    >('SELECT COALESCE(MAX(version), -1) AS version FROM schema_version;')
    if (rows) {
      const row = rows[0]
      if (row) {
        const { version } = row
        if (typeof version !== 'undefined' && version !== null) {
          return version as number
        }
      }
    }
    return -1
  }

  async migrate() {
    // 1. 检查 schema_version 表是否存在
    logDebug('[sql] 1. 检查 schema_version 表是否存在')
    const rows = await this.select<
      Array<{
        name: string
      }>
    >("SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version';")
    if (!rows || !rows.length) {
      logDebug('[sql] 表不存在，创建 schema_version 表')
      await this.execute(
        'CREATE TABLE schema_version (version int PRIMARY KEY,applied_at DATETIME DEFAULT CURRENT_TIMESTAMP);'
      )
    } else {
      logDebug('[sql] 表已存在，跳过创建')
    }

    // 2. 获取当前版本
    logDebug('[sql] 2. 获取当前版本')
    const current = await this.getLatestVersion()
    logDebug('[sql] 当前版本: ', current)
    const pending = this.migrateFiles
      .filter((m) => m.version > current)
      .sort((a, b) => a.version - b.version)

    for (const { file, version } of pending) {
      const sql = await (await fetch(file)).text()
      logDebug('[sql] 开始处理文件：', file, ',版本：', version)
      await this.execute('BEGIN')
      try {
        logDebug('[sql] 执行sql文件')
        await this.execute(sql)
        logDebug('[sql] 插入版本')
        await this.execute(
          `INSERT INTO schema_version(version)
                            VALUES (${generatePlaceholders(1)})`,
          [version]
        )
        logDebug('[sql] 提交事务')
        await this.execute('COMMIT')
        logDebug(`[sql] ✅ migration ${file} applied`)
      } catch (e) {
        await this.execute('ROLLBACK')
        logError(`[sql] ❌ migration ${file} failed`, e)
        throw e
      }
    }
  }
}

const sql = new SqlWrapper<TableName>('main', MAIN_MIGRATE_FILES)
const logSql = new SqlWrapper<LogTableName>('deploy', LOG_MIGRATE_FILES)

export const useSql = () => sql
export const useLogSql = () => logSql
