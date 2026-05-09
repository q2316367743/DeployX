import sqlite3 from 'better-sqlite3'
import { join } from 'node:path'
import { APP_DATA_DB_DIR, initPath } from '$/global/Constant'

// 初始化目录
initPath()
const mainDatabase: sqlite3.Database = new sqlite3(join(APP_DATA_DB_DIR, 'main.sqlite'))
const deployDatabase: sqlite3.Database = new sqlite3(join(APP_DATA_DB_DIR, 'log.sqlite'))

export { mainDatabase, deployDatabase }
