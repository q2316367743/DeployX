import { DeployInvokeOptions, OpenDialogSyncOptions, SaveDialogSyncOptions } from '@common/params'
import { AxiosInstance } from 'axios'
import { DirEntry } from '~/api/fs'
import { DatabaseExecuteResult } from '@common/global'
import { CompressOptions } from '@common/params'

interface DialogAPI {
  save: (options: SaveDialogSyncOptions) => Promise<string | null>
  open: (options: OpenDialogSyncOptions) => Promise<string[] | undefined>
}

interface PathAPI {
  sep: () => '/' | '\\'
  join: (...paths: Array<string>) => string
  basename: (path: string) => string
  convertFileSrc: (path: string) => string
  appDataDir: () => Promise<string>
  homeDir: () => Promise<string>
}

interface OsAPI {
  platform: () =>
    | 'aix'
    | 'android'
    | 'darwin'
    | 'freebsd'
    | 'haiku'
    | 'linux'
    | 'openbsd'
    | 'sunos'
    | 'win32'
    | 'cygwin'
    | 'netbsd'
  isWindows: boolean
}

interface RmOptions {
  force?: boolean | undefined
  maxRetries?: number | undefined
  recursive?: boolean | undefined
  retryDelay?: number | undefined
}

interface FsAPI {
  readDir: (path: string) => Promise<Array<DirEntry>>
  mkdir: (path: string, options?: { recursive: boolean }) => Promise<string | undefined>
  remove: (path: string, options?: RmOptions) => Promise<void>
  exists: (path: string) => boolean
  copyFile: (src: string, dest: string) => Promise<void>
  rename: (oldPath: string, newPath: string) => Promise<void>
  readTextFile: (path: string) => Promise<string>
  writeFile: (path: string, content: Uint8Array) => Promise<void>
  writeTextFile: (path: string, content: string) => Promise<void>
}

interface ClipboardAPI {
  writeText: (text: string) => void
}

interface ShellAPI {
  showItemInFolder: (path: string) => Promise<void>
}
interface LogAPI {
  info: (...params: Array<unknown>) => void
  warn: (...params: Array<unknown>) => void
  error: (...params: Array<unknown>) => void
  debug: (...params: Array<unknown>) => void
}

interface SqlAPI {
  execute: (
    type: 'main' | 'deploy',
    query: string,
    values?: Array<unknown>
  ) => Promise<DatabaseExecuteResult>
  select: <T>(type: 'main' | 'deploy', query: string, values?: Array<unknown>) => Promise<T>
}

interface DeployAPI {
  deploy: (props: DeployInvokeOptions) => Promise<string>
  stop: (recordId: string) => Promise<void>
  compressTo: (options: CompressOptions) => Promise<void>
}

interface UpgradeProgress {
  percent: number
  bytesPerSecond: number
  transferred: number
  total: number
}

interface AppAPI {
  checkUpgrade: () => Promise<{
    updateAvailable: boolean
    currentVersion: string
    newVersion?: string
    isLatest?: boolean
  }>
  startDownload: () => Promise<void>
  installUpgrade: () => Promise<void>
  onProgress: (callback: (progress: UpgradeProgress) => void) => () => void
  onDownloaded: (callback: () => void) => () => void
  onError: (callback: (error: string) => void) => () => void
  main: {
    devTool: () => Promise<void>
  }
}

declare global {
  interface Window {
    axios: AxiosInstance
    dialogAPI: DialogAPI
    pathAPI: PathAPI
    osAPI: OsAPI
    fsAPI: FsAPI
    clipboardAPI: ClipboardAPI
    shellAPI: ShellAPI
    logAPI: LogAPI
    sqlAPI: SqlAPI
    deployAPI: DeployAPI
    appAPI: AppAPI
  }
}
