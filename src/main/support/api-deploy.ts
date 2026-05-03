import { ipcMain } from 'electron'
import { deployInvoke } from '$/service/DeployInvoke'
import { deployStop } from '$/service/DeployStop'

ipcMain.handle('/api/deploy/invoke', async (_e, options) => {
  return deployInvoke(options)
})
ipcMain.handle('/api/deploy/stop', async (_e, recordId) => {
  return deployStop(recordId)
})
