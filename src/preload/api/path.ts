import { sep, join, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ipcRenderer } from 'electron'

export default {
  sep: () => sep,
  join: join,
  basename: basename,
  convertFileSrc: (path: string) => pathToFileURL(path).href,
  appDataDir: (): Promise<string> => {
    return ipcRenderer.invoke('/api/path/appDataDir')
  },
  homeDir: (): Promise<string> => {
    return ipcRenderer.invoke('/api/path/homeDir')
  }
}
