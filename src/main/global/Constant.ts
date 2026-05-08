import { app } from 'electron'
import { join } from 'path'
import { APP_ID } from '@common/global'

export const APP_DATA_DIR = join(app.getPath('appData'), APP_ID)
export const APP_DATA_DB_DIR = join(APP_DATA_DIR, 'db')
