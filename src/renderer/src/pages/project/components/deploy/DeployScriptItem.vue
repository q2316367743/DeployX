<template>
  <t-list size="small" split>
    <t-list-item v-for="script in scripts" :key="script.id">
      <t-list-item-meta :title="script.name" />
      <template #action>
        <t-space size="small">
          <t-link theme="success" @click.stop="handleExecute(script)">执行</t-link>
          <t-link theme="warning" @click.stop="openDeployRecordDrawer(script.id)">记录</t-link>
          <t-link theme="primary" @click.stop="handleEdit(script)">编辑</t-link>
          <t-link theme="danger" @click.stop="handleDelete(script)">删除</t-link>
        </t-space>
      </template>
    </t-list-item>
  </t-list>
</template>
<script lang="ts" setup>
import { DeployScriptList } from '@common/entity'
import { openDeployRecordDrawer } from '@/pages/project/components/deploy/DeployRecordDrawer'
import {
  deleteScript,
  updateScript
} from '@/pages/project/instance/PiMain/components/script/PimScriptFunc'
import { MessageBoxUtil } from '@/util'
import { deployInvoke } from '@/modules/deploy'

const props = defineProps({
  scripts: {
    type: Object as PropType<Array<DeployScriptList>>,
    required: true
  },
  deployId: {
    type: String
  }
})
const emit = defineEmits(['reload'])

const handleEdit = (row: DeployScriptList) => {
  updateScript(row, () => emit('reload'))
}

const handleDelete = (row: DeployScriptList) => {
  deleteScript(row.id, () => emit('reload'))
}

const handleExecute = (row: DeployScriptList) => {
  MessageBoxUtil.confirm('是否执行脚本', '执行脚本').then(() => {
    deployInvoke(row.id, props.deployId)
  })
}
</script>
<style scoped lang="less"></style>
