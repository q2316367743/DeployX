import sqlite3 from 'better-sqlite3'
import { join } from 'node:path'
import { APP_DATA_DB_DIR } from '$/global/Constant'
import { existsSync } from 'node:fs'
import { mkdirSync } from 'fs'

if (!existsSync(APP_DATA_DB_DIR)) mkdirSync(APP_DATA_DB_DIR)

const mainDatabase: sqlite3.Database = new sqlite3(join(APP_DATA_DB_DIR, 'main.sqlite'))
const deployDatabase: sqlite3.Database = new sqlite3(join(APP_DATA_DB_DIR, 'log.sqlite'))

export { mainDatabase, deployDatabase }
