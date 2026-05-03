import { ipcMain } from 'electron'
import { deployInvoke, deployStop } from '$/modules/deploy'

ipcMain.handle('/api/deploy/invoke', async (_e, options) => {
  return deployInvoke(options)
})
ipcMain.handle('/api/deploy/stop', async (_e, recordId) => {
  return deployStop(recordId)
})
