import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import type { HostCore } from '@common/entity/host/Host'
import { Client as SshClient, type ConnectConfig } from 'ssh2'
import { logDebug, logError, logInfo } from '$/global/Logger'

export interface ExecuteCallback {
  onLog?: (stream: 'stdout' | 'stderr', content: string) => void
}

/**
 * 远程执行命令
 * 所有命令在同一个 SSH 会话中执行，共享环境变量和上下文
 */
export async function executeRemoteCommands(
  host: HostCore,
  script: DeployScriptView,
  commands: string,
  callback?: ExecuteCallback
): Promise<number> {
  const deployPath = script.deploy_path
  const commandLines = commands.split('\n').filter((cmd) => cmd.trim().length > 0)

  logInfo(`远程执行，主机: ${host.host}:${host.port}, 部署路径: ${deployPath}`)

  if (commandLines.length === 0) {
    return 0
  }

  const client = await connectSsh(host)
  try {
    logDebug(`SSH 连接成功`)

    // 将所有命令合并为一个脚本，在同一个 shell 会话中执行
    const scriptContent = commandLines.join('\n')
    logDebug(`执行远程脚本，共 ${commandLines.length} 条命令`)

    const exitCode = await executeInShell(client, deployPath, scriptContent, callback)
    if (exitCode !== 0) {
      logError(`远程脚本执行失败，退出码: ${exitCode}`)
    }
    return exitCode
  } finally {
    client.end()
  }
}

function connectSsh(host: HostCore): Promise<SshClient> {
  return new Promise((resolve, reject) => {
    const client = new SshClient()

    logDebug(`正在连接远程主机: ${host.host}:${host.port}`)

    const config: ConnectConfig = {
      host: host.host,
      port: host.port,
      username: host.auth_user
    }

    if (host.auth_type === 'password') {
      config.password = host.auth_password
    } else if (host.auth_type === 'secret') {
      config.privateKey = host.auth_secret
      if (host.auth_password) {
        config.passphrase = host.auth_password
      }
    }

    client.on('ready', () => resolve(client))
    client.on('error', (err) => {
      logError(`SSH 连接失败: ${host.host}:${host.port}, 错误: ${err.message}`)
      reject(err)
    })
    client.connect(config)
  })
}

/**
 * 在单个 SSH shell 会话中执行脚本内容
 */
function executeInShell(
  client: SshClient,
  workDir: string,
  scriptContent: string,
  callback?: ExecuteCallback
): Promise<number> {
  return new Promise((resolve) => {
    // 使用 bash -s 在单个会话中执行多行脚本
    const fullCommand = workDir ? `cd ${workDir} && bash -s` : 'bash -s'

    client.exec(fullCommand, (err, stream) => {
      if (err) {
        logError(`远程 shell 启动失败: ${err.message}`)
        callback?.onLog?.('stderr', `SSH shell error: ${err.message}`)
        resolve(1)
        return
      }

      // 将脚本内容写入 stdin
      stream.write(scriptContent + '\n')
      stream.end()

      stream.on('close', (code) => {
        resolve(code ?? 1)
      })

      stream.stdout.on('data', (data) => {
        callback?.onLog?.('stdout', data.toString())
      })

      stream.stderr.on('data', (data) => {
        callback?.onLog?.('stderr', data.toString())
      })
    })
  })
}
