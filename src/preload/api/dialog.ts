import { ipcRenderer } from 'electron'

interface FileFilter {
  extensions: string[]
  name: string
}
export interface SaveDialogSyncOptions {
  title?: string
  defaultPath?: string
  buttonLabel?: string
  filters?: FileFilter[]
  message?: string
  nameFieldLabel?: string
  showsTagField?: boolean
  properties?: Array<
    | 'showHiddenFiles'
    | 'createDirectory'
    | 'treatPackageAsDirectory'
    | 'showOverwriteConfirmation'
    | 'dontAddToRecent'
  >
  securityScopedBookmarks?: boolean
}

export interface OpenDialogSyncOptions {
  title?: string
  defaultPath?: string
  buttonLabel?: string
  filters?: FileFilter[]
  properties?: Array<
    | 'openFile'
    | 'openDirectory'
    | 'multiSelections'
    | 'showHiddenFiles'
    | 'createDirectory'
    | 'promptToCreate'
    | 'noResolveAliases'
    | 'treatPackageAsDirectory'
    | 'dontAddToRecent'
  >
  message?: string
  securityScopedBookmarks?: boolean
}

export default {
  save: (options: SaveDialogSyncOptions): Promise<string | null> => {
    return ipcRenderer.invoke('/api/dialog/save', options)
  },
  open: (options: OpenDialogSyncOptions): Promise<string[] | undefined> => {
    return ipcRenderer.invoke('/api/dialog/open', options)
  }
}
