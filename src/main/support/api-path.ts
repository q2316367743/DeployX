import { app, ipcMain } from 'electron'
import { join } from 'path'
import { APP_ID } from '@common/global'

ipcMain.handle('/api/path/appDataDir', () => {
  return join(app.getPath('appData'), APP_ID)
})
ipcMain.handle('/api/path/homeDir', () => {
  return app.getPath('home')
})
