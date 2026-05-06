import sqlite3 from 'better-sqlite3'
import { ipcMain } from 'electron'
import { DatabaseExecuteResult } from '@common/global'
import { deployDatabase, mainDatabase } from '$/global/BeanFactory'
import { logDebug } from '$/global/Logger'

async function execute(
  database: sqlite3.Database,
  query: string,
  values: Array<unknown>
): Promise<DatabaseExecuteResult> {
  const statements = `${query.replace(/\$\d+/g, '?')}`
    .split(';')
    .map((e) => e.trim())
    .filter((e) => !!e)
  logDebug('开始执行，发现语句：', statements.length)
  if (statements.length > 1) {
    for (const statement of statements) {
      database!.exec(statement)
    }
    return { rowsAffected: statements.length, lastInsertId: null }
  }
  logDebug(`开始执行，语句 ${statements[0]}, 条件: ${values ? JSON.stringify(values) : ''}`)

  const update = database!.prepare(statements[0])
  const info = update.run(...values)

  return {
    rowsAffected: info?.changes || 0,
    lastInsertId: info?.lastInsertRowid || null
  }
}

async function select(database: sqlite3.Database, query: string, values: Array<unknown>) {
  const update = database!.prepare(query.replace(/\$\d+/g, '?'))
  return update!.all(...values)
}

ipcMain.handle('/api/sql/main/execute', (_e, q, v) => {
  return execute(mainDatabase, q, v || [])
})
ipcMain.handle('/api/sql/deploy/execute', (_e, q, v) => {
  return execute(deployDatabase, q, v || [])
})

ipcMain.handle('/api/sql/main/select', (_e, q, v) => {
  return select(mainDatabase, q, v || [])
})
ipcMain.handle('/api/sql/deploy/select', (_e, q, v) => {
  return select(deployDatabase, q, v || [])
})
