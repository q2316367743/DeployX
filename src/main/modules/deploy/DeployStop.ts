import { DeployRecordDao, DeployStepDao } from './dao'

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
  // 先尝试通过运行中进程映射停止
  if (runningProcesses) {
    const controller = runningProcesses.get(recordId)
    if (controller) {
      controller.stop()
      return
    }
  }

  // 兜底：直接更新数据库状态
  const record = DeployRecordDao.getById(recordId)

  if (!record) {
    throw new Error(`执行记录不存在: ${recordId}`)
  }

  if (record.status !== 'running') {
    // 已经结束的部署，无需停止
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
}
