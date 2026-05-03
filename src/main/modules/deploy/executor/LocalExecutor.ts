import { spawn } from 'node:child_process'
import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import { logDebug, logError } from '$/global/Logger'

export interface ExecuteCallback {
  onLog?: (stream: 'stdout' | 'stderr', content: string) => void
}

/**
 * 本地执行命令
 * 所有命令在同一个 shell 进程中执行，共享环境变量和上下文
 */
export async function executeLocalCommands(
  script: DeployScriptView,
  commands: string,
  callback?: ExecuteCallback
): Promise<number> {
  const workDir = script.local_work_dir

  logDebug(`本地执行，工作目录: ${workDir}`)

  const commandLines = commands.split('\n').filter((cmd) => cmd.trim().length > 0)

  if (commandLines.length === 0) {
    return 0
  }

  // 将所有命令合并为一个脚本，在同一个 shell 进程中执行
  const scriptContent = commandLines.join('\n')
  logDebug(`执行本地脚本，共 ${commandLines.length} 条命令`)

  return executeInShell(workDir, scriptContent, callback)
}

/**
 * 在单个 shell 进程中执行脚本内容
 */
function executeInShell(
  workDir: string,
  scriptContent: string,
  callback?: ExecuteCallback
): Promise<number> {
  return new Promise((resolve) => {
    // 使用 bash -c 或 sh -c 在单个进程中执行所有命令
    const shell = process.platform === 'win32' ? 'cmd.exe' : 'bash'
    const shellArg = process.platform === 'win32' ? '/c' : '-c'

    const child = spawn(shell, [shellArg, scriptContent], {
      cwd: workDir,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe']
    })

    child.stdout.on('data', (data) => {
      const text = data.toString()
      callback?.onLog?.('stdout', text)
    })

    child.stderr.on('data', (data) => {
      const text = data.toString()
      callback?.onLog?.('stderr', text)
    })

    child.on('error', (err) => {
      logError(`本地脚本执行出错: ${err.message}`)
      callback?.onLog?.('stderr', `Script error: ${err.message}`)
      resolve(1)
    })

    child.on('close', (code) => {
      resolve(code ?? 1)
    })
  })
}
