import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import type { HostCore } from '@common/entity/host/Host'
import { Client as SshClient, type ConnectConfig } from 'ssh2'
import { logDebug, logError, logInfo } from '$/global/Logger'

export interface ExecuteCallback {
  onLog?: (stream: 'stdout' | 'stderr', content: string) => void
}

/**
 * 远程执行命令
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

  const client = await connectSsh(host)
  try {
    logDebug(`SSH 连接成功`)
    for (const commandLine of commandLines) {
      logDebug(`执行远程命令: ${commandLine}`)
      const exitCode = await executeRemoteCommand(client, deployPath, commandLine, callback)
      if (exitCode !== 0) {
        logError(`远程命令执行失败: ${commandLine}, 退出码: ${exitCode}`)
        return exitCode
      }
    }
    return 0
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

function executeRemoteCommand(
  client: SshClient,
  workDir: string,
  command: string,
  callback?: ExecuteCallback
): Promise<number> {
  return new Promise((resolve) => {
    const fullCommand = workDir ? `cd ${workDir} && ${command}` : command

    client.exec(fullCommand, (err, stream) => {
      if (err) {
        logError(`远程命令执行出错: ${command}, 错误: ${err.message}`)
        callback?.onLog?.('stderr', `SSH exec error: ${err.message}`)
        resolve(1)
        return
      }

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
