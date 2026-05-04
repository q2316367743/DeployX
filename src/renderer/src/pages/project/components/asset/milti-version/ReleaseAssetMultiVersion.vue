<template>
  <t-card size="small" :title="title" bordered shadow>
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
    <div v-for="(version, index) in versions" :key="version.id" class="version-item">
      <template v-if="items[index] && items[index]?.length > 0">
        <version-title :version="version" />
        <div class="file-list">
          <div
            v-for="item in items[index]"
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
      </template>
    </div>
  </t-card>
</template>
<script lang="ts" setup>
import { ReleaseVersion } from '@common/entity'
import VersionTitle from '@/pages/project/components/VersionTitle.vue'
import { loadAssetList } from '@/pages/project/components/asset/func'
import { MessageUtil } from '@/util'
import {
  ReleaseAssetListItem,
  ReleaseAssetListItemTypeLabel
} from '@/pages/project/components/asset/types'
import { openAssertContentDialog } from '@/pages/project/components/asset/list/AssertContentDialog'
import { compressVersions } from '@/pages/project/components/asset/compress'
import { FileCodeIcon, FileIcon, FileWordIcon } from 'tdesign-icons-vue-next'

const props = defineProps({
  versions: {
    type: Object as PropType<Array<ReleaseVersion>>,
    default: () => new Array<ReleaseVersion>()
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

const loading = ref(false)
const compressing = ref(false)
const items = ref<Array<Array<ReleaseAssetListItem>>>([])

const compressDisable = computed(() => {
  return !items.value.some((item) => item.length > 0)
})

const loadAssets = async () => {
  loading.value = true
  try {
    items.value = await Promise.all(
      props.versions.map(async (version) =>
        loadAssetList(version.project_id, 'version', version.id)
      )
    )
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
  compressVersions(
    props.filename,
    items.value.map((item, i) => ({
      version: props.versions[i]?.version,
      items: item
    }))
  )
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
@import '../list/ReleaseAssetFileList.less';
</style>
