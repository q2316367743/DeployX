import { DeployRecordDao, DeployStepDao } from './dao'
import { logInfo, logWarning } from '$/global/Logger'

// 引用 DeployInvoke 中的运行中进程映射（通过模块导出共享）
let runningProcesses: Map<string, { stop: () => void }> | null = null

/**
 * 设置运行中进程映射（由 DeployInvoke 模块设置）
 */
export function setRunningProcesses(map: Map<string, { stop: () => void }>): void {
  runningProcesses = map
}

/**
 * 停止部署执行
 * @param recordId 执行记录ID
 */
export async function deployStop(recordId: string): Promise<void> {
  logInfo(`收到停止部署请求, recordId: ${recordId}`)

  // 先尝试通过运行中进程映射停止
  if (runningProcesses) {
    const controller = runningProcesses.get(recordId)
    if (controller) {
      controller.stop()
      logInfo(`部署已停止, recordId: ${recordId}`)
      return
    }
  }

  logWarning(`未在运行中的进程映射中找到部署, recordId: ${recordId}, 尝试兜底停止`)

  // 兜底：直接更新数据库状态
  const record = DeployRecordDao.getById(recordId)

  if (!record) {
    logWarning(`执行记录不存在, recordId: ${recordId}`)
    throw new Error(`执行记录不存在: ${recordId}`)
  }

  if (record.status !== 'running') {
    logInfo(`部署已结束，无需停止, recordId: ${recordId}, 当前状态: ${record.status}`)
    return
  }

  // 将所有待执行和运行中的步骤标记为失败
  const steps = DeployStepDao.getByRecordId(recordId)
  const now = new Date().toISOString()

  for (const step of steps) {
    if (step.status === 'pending' || step.status === 'running') {
      DeployStepDao.updateStatus(step.id, 'failed', '用户停止部署', '', now)
    }
  }

  // 更新记录状态
  DeployRecordDao.updateStatus(recordId, 'failed', '用户停止部署', now)
  logInfo(`部署已通过兜底机制停止, recordId: ${recordId}`)
}
