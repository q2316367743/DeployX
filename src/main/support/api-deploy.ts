import { ipcMain, shell } from 'electron'
import { deployInvoke, deployStop } from '$/modules/deploy'
import AdmZip from 'adm-zip'

ipcMain.handle('/api/deploy/invoke', async (_e, options) => {
  return deployInvoke(options)
})
ipcMain.handle('/api/deploy/stop', async (_e, recordId) => {
  return deployStop(recordId)
})
ipcMain.handle(
  '/api/deploy/compressTo',
  async (_e, path: string, mapper: Array<{ source: string; target: string }>) => {
    const zip = new AdmZip()
    for (const { source, target } of mapper) {
      zip.addLocalFile(source, target)
    }
    zip.writeZip(path)
    shell.showItemInFolder(path)
  }
)
