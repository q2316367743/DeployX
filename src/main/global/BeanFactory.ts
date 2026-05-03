import sqlite3 from 'better-sqlite3'
import { join } from 'node:path'
import { app } from 'electron'
import { APP_ID } from '@common/global'

export const mainDatabase = new sqlite3(join(app.getPath('appData'), APP_ID, 'db', 'main.sqlite'))
export const deployDatabase = new sqlite3(join(app.getPath('appData'), APP_ID, 'db', 'log.sqlite'))
