<template>
  <t-tooltip content="点击检查更新" :disabled="isDev">
    <t-tag
      :theme="status === 'available' ? 'danger' : 'warning'"
      class="cursor-pointer"
      @click="handleClick"
    >
      <template #icon>
        <cloud-upload-icon v-if="status === 'available'" />
        <loading-icon v-else-if="status === 'checking'" />
        <cloud-download-icon v-else-if="status === 'downloading'" />
        <check-circle-icon v-else-if="status === 'latest'" />
        <info-circle-icon v-else />
      </template>
      <!-- 开发环境 -->
      <template v-if="status === 'idle'"> v{{ currentVersion }} </template>

      <!-- 检查中 -->
      <template v-else-if="status === 'checking'"> 检查中... </template>

      <!-- 已是最新版本 -->
      <template v-else-if="status === 'latest'"> v{{ currentVersion }} </template>

      <!-- 有更新可用 -->
      <template v-else-if="status === 'available'"> 有更新 v{{ newVersion }} </template>

      <!-- 下载中：显示进度条 -->
      <template v-else-if="status === 'downloading'">
        <t-progress
          class="upgrade-progress"
          :percentage="progress"
          :label="progressText"
          :stroke-width="16"
          :theme="'line'"
          :status="'active'"
        />
      </template>

      <!-- 下载完成 -->
      <template v-else-if="status === 'downloaded'"> 更新已就绪 </template>

      <!-- 错误状态 -->
      <template v-else-if="status === 'error'"> 更新失败 </template>
    </t-tag>
  </t-tooltip>
</template>

<script lang="ts" setup>
import {
  InfoCircleIcon,
  CheckCircleIcon,
  CloudUploadIcon,
  LoadingIcon,
  CloudDownloadIcon
} from 'tdesign-icons-vue-next'
import { useUpgradeStore } from '@/store/components/UpgradeStore'
import { storeToRefs } from 'pinia'
import MessageBoxUtil from '@/util/model/MessageBoxUtil'

const store = useUpgradeStore()
const { status, currentVersion, newVersion, progress, progressText } = storeToRefs(store)
const isDev = import.meta.env.DEV

// 组件挂载时检查更新
store.checkUpgrade()

async function handleClick() {
  if (isDev) return
  if (status.value === 'idle' || status.value === 'error' || status.value === 'latest') {
    store.checkUpgrade()
  } else if (status.value === 'available') {
    try {
      await MessageBoxUtil.confirm(
        `发现新版本 v${newVersion.value}，是否立即下载更新？`,
        '版本更新',
        { confirmButtonText: '立即下载', cancelButtonText: '取消' }
      )
      store.startDownload()
    } catch {
      // 用户取消
    }
  }
}
</script>

<style scoped lang="less">
@import '../less/footer-button.less';
.upgrade-progress {
  width: 100px;
}
</style>
