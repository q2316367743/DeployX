import { DeployInvokeOptions } from '@common/params'
import { ipcRenderer } from 'electron'

export const deployAPI = {
  deploy: (props: DeployInvokeOptions): Promise<string> => {
    return ipcRenderer.invoke('/api/deploy/invoke', props)
  },
  stop: (recordId: string): Promise<void> => {
    return ipcRenderer.invoke('/api/deploy/stop', recordId)
  },
  compressTo: (path: string, mapper: Array<{ source: string; target: string }>): Promise<void> => {
    return ipcRenderer.invoke('/api/deploy/compressTo', path, mapper)
  }
}
