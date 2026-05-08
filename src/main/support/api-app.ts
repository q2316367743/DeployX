import { ipcMain } from 'electron'
import { checkUpgrade, executeUpgrade } from '$/global/Upgrade'

ipcMain.handle('/api/app/upgrade/check', () => {
  return checkUpgrade()
})

ipcMain.handle('/api/app/downgrade/execute', () => {
  return executeUpgrade()
})
