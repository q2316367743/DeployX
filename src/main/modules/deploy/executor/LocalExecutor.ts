import { spawn } from 'node:child_process'
import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import { logDebug, logError } from '$/global/Logger'

export interface ExecuteCallback {
  onLog?: (stream: 'stdout' | 'stderr', content: string) => void
}

/**
 * 本地执行命令
 */
export async function executeLocalCommands(
  script: DeployScriptView,
  commands: string,
  callback?: ExecuteCallback
): Promise<number> {
  const workDir = script.local_work_dir

  logDebug(`本地执行，工作目录: ${workDir}`)

  const commandLines = commands.split('\n').filter((cmd) => cmd.trim().length > 0)

  for (const commandLine of commandLines) {
    logDebug(`执行本地命令: ${commandLine}`)
    const exitCode = await executeCommand(workDir, commandLine, callback)
    if (exitCode !== 0) {
      logError(`本地命令执行失败: ${commandLine}, 退出码: ${exitCode}`)
      return exitCode
    }
    logDebug(`本地命令执行成功: ${commandLine}, 退出码: ${exitCode}`)
  }

  return 0
}

function executeCommand(
  workDir: string,
  command: string,
  callback?: ExecuteCallback
): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, {
      shell: true,
      cwd: workDir,
      stdio: ['ignore', 'pipe', 'pipe']
    })

    child.stdout.on('data', (data) => {
      callback?.onLog?.('stdout', data.toString())
      console.log('stdout', data.toString())
    })

    child.stderr.on('data', (data) => {
      callback?.onLog?.('stderr', data.toString())
      console.log('stderr', data.toString())
    })

    child.on('error', (err) => {
      logError(`本地命令执行出错: ${command}, 错误: ${err.message}`)
      callback?.onLog?.('stderr', `Command error: ${err.message}`)
      resolve(1)
    })

    child.on('close', (code) => {
      resolve(code ?? 1)
    })
  })
}
