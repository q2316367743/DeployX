import { app } from 'electron'
import { join } from 'path'
import { APP_ID } from '@common/global'
import { existsSync } from 'node:fs'
import { mkdirSync } from 'fs'

export const APP_DATA_DIR = join(app.getPath('appData'), APP_ID)
export const APP_DATA_DB_DIR = join(APP_DATA_DIR, 'db')
export const APP_DATA_ASSET_DIR = join(APP_DATA_DIR, 'asset')

export const initPath = () => {
  if (!existsSync(APP_DATA_DIR)) mkdirSync(APP_DATA_DIR)
  if (!existsSync(APP_DATA_DB_DIR)) mkdirSync(APP_DATA_DB_DIR)
  if (!existsSync(APP_DATA_ASSET_DIR)) mkdirSync(APP_DATA_ASSET_DIR)
}
