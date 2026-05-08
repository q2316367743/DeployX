import { ipcRenderer } from 'electron'

export const appAPI = {
  checkUpgrade: (): Promise<{
    updateAvailable: boolean
    currentVersion: string
    newVersion?: string
  }> => {
    return ipcRenderer.invoke('/api/app/upgrade/check')
  },
  startDownload: (): Promise<void> => {
    return ipcRenderer.invoke('/api/app/upgrade/download')
  },
  installUpgrade: (): Promise<void> => {
    return ipcRenderer.invoke('/api/app/upgrade/install')
  },
  onProgress: (
    callback: (progress: {
      percent: number
      bytesPerSecond: number
      transferred: number
      total: number
    }) => void
  ) => {
    ipcRenderer.on('upgrade/progress', (_, progress) => callback(progress))
    return () => ipcRenderer.removeAllListeners('upgrade/progress')
  },
  onDownloaded: (callback: () => void) => {
    ipcRenderer.on('upgrade/downloaded', () => callback())
    return () => ipcRenderer.removeAllListeners('upgrade/downloaded')
  },
  onError: (callback: (error: string) => void) => {
    ipcRenderer.on('upgrade/error', (_, error) => callback(error))
    return () => ipcRenderer.removeAllListeners('upgrade/error')
  },

  main: {
    devTool: (): Promise<void> => {
      return ipcRenderer.invoke('/api/app/main/dev-tool')
    }
  }
}
