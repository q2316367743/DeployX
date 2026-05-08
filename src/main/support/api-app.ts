import { ipcMain } from 'electron'
import { checkUpgrade, startDownload, installUpgrade } from '$/global/Upgrade'

ipcMain.handle('/api/app/upgrade/check', () => {
  return checkUpgrade()
})

ipcMain.handle('/api/app/upgrade/download', () => {
  return startDownload()
})

ipcMain.handle('/api/app/upgrade/install', () => {
  installUpgrade()
})
