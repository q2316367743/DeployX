// 打印相关参数
import { autoUpdater, UpdateInfo } from 'electron-updater'
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'
import { logError } from '$/global/Logger'
import { APP_VERSION } from '@common/global'
import { getMainWindow } from '$/modules/app/MainWindow'

const ELECTRON_KEY = 'DJCotpvzuTDzJbPZCbbQXw'
const X_ACCESS_KEY = 'tNbUJ4Qj8XRJzxeeMbmLDQ'

const FeedURL = `https://api.upgrade.toolsetlink.com/v1/electron/upgrade?electronKey=${ELECTRON_KEY}&versionName=${APP_VERSION}&appointVersionName=&devModelKey=&devKey=&platform=${process.platform}&arch=${process.arch}`
autoUpdater.setFeedURL({
  url: FeedURL,
  provider: 'generic'
})
autoUpdater.requestHeaders = {
  'X-AccessKey': X_ACCESS_KEY
}

// 当前是否有可用的更新
let currentUpdateInfo: UpdateInfo | null = null

/**
 * 比较两个语义化版本号
 * @returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
function compareVersion(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(Number)
  const parts2 = v2.split('.').map(Number)
  const maxLen = Math.max(parts1.length, parts2.length)

  for (let i = 0; i < maxLen; i++) {
    const n1 = parts1[i] || 0
    const n2 = parts2[i] || 0
    if (n1 > n2) return 1
    if (n1 < n2) return -1
  }
  return 0
}

export const checkUpgrade = async () => {
  // 开发环境下不检查更新
  if (is.dev) {
    return {
      updateAvailable: false,
      currentVersion: APP_VERSION,
      isLatest: true
    }
  }

  const result = await autoUpdater.checkForUpdates()
  console.log('result: ', result)

  if (!result || !result.updateInfo) {
    return {
      error: '无法获取更新信息',
      currentVersion: APP_VERSION
    }
  }

  const remoteVersion = result.updateInfo.version
  const cmp = compareVersion(remoteVersion, app.getVersion())

  if (cmp > 0) {
    // 远程版本大于当前版本，有更新
    currentUpdateInfo = result.updateInfo
    return {
      updateAvailable: true,
      currentVersion: APP_VERSION,
      newVersion: remoteVersion
    }
  } else {
    // 当前已是最新版本
    return {
      updateAvailable: false,
      currentVersion: APP_VERSION,
      isLatest: true
    }
  }
}

export const startDownload = async () => {
  return new Promise<void>((resolve, reject) => {
    const result = currentUpdateInfo
    if (!result) {
      logError('[流程] 未检查到更新信息，请先调用 checkUpgrade')
      reject(new Error('未检查到更新信息'))
      return
    }

    autoUpdater.autoDownload = false
    autoUpdater.setFeedURL({
      url: result.path,
      provider: 'generic'
    })
    console.log('[流程] 下载更新开始，URL:', result.path)

    autoUpdater.on('download-progress', (progressObj) => {
      getMainWindow()?.webContents.send('upgrade/progress', {
        percent: progressObj.percent,
        bytesPerSecond: progressObj.bytesPerSecond,
        transferred: progressObj.transferred,
        total: progressObj.total
      })
    })

    autoUpdater.on('update-downloaded', () => {
      console.log('[流程] 下载更新完成')
      getMainWindow()?.webContents.send('upgrade/downloaded')
      resolve()
    })

    autoUpdater.on('error', (err) => {
      console.error('[流程] 下载更新失败:', err)
      getMainWindow()?.webContents.send('upgrade/error', err.message)
      reject(err)
    })

    autoUpdater.downloadUpdate().catch((err) => {
      console.error('[流程] 下载更新失败:', err)
      console.error('[DEBUG] 错误堆栈:', (err as Error)?.stack)
      reject(err)
    })
  })
}

export const installUpgrade = () => {
  console.log('[流程] 开始安装更新')
  autoUpdater.quitAndInstall()
}
