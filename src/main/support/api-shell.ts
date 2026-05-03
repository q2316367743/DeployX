import { ipcMain, shell } from 'electron'

ipcMain.handle('/api/shell/showItemInFolder', (_e, path) => {
  shell.showItemInFolder(path)
})
