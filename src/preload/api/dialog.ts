import { ipcRenderer } from 'electron'
import { OpenDialogSyncOptions, SaveDialogSyncOptions } from '@common/params'

export default {
  save: (options: SaveDialogSyncOptions): Promise<string | null> => {
    return ipcRenderer.invoke('/api/dialog/save', options)
  },
  open: (options: OpenDialogSyncOptions): Promise<string[] | undefined> => {
    return ipcRenderer.invoke('/api/dialog/open', options)
  }
}
