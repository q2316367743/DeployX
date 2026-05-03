import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import type { DeployStep, DeployStepType } from '@common/entity/deploy/DeployStep'
import type { HostCore } from '@common/entity/host/Host'
import type { DeployInvokeOptions } from '@common/params/DeployInvokeOptions'
import { DeployRecordDao, DeployStepDao, DeployLogDao } from './dao'
import { setRunningProcesses } from './DeployStop'
import {
  transferLocalFiles,
  transferRemoteFiles,
  executeLocalCommands,
  executeRemoteCommands
} from './executor'

// 停止状态管理
const runningProcesses = new Map<string, { stop: () => void }>()

/**
 * 调用部署引擎开始部署
 * @param options 参数
 * @return 生成的 recordId
 */
export async function deployInvoke(options: DeployInvokeOptions): Promise<string> {
  const { script, host, version_id } = options
  const isRemote = script.script_type === 'remote'

  // 1. 创建执行记录
  const recordId = DeployRecordDao.create({
    project_id: script.project_id,
    instance_id: script.instance_id,
    deploy_id: version_id,
    script_id: script.id,
    status: 'running',
    error_summary: '',
    started_at: new Date().toISOString(),
    finished_at: ''
  })

  // 2. 根据脚本类型创建执行步骤，并获取生成的 ID
  const steps = buildSteps(script, recordId, isRemote)
  const stepIds = DeployStepDao.createBatch(steps)

  // 将 ID 绑定到步骤对象
  const stepsWithId: Array<DeployStep> = steps.map((step, index) => ({
    ...step,
    id: stepIds[index],
    created_at: Date.now(),
    updated_at: Date.now()
  }))

  // 3. 开始执行步骤
  const stopController = {
    stopped: false,
    stop: () => {
      stopController.stopped = true
    }
  }
  runningProcesses.set(recordId, stopController)
  setRunningProcesses(runningProcesses)

  try {
    await executeSteps(script, host, recordId, stepsWithId, stopController)

    if (!stopController.stopped) {
      DeployRecordDao.updateStatus(recordId, 'success', '', new Date().toISOString())
    } else {
      DeployRecordDao.updateStatus(recordId, 'failed', '用户停止部署', new Date().toISOString())
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (!stopController.stopped) {
      DeployRecordDao.updateStatus(recordId, 'failed', errorMessage, new Date().toISOString())
    }
  } finally {
    runningProcesses.delete(recordId)
  }

  return recordId
}

/**
 * 停止部署
 */
export async function deployStop(recordId: string): Promise<void> {
  const controller = runningProcesses.get(recordId)
  if (controller) {
    controller.stop()
  }
}

// ==================== Internal Functions ====================

function buildSteps(
  script: DeployScriptView,
  recordId: string,
  isRemote: boolean
): Array<Omit<DeployStep, 'id' | 'created_at' | 'updated_at'>> {
  const steps: Array<Omit<DeployStep, 'id' | 'created_at' | 'updated_at'>> = []

  if (isRemote) {
    // 远程模式：创建所有步骤
    if (script.pre_deploy_commands) {
      steps.push({
        project_id: script.project_id,
        instance_id: script.instance_id,
        deploy_id: script.version_id,
        script_id: script.id,
        record_id: recordId,
        step_type: 'remote_pre',
        step_name: '部署前置',
        status: 'pending',
        started_at: '',
        finished_at: '',
        error: ''
      })
    }

    steps.push({
      project_id: script.project_id,
      instance_id: script.instance_id,
      deploy_id: script.version_id,
      script_id: script.id,
      record_id: recordId,
      step_type: 'remote_deploy',
      step_name: '远程部署',
      status: 'pending',
      started_at: '',
      finished_at: '',
      error: ''
    })

    if (script.post_deploy_commands) {
      steps.push({
        project_id: script.project_id,
        instance_id: script.instance_id,
        deploy_id: script.version_id,
        script_id: script.id,
        record_id: recordId,
        step_type: 'remote_post',
        step_name: '部署后置',
        status: 'pending',
        started_at: '',
        finished_at: '',
        error: ''
      })
    }
  } else {
    // 本地模式：只有 local_build 和 local_post
    if (script.local_commands) {
      steps.push({
        project_id: script.project_id,
        instance_id: script.instance_id,
        deploy_id: script.version_id,
        script_id: script.id,
        record_id: recordId,
        step_type: 'local_build',
        step_name: '本地构建',
        status: 'pending',
        started_at: '',
        finished_at: '',
        error: ''
      })
    }

    if (script.target_dir && script.match_rules) {
      steps.push({
        project_id: script.project_id,
        instance_id: script.instance_id,
        deploy_id: script.version_id,
        script_id: script.id,
        record_id: recordId,
        step_type: 'local_post',
        step_name: '本地传输',
        status: 'pending',
        started_at: '',
        finished_at: '',
        error: ''
      })
    }
  }

  return steps
}

async function executeSteps(
  script: DeployScriptView,
  host: HostCore,
  recordId: string,
  steps: DeployStep[],
  stopController: { stopped: boolean; stop: () => void }
): Promise<void> {
  for (const step of steps) {
    if (stopController.stopped) {
      throw new Error('部署已被用户停止')
    }

    const startedAt = new Date().toISOString()
    DeployStepDao.updateStatus(step.id, 'running', '', startedAt, '')

    try {
      await executeStep(step.step_type, script, host, (stream, content) => {
        DeployLogDao.append(recordId, step.id, stream, content)
      })

      if (stopController.stopped) {
        return Promise.reject(new Error('部署已被用户停止'))
      }

      DeployStepDao.updateStatus(step.id, 'success', '', startedAt, new Date().toISOString())
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      DeployStepDao.updateStatus(
        step.id,
        'failed',
        errorMessage,
        startedAt,
        new Date().toISOString()
      )

      // 将后续待执行步骤标记为失败
      DeployStepDao.markPendingAsFailed(recordId, step.step_type)

      throw error
    }
  }
}

async function executeStep(
  stepType: DeployStepType,
  script: DeployScriptView,
  host: HostCore,
  onLog: (stream: 'stdout' | 'stderr', content: string) => void
): Promise<void> {
  const callback = { onLog }

  switch (stepType) {
    case 'local_build':
      if (script.local_commands) {
        const exitCode = await executeLocalCommands(script, script.local_commands, callback)
        if (exitCode !== 0) {
          throw new Error(`本地构建失败，退出码: ${exitCode}`)
        }
      }
      break

    case 'local_post':
      if (script.target_dir) {
        await transferLocalFiles(script, {
          onFile: (source, target) => {
            onLog('stdout', `复制文件: ${source} -> ${target}\n`)
          }
        })
      }
      break

    case 'remote_pre':
      if (script.pre_deploy_commands) {
        const exitCode = await executeRemoteCommands(
          host,
          script,
          script.pre_deploy_commands,
          callback
        )
        if (exitCode !== 0) {
          throw new Error(`远程前置命令执行失败，退出码: ${exitCode}`)
        }
      }
      break

    case 'remote_deploy':
      await transferRemoteFiles(host, script, {
        onFile: (source, target) => {
          onLog('stdout', `传输文件: ${source} -> ${target}\n`)
        }
      })
      break

    case 'remote_post':
      if (script.post_deploy_commands) {
        const exitCode = await executeRemoteCommands(
          host,
          script,
          script.post_deploy_commands,
          callback
        )
        if (exitCode !== 0) {
          throw new Error(`远程后置命令执行失败，退出码: ${exitCode}`)
        }
      }
      break
  }
}
