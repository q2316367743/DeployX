import type { DeployLog, DeployStep } from '@common/entity'
import { MessageUtil, formatDatetime } from '@/util'
import {
  Descriptions,
  DescriptionsItem,
  DrawerPlugin,
  Paragraph,
  Steps,
  Tag
} from 'tdesign-vue-next'
import { deployLogList, deployStepList } from '@/modules/deploy'
import type { TdStepItemProps } from 'tdesign-vue-next/es/steps/type'
import MonacoEditor from '@/components/MonacoEditor/MonacoEditor.vue'

const stepTypeLabel: Record<string, string> = {
  local_build: '本地构建',
  local_post: '本地推送',
  remote_pre: '部署前执行',
  remote_deploy: '远程部署',
  remote_post: '部署后执行'
}

const statusThemeMap: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  pending: 'default',
  running: 'warning',
  success: 'success',
  failed: 'danger',
  skipped: 'default'
}

const statusLabel: Record<string, string> = {
  pending: '等待中',
  running: '执行中',
  success: '成功',
  failed: '失败',
  skipped: '已跳过'
}

export const openDeployStepListDrawer = (recordId: string) => {
  const list = ref(new Array<DeployStep>())
  const loading = ref(false)
  const currentStep = ref<DeployStep>()
  const logs = ref(new Array<DeployLog>())
  const logLoading = ref(false)
  const pollingTimer = ref<number | null>(null)
  const tableRef = ref()

  const text = computed(() => logs.value.map((e) => e.content).join('\n'))

  const loadList = () => {
    if (loading.value) return
    loading.value = true
    deployStepList(recordId)
      .then((res) => {
        list.value = res
        // 默认选中最新的非 pending 步骤，如果都是 pending 则选第一个
        const runningOrLatest = res.find((s) => s.status !== 'pending') || res[0]
        if (runningOrLatest) {
          currentStep.value = runningOrLatest
          loadLogs(runningOrLatest.id)
        }
      })
      .catch((e) => {
        MessageUtil.error('获取失败', e)
      })
      .finally(() => {
        loading.value = false
      })
  }

  const loadLogs = (stepId: string) => {
    stopPolling()
    logLoading.value = true
    deployLogList(stepId)
      .then((res) => {
        logs.value = res
        scrollToBottom()
      })
      .catch((e) => {
        MessageUtil.error('获取日志失败', e)
      })
      .finally(() => {
        logLoading.value = false
        // 如果当前选中步骤是 pending 或 running，开始轮询
        const step = list.value.find((s) => s.id === stepId)
        if (step?.status === 'pending' || step?.status === 'running') {
          startPolling(stepId)
        }
      })
  }

  const startPolling = (stepId: string) => {
    stopPolling()
    pollingTimer.value = window.setInterval(async () => {
      try {
        // 先刷新步骤列表
        const steps = await deployStepList(recordId)
        list.value = steps
        const current = steps.find((s) => s.id === stepId)
        currentStep.value = current || undefined

        // 如果没有任何步骤是 pending 或 running，停止轮询
        const hasActiveStep = steps.some((s) => s.status === 'pending' || s.status === 'running')
        // 始终刷新日志
        logs.value = await deployLogList(stepId)
        scrollToBottom()

        if (!hasActiveStep) {
          stopPolling()
        }
      } catch (e) {
        stopPolling()
        MessageUtil.error('轮询失败', e)
      }
    }, 2000)
  }

  const stopPolling = () => {
    if (pollingTimer.value !== null) {
      clearInterval(pollingTimer.value)
      pollingTimer.value = null
    }
  }

  const scrollToBottom = () => {
    if (logs.value.length === 0) return
    nextTick(() => {
      tableRef.value?.scrollToElement({ rowIndex: logs.value.length - 1 })
    })
  }

  const selectStep = (step: DeployStep) => {
    currentStep.value = step
    loadLogs(step.id)
  }

  loadList()

  const currentStepId = computed({
    get: () => {
      return currentStep.value?.id || ''
    },
    set: (res) => {
      const t = list.value.find((s) => s.id === res)
      if (t) {
        selectStep(t)
      }
    }
  })

  const dp = DrawerPlugin({
    header: '部署步骤',
    footer: false,
    closeBtn: true,
    size: '100vw',
    onClose: () => {
      stopPolling()
      dp.destroy?.()
    },
    default: () => (
      <div class="deploy-step-drawer">
        {/* 步骤条 */}
        <Steps
          options={list.value.map(
            (step) =>
              ({
                title: stepTypeLabel[step.step_type] || step.step_type,
                value: step.id,
                icon: () => (
                  <Tag theme={statusThemeMap[step.status]} variant="light" size="small">
                    {statusLabel[step.status]}
                  </Tag>
                ),
                content: () =>
                  step.started_at ? (
                    <div style="font-size: 12px; color: #999;">
                      {step.started_at} {step.finished_at ? `→ ${step.finished_at}` : ''}
                    </div>
                  ) : undefined
              }) as TdStepItemProps
          )}
          v-model={currentStepId.value}
          theme="dot"
          style="margin-bottom: 16px;"
        />

        {/* 当前步骤详情 */}
        {currentStep.value && (
          <Descriptions bordered column={2} style="margin-bottom: 16px;">
            {[
              {
                label: '步骤名称',
                content: stepTypeLabel[currentStep.value.step_type] || currentStep.value.step_name
              },
              {
                label: '状态',
                content: () => (
                  <Tag
                    theme={
                      currentStep.value?.status
                        ? statusThemeMap[currentStep.value.status]
                        : undefined
                    }
                    variant="light"
                  >
                    {currentStep.value?.status ? statusLabel[currentStep.value.status] : ''}
                  </Tag>
                )
              },
              {
                label: '开始时间',
                content: currentStep.value.started_at
                  ? formatDatetime(currentStep.value.started_at)
                  : '-'
              },
              {
                label: '结束时间',
                content: currentStep.value.finished_at
                  ? formatDatetime(currentStep.value.finished_at)
                  : '-'
              },
              ...(currentStep.value.error
                ? [
                    {
                      label: '错误信息',
                      content: () => (
                        <Paragraph
                          style={{ margin: '0' }}
                          ellipsis={{
                            row: 1,
                            tooltipProps: {
                              content: currentStep.value?.error,
                              showArrow: false
                            }
                          }}
                        >
                          {currentStep.value?.error}
                        </Paragraph>
                      )
                    }
                  ]
                : [])
            ].map((e) => (
              <DescriptionsItem
                label={e.label}
                key={e.label}
                content={(typeof e.content === 'string' ? e.content : e.content()) as never}
              />
            ))}
          </Descriptions>
        )}

        {/* 日志表格 */}
        <MonacoEditor
          v-model={text.value}
          height={currentStep.value?.error ? 'calc(100vh - 330px)' : 'calc(100vh - 300px)'}
          readonly={true}
          language={'plaintext'}
        />
      </div>
    )
  })
}
