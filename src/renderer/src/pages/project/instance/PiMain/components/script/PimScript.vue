<template>
  <div class="pim-script">
    <div class="script-header">
      <div class="header-info">
        <h3 class="script-title">部署脚本</h3>
        <p class="script-hint">管理本地构建和远程部署脚本</p>
      </div>
      <div class="header-actions">
        <t-input
          v-model="searchText"
          placeholder="搜索脚本名称..."
          :style="{ width: '200px' }"
          clearable
        >
          <template #prefix-icon>
            <search-icon />
          </template>
        </t-input>
        <t-button theme="primary" @click="handleAdd">
          <template #icon>
            <add-icon />
          </template>
          新增脚本
        </t-button>
      </div>
    </div>

    <div v-if="filteredScripts.length > 0" class="script-grid">
      <DeployScriptCard
        v-for="script in filteredScripts"
        :key="script.id"
        :script="script"
        @reload="loadData"
      />
    </div>

    <t-empty v-else description="暂无部署脚本，请添加" :style="{ padding: '48px 0' }" />
  </div>
</template>

<script lang="ts" setup>
import { type DeployScriptList } from '@common/entity/deploy/DeployScript'
import { listDeployScript } from '@/service/deploy/DeployScriptService'
import { addScript } from './PimScriptFunc'
import { MessageUtil } from '@/util'
import { AddIcon, SearchIcon } from 'tdesign-icons-vue-next'
import DeployScriptCard from '@/pages/project/components/deploy/DeployScriptCard.vue'

const props = defineProps({
  projectId: {
    type: String,
    required: true
  },
  instanceId: {
    type: String,
    required: true
  }
})

const loading = ref(false)
const scripts = ref<DeployScriptList[]>([])
const searchText = ref('')

const filteredScripts = computed(() => {
  if (!searchText.value) return scripts.value
  const keyword = searchText.value.toLowerCase()
  return scripts.value.filter((s) => s.name.toLowerCase().includes(keyword))
})

const loadData = async () => {
  loading.value = true
  try {
    scripts.value = await listDeployScript(props.projectId, props.instanceId)
  } catch (e) {
    MessageUtil.error('获取脚本列表失败', e)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  addScript(props.projectId, props.instanceId, loadData)
}

onMounted(() => {
  loadData()
})
</script>

<style scoped lang="less">
@import 'PimScript.less';
</style>
