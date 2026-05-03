import sqlite3 from 'better-sqlite3'
import { join } from 'node:path'
import { app } from 'electron'
import { APP_ID } from '@common/global'

const mainDatabase: sqlite3.Database = new sqlite3(
  join(app.getPath('appData'), APP_ID, 'db', 'main.sqlite')
)
const deployDatabase: sqlite3.Database = new sqlite3(
  join(app.getPath('appData'), APP_ID, 'db', 'log.sqlite')
)

export { mainDatabase, deployDatabase }
