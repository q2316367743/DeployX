import sqlite3 from 'better-sqlite3'
import { join } from 'node:path'
import { app, ipcMain } from 'electron'
import { APP_ID, DatabaseExecuteResult } from '@common/global'

const main = new sqlite3(join(app.getPath('appData'), APP_ID, 'db', 'main.sqlite'))
const deploy = new sqlite3(join(app.getPath('appData'), APP_ID, 'db', 'log.sqlite'))


async function execute(
  database: sqlite3.Database,
  query: string,
  values: Array<unknown>
): Promise<DatabaseExecuteResult> {
  const statements = `${query.replace(/\$\d+/g, '?')}`
    .split(';')
    .map((e) => e.trim())
    .filter((e) => !!e)
  console.log('开始执行，发现语句：', statements.length)
  if (statements.length > 1) {
    for (const statement of statements) {
      database!.exec(statement)
    }
    return { rowsAffected: statements.length, lastInsertId: null }
  }
  console.log(`开始执行，语句 ${statements[0]}, 条件: ${values ? JSON.stringify(values) : ''}`)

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
  return execute(main, q, v || [])
})
ipcMain.handle('/api/sql/deploy/execute', (_e, q, v) => {
  return execute(deploy, q, v || [])
})

ipcMain.handle('/api/sql/main/select', (_e, q, v) => {
  return select(main, q, v || [])
})
ipcMain.handle('/api/sql/deploy/select', (_e, q, v) => {
  return select(deploy, q, v || [])
})
