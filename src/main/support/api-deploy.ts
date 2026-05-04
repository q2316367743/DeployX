import { ipcMain, shell } from 'electron'
import { deployInvoke, deployStop } from '$/modules/deploy'
import AdmZip from 'adm-zip'
import { CompressOptions } from '@common/params'
import { logDebug } from '$/global/Logger'

ipcMain.handle('/api/deploy/invoke', async (_e, options) => {
  return deployInvoke(options)
})
ipcMain.handle('/api/deploy/stop', async (_e, recordId) => {
  return deployStop(recordId)
})
ipcMain.handle('/api/deploy/compressTo', async (_e, options: CompressOptions) => {
  const zip = new AdmZip()
  const { path, mapper } = options
  logDebug(`压缩文件到 ${path}，压缩内容是：${JSON.stringify(mapper)}`)
  for (const item of mapper) {
    zip.addLocalFile(item.localPath, item.zipPath, item.zipName, item.comment)
  }
  zip.writeZip(path)
  shell.showItemInFolder(path)
})
