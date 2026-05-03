<template>
  <div class="flex gap-8px w-full">
    <t-input v-model="data" class="w-full" :placeholder />
    <t-button variant="outline" theme="primary" @click="handleSelect">{{ btn }}</t-button>
  </div>
</template>
<script lang="ts" setup>
import { FileFilter } from '@common/params'

const data = defineModel({
  type: String,
  default: ''
})

const props = defineProps({
  title: String,
  defaultPath: String,
  buttonLabel: String,
  filters: {
    type: Object as PropType<Array<FileFilter>>
  },
  properties: {
    type: Object as PropType<
      Array<
        | 'openFile'
        | 'openDirectory'
        | 'multiSelections'
        | 'showHiddenFiles'
        | 'createDirectory'
        | 'promptToCreate'
        | 'noResolveAliases'
        | 'treatPackageAsDirectory'
        | 'dontAddToRecent'
      >
    >
  },
  message: String,
  securityScopedBookmarks: Boolean,
  placeholder: String,
  label: {
    type: String,
    default: ''
  }
})

const btn = computed(() => {
  if (props.label) return props.label
  if (props.properties?.includes('openDirectory')) return '选择文件夹'
  return '选择文件'
})

const handleSelect = () => {
  window.dialogAPI.open(props).then((result) => {
    data.value = result ? result[0] || '' : ''
  })
}
</script>
<style scoped lang="less"></style>
