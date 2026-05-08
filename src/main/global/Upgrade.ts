// 打印相关参数
import { autoUpdater } from 'electron-updater'
import { app } from 'electron'
import { logError } from '$/global/Logger'
import { APP_VERSION } from '@common/global'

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

export const checkUpgrade = async () => {
  const result = await autoUpdater.checkForUpdates()
  // 打印返回结果
  console.log('result: ', result)

  if (!result || !result.updateInfo) {
    // 接口调用失败
    return {
      error: '无法获取更新信息',
      currentVersion: APP_VERSION
    }
  } else if (result.updateInfo.version === app.getVersion()) {
    // 返回的版本号与当前一致，则代表当前为最新版本
    return {
      updateAvailable: false,
      currentVersion: APP_VERSION
    }
  } else if (result.updateInfo.version) {
    return {
      updateAvailable: true,
      currentVersion: APP_VERSION,
      newVersion: result.updateInfo.version
    }
  }

  return {
    updateAvailable: false,
    currentVersion: app.getVersion()
  }
}

export const executeUpgrade = async () => {
  const result = await autoUpdater.checkForUpdates()
  if (!result || !result.updateInfo) {
    logError('[流程] 无法获取更新信息')
    return
  }

  // 打印检查更新接口返回结果
  console.log(result)

  autoUpdater.setFeedURL({
    url: result?.updateInfo.path,
    provider: 'generic'
  })
  console.log('[流程] 下载更新开始，URL:', result?.updateInfo.path)
  try {
    await autoUpdater.downloadUpdate()
    console.log('[流程] 下载更新完成')
  } catch (e) {
    console.error('[流程] 下载更新失败:', e)
    console.error('[DEBUG] 错误堆栈:', (e as Error)?.stack)
    throw e
  }
}
