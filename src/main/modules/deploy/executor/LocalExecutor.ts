import { spawn } from 'node:child_process'
import type { DeployScriptView } from '@common/entity/deploy/DeployScript'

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

  const commandLines = commands.split('\n').filter((cmd) => cmd.trim().length > 0)

  for (const commandLine of commandLines) {
    const exitCode = await executeCommand(workDir, commandLine, callback)
    if (exitCode !== 0) {
      return exitCode
    }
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
    })

    child.stderr.on('data', (data) => {
      callback?.onLog?.('stderr', data.toString())
    })

    child.on('error', (err) => {
      callback?.onLog?.('stderr', `Command error: ${err.message}`)
      resolve(1)
    })

    child.on('close', (code) => {
      resolve(code ?? 1)
    })
  })
}
