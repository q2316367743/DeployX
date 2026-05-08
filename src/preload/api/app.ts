import { ipcRenderer } from 'electron'

export const appAPI = {
  checkUpgrade: (): Promise<{
    updateAvailable: boolean
    currentVersion: string
    newVersion?: string
  }> => {
    return ipcRenderer.invoke('/api/app/upgrade/check')
  },
  executeUpgrade: (): Promise<void> => {
    return ipcRenderer.invoke('/api/app/upgrade/execute')
  }
}
