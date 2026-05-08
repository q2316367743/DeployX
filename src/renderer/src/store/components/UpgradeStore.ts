import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import MessageBoxUtil from '@/util/model/MessageBoxUtil'

export type UpgradeStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'latest'
  | 'error'

export const useUpgradeStore = defineStore('upgrade', () => {
  // 状态
  const status = ref<UpgradeStatus>('idle')
  const currentVersion = ref<string>('')
  const newVersion = ref<string>('')
  const progress = ref<number>(0)
  const errorMessage = ref<string>('')
  const isLatest = ref<boolean>(false)

  // 事件监听器清理函数
  let unlistenProgress: (() => void) | null = null
  let unlistenDownloaded: (() => void) | null = null
  let unlistenError: (() => void) | null = null

  // 计算属性
  const hasUpdate = computed(
    () =>
      status.value === 'available' ||
      status.value === 'downloading' ||
      status.value === 'downloaded'
  )
  const isDownloading = computed(() => status.value === 'downloading')
  const isDownloaded = computed(() => status.value === 'downloaded')
  const progressText = computed(() => `${progress.value.toFixed(1)}%`)

  // 安装更新
  async function install() {
    await window.appAPI.installUpgrade()
  }

  // 下载完成后自动弹窗提示安装
  async function handleDownloadComplete() {
    try {
      await MessageBoxUtil.confirm(
        `新版本 v${newVersion.value} 已下载完成，是否立即安装并重启应用？`,
        '安装更新',
        { confirmButtonText: '立即安装', cancelButtonText: '稍后' }
      )
      install()
    } catch {
      // 用户选择稍后，保持 downloaded 状态
    }
  }

  // 检查更新
  async function checkUpgrade() {
    status.value = 'checking'
    try {
      const result = await window.appAPI.checkUpgrade()
      currentVersion.value = result.currentVersion
      if (result.updateAvailable && result.newVersion) {
        newVersion.value = result.newVersion
        status.value = 'available'
        isLatest.value = false
      } else if (result.isLatest) {
        status.value = 'latest'
        isLatest.value = true
      } else {
        status.value = 'idle'
      }
    } catch (e) {
      status.value = 'error'
      errorMessage.value = (e as Error).message
    }
  }

  // 开始下载
  async function startDownload() {
    status.value = 'downloading'
    progress.value = 0

    // 注册事件监听
    unlistenProgress = window.appAPI.onProgress((p) => {
      progress.value = p.percent
    })
    unlistenDownloaded = window.appAPI.onDownloaded(() => {
      cleanupListeners()
      status.value = 'downloaded'
      handleDownloadComplete()
    })
    unlistenError = window.appAPI.onError((err) => {
      cleanupListeners()
      status.value = 'error'
      errorMessage.value = err
    })

    try {
      await window.appAPI.startDownload()
    } catch (e) {
      cleanupListeners()
      status.value = 'error'
      errorMessage.value = (e as Error).message
    }
  }

  // 清理监听器
  function cleanupListeners() {
    unlistenProgress?.()
    unlistenDownloaded?.()
    unlistenError?.()
    unlistenProgress = null
    unlistenDownloaded = null
    unlistenError = null
  }

  // 重置状态
  function reset() {
    cleanupListeners()
    status.value = 'idle'
    progress.value = 0
    errorMessage.value = ''
  }

  return {
    // 状态
    status,
    currentVersion,
    newVersion,
    progress,
    errorMessage,
    isLatest,
    // 计算属性
    hasUpdate,
    isDownloading,
    isDownloaded,
    progressText,
    // 方法
    checkUpgrade,
    startDownload,
    install,
    reset
  }
})
