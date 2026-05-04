<template>
  <div class="flex gap-8px w-full">
    <t-input v-model="data" class="w-full" :placeholder />
    <t-button variant="outline" theme="primary" @click="handleSelect">{{ btn }}</t-button>
  </div>
</template>
<script lang="ts" setup>
import { FileFilter, OpenDialogProperty } from '@common/params'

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
  message: String,
  securityScopedBookmarks: Boolean,
  placeholder: String,
  directory: Boolean,
  label: {
    type: String,
    default: ''
  }
})

const btn = computed(() => {
  if (props.label) return props.label
  if (props.directory) return '选择文件夹'
  return '选择文件'
})

const handleSelect = () => {
  const properties = new Array<OpenDialogProperty>()
  if (props.directory) {
    properties.push('openDirectory')
  }
  window.dialogAPI
    .open({
      title: props.title,
      defaultPath: props.defaultPath,
      buttonLabel: props.buttonLabel,
      filters: props.filters,
      message: props.message,
      securityScopedBookmarks: props.securityScopedBookmarks,
      properties: properties
    })
    .then((result) => {
      data.value = result ? result[0] || '' : ''
    })
}
</script>
<style scoped lang="less"></style>
