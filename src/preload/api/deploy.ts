import { DeployInvokeOptions } from '@common/params'
import { ipcRenderer } from 'electron'
import { CompressOptions } from '@common/params'

export const deployAPI = {
  deploy: (props: DeployInvokeOptions): Promise<string> => {
    return ipcRenderer.invoke('/api/deploy/invoke', props)
  },
  stop: (recordId: string): Promise<void> => {
    return ipcRenderer.invoke('/api/deploy/stop', recordId)
  },
  compressTo: (options: CompressOptions): Promise<void> => {
    return ipcRenderer.invoke('/api/deploy/compressTo', options)
  }
}
