<template>
  <div class="script-card">
    <div class="card-header">
      <div class="card-title-row">
        <play-circle-icon
          class="card-icon"
          :class="script.script_type === 'remote' ? 'icon-remote' : 'icon-local'"
        />
        <span class="card-title">{{ script.name }}</span>
      </div>
      <t-tag
        :theme="script.script_type === 'remote' ? 'warning' : 'success'"
        variant="light"
        size="small"
      >
        {{ script.script_type === 'remote' ? '远程部署' : '本地构建' }}
      </t-tag>
    </div>

    <div class="card-body">
      <p class="card-description">{{ script.description || '暂无描述' }}</p>
      <div v-if="script.local_work_dir" class="card-meta">
        <folder-1-icon class="meta-icon" />
        <span class="meta-text">{{ script.local_work_dir }}</span>
      </div>
      <div v-if="script.target_dir" class="card-meta">
        <link-unlink-icon class="meta-icon" />
        <span class="meta-text">{{ script.target_dir }}</span>
      </div>
    </div>

    <div class="card-footer">
      <span class="card-time">{{ formatDatetime(script.updated_at) }}</span>
      <div class="card-actions">
        <t-link theme="success" @click.stop="handleExecute(script)">执行</t-link>
        <t-link theme="warning" @click.stop="openDeployRecordDrawer(script.id)">记录</t-link>
        <t-link theme="primary" @click.stop="handleEdit(script)">编辑</t-link>
        <t-link theme="danger" @click.stop="handleDelete(script)">删除</t-link>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { openDeployRecordDrawer } from '@/pages/project/components/deploy/DeployRecordDrawer'
import { Folder1Icon, LinkUnlinkIcon, PlayCircleIcon } from 'tdesign-icons-vue-next'
import type { DeployScriptList } from '@common/entity'
import {
  deleteScript,
  updateScript
} from '@/pages/project/instance/PiMain/components/script/PimScriptFunc'
import { formatDatetime, MessageBoxUtil } from '@/util'
import { deployInvoke } from '@/modules/deploy'

defineProps({
  script: {
    type: Object as PropType<DeployScriptList>,
    required: true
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
    deployInvoke(row.id)
  })
}
</script>
<style scoped lang="less">
.script-card {
  background: var(--fluent-card-bg);
  backdrop-filter: var(--fluent-acrylic-blur);
  border-radius: var(--fluent-radius-card);
  border: 1px solid var(--fluent-card-border);
  box-shadow: var(--fluent-card-shadow);
  padding: 16px;
  cursor: pointer;
  transition: all var(--fluent-transition-fast);
  display: flex;
  flex-direction: column;
  gap: 12px;

  &:hover {
    box-shadow: var(--fluent-card-shadow-hover);
    border-color: var(--fluent-accent-color);
    transform: translateY(-2px);
  }
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.card-icon {
  width: 20px;
  height: 20px;
  color: var(--td-success-color);
  flex-shrink: 0;

  &.icon-remote {
    color: var(--td-warning-color);
  }
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--td-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-description {
  font-size: 13px;
  color: var(--td-text-color-secondary);
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--td-text-color-placeholder);
}

.meta-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.meta-text {
  font-family: 'JetBrains Mono', monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--fluent-border-subtle);
}

.card-time {
  font-size: 12px;
  color: var(--td-text-color-placeholder);
}

.card-actions {
  display: flex;
  gap: 12px;
}
</style>
