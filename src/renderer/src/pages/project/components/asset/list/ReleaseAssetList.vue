<template>
  <t-card size="small" :title="title">
    <template #actions>
      <t-button
        variant="outline"
        size="small"
        :loading="compressing"
        :disabled="compressDisable"
        @click="handleCompress"
      >
        {{ compressing ? '压缩中...' : '下载附件' }}
      </t-button>
    </template>
    <div class="release-asset-list">
      <t-loading :loading="loading">
        <div v-if="items.length === 0 && showEmpty" class="empty-state">
          <file-icon size="48px" />
          <p>暂无附件</p>
        </div>
        <div v-else class="file-list">
          <div
            v-for="item in items"
            :key="item.path"
            class="file-item"
            @click="handleFileClick(item)"
          >
            <div class="file-icon">
              <file-word-icon v-if="item.file_type === 1" />
              <file-code-icon v-else-if="item.file_type === 2" />
              <file-icon v-else />
            </div>
            <div class="file-name">{{ item.filename }}</div>
            <t-tag variant="outline" theme="primary" size="small" class="file-meta">
              {{ ReleaseAssetListItemTypeLabel[item.file_type] || '未知类型' }}
            </t-tag>
          </div>
        </div>
      </t-loading>
    </div>
  </t-card>
</template>

<script lang="ts" setup>
import { MessageUtil } from '@/util'
import { FileCodeIcon, FileIcon, FileWordIcon } from 'tdesign-icons-vue-next'
import {
  type ReleaseAssetListItem,
  ReleaseAssetListItemTypeLabel,
  type ReleaseAssetScope
} from '@/pages/project/components/asset/types'
import { openAssertContentDialog } from '@/pages/project/components/asset/list/AssertContentDialog'
import { loadAssetList } from '@/pages/project/components/asset/func'
import { compressList } from '@/pages/project/components/asset/compress'

const props = defineProps({
  projectId: {
    type: String,
    required: true
  },
  scopeId: {
    type: String,
    required: true
  },
  scope: {
    type: String as PropType<ReleaseAssetScope>,
    required: true
  },
  showEmpty: {
    type: Boolean,
    default: true
  },
  filename: {
    type: String,
    default: () => `${Date.now()}`
  },
  title: {
    type: String,
    default: '附件列表'
  }
})

const items = ref<Array<ReleaseAssetListItem>>([])
const loading = ref(false)
const compressing = ref(false)

const compressDisable = computed(() => {
  return items.value.length === 0
})

const loadAssets = async () => {
  loading.value = true
  try {
    items.value = await loadAssetList(props.projectId, props.scope, props.scopeId)
  } catch (error) {
    MessageUtil.error('获取附件列表失败', error)
  } finally {
    loading.value = false
  }
}

const handleFileClick = async (asset: ReleaseAssetListItem) => {
  if (asset.file_type === 3) {
    // 附件
    MessageUtil.warning('附件无法预览，请下载后查看')
    return
  }
  openAssertContentDialog(asset)
}

const handleCompress = () => {
  if (compressing.value) return
  compressList(props.filename, items.value)
    .then(() => MessageUtil.success('下载完成'))
    .catch((e) => MessageUtil.error('无法下载', e))
    .finally(() => {
      compressing.value = false
    })
}
onMounted(() => {
  loadAssets()
})
</script>

<style scoped lang="less">
@import 'ReleaseAssetList.less';
@import 'ReleaseAssetFileList.less';
</style>
