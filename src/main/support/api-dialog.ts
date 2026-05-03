import { dialog, ipcMain } from 'electron'

ipcMain.handle('/api/dialog/save', (_e, o) => {
  return dialog.showSaveDialogSync(o)
})

ipcMain.handle('/api/dialog/open', (_e, o) => {
  return dialog.showOpenDialogSync(o)
})
