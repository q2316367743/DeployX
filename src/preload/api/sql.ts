import { ipcRenderer } from 'electron'
import { DatabaseExecuteResult } from '@common/global'

export const sqlAPI = {
  execute: (
    type: 'main' | 'deploy',
    query: string,
    values?: Array<unknown>
  ): Promise<DatabaseExecuteResult> => {
    return ipcRenderer.invoke(`/api/sql/${type}/execute`, query, values)
  },
  select: <T>(type: 'main' | 'deploy', query: string, values?: Array<unknown>): Promise<T> => {
    return ipcRenderer.invoke(`/api/sql/${type}/select`, query, values)
  }
}
