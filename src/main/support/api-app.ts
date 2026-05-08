import { ipcMain } from 'electron'
import { checkUpgrade, startDownload, installUpgrade } from '$/global/Upgrade'
import { getMainWindow } from '$/modules/app'

ipcMain.handle('/api/app/upgrade/check', () => {
  return checkUpgrade()
})

ipcMain.handle('/api/app/upgrade/download', () => {
  return startDownload()
})

ipcMain.handle('/api/app/upgrade/install', () => {
  installUpgrade()
})

ipcMain.handle('/api/app/main/dev-tool', () => {
  getMainWindow()?.webContents.openDevTools({ mode: 'detach' })
})
