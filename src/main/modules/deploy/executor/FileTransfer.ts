import { existsSync } from 'node:fs'
import { mkdir, copyFile, readdir, rm } from 'node:fs/promises'
import { join, dirname, relative, sep } from 'node:path'
import type { DeployScriptView } from '@common/entity/deploy/DeployScript'
import type { HostCore } from '@common/entity/host/Host'
import { Client as SftpClient, type ConnectConfig, type SFTPWrapper } from 'ssh2'
import { logDebug, logError, logInfo } from '$/global/Logger'

export interface FileTransferCallback {
  onFile?: (source: string, target: string) => void
  onLog: (stream: 'stdout' | 'stderr', content: string) => void
}

/**
 * 本地文件传输 - 将文件从工作目录复制到目标目录
 */
export async function transferLocalFiles(
  script: DeployScriptView,
  callback?: FileTransferCallback
): Promise<void> {
  const workDir = script.local_work_dir
  const matchDir = script.build_output_dir || workDir
  const targetDir = script.target_dir || workDir
  const rules = normalizeRules(script.match_rules)

  callback?.onLog(
    'stdout',
    `本地文件传输，扫描目录: ${matchDir}, 目标目录: ${targetDir}, 扫描深度: ${script.scan_depth}， 匹配规则: ${rules.join(' | ')}\n`
  )

  const files = await collectFiles(matchDir, script.scan_depth, rules, script.match_mode)

  logInfo(`本地文件传输，源目录: ${matchDir}, 目标目录: ${targetDir}, 文件数量: ${files.length}`)

  for (const file of files) {
    const sourcePath = join(matchDir, file)
    const targetPath = join(targetDir, file)
    callback?.onFile?.(sourcePath, targetPath)

    logDebug(`复制文件: ${sourcePath} -> ${targetPath}`)

    const targetFolder = dirname(targetPath)
    if (!existsSync(targetFolder)) {
      logDebug('文件夹不存在，创建')
      await mkdir(targetFolder, { recursive: true })
    }
    if (existsSync(targetPath)) {
      logDebug(`目标文件「${targetPath}」存在，删除`)
      await rm(targetPath, { recursive: true, force: true })
    }

    await copyFile(sourcePath, targetPath)
  }
}

/**
 * 远程文件传输 - 通过 SFTP 将文件上传到远程服务器
 */
export async function transferRemoteFiles(
  host: HostCore,
  script: DeployScriptView,
  callback?: FileTransferCallback
): Promise<void> {
  const workDir = script.local_work_dir
  const targetDir = script.target_dir || script.deploy_path
  const rules = normalizeRules(script.match_rules)

  const files = await collectFiles(workDir, script.scan_depth, rules, script.match_mode)

  callback?.onLog(
    'stdout',
    `远程文件传输，主机: ${host.host}:${host.port}, 文件数量: ${files.length}`
  )

  const client = await connectSsh(host)
  try {
    const sftp = await getSftp(client)
    try {
      // Ensure target directory exists
      await sftpMkdir(sftp, targetDir)

      for (const file of files) {
        const sourcePath = join(workDir, file)
        const targetPath = join(targetDir, file)
        callback?.onFile?.(sourcePath, targetPath)

        logDebug(`上传文件: ${sourcePath} -> ${targetPath}`)

        // Ensure remote directory exists
        const remoteDir = targetPath.substring(0, targetPath.lastIndexOf('/'))
        if (remoteDir) {
          await sftpMkdir(sftp, remoteDir)
        }

        await new Promise<void>((resolve, reject) => {
          sftp.fastPut(sourcePath, targetPath, (err) => {
            if (err) {
              logError(`SFTP 上传失败: ${sourcePath} -> ${targetPath}, 错误: ${err.message}`)
              reject(err)
            } else {
              resolve()
            }
          })
        })
      }
    } finally {
      // SFTP session will be closed when the SSH client ends
    }
  } finally {
    client.end()
  }
}

// ==================== Helper Functions ====================

function normalizeRules(input: string | string[]): string[] {
  if (Array.isArray(input)) {
    return input.map((r) => r.trim()).filter((r) => r.length > 0)
  }
  return input
    .split('\n')
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
}

async function collectFiles(
  dir: string,
  depth: 'shallow' | 'deep',
  rules: string[],
  matchMode: 'all' | 'include' | 'exclude'
): Promise<string[]> {
  const files: string[] = []

  async function walk(currentDir: string): Promise<void> {
    const entries = await readdir(currentDir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name)
      const relativePath = relative(dir, fullPath)

      if (entry.isDirectory()) {
        if (depth === 'deep') {
          await walk(fullPath)
        }
      } else if (entry.isFile()) {
        if (matchesRules(relativePath, rules, matchMode)) {
          files.push(relativePath)
        }
      }
    }
  }

  await walk(dir)
  return files
}

function matchesRules(
  filePath: string,
  rules: string[],
  matchMode: 'all' | 'include' | 'exclude'
): boolean {
  if (matchMode === 'all' || rules.length === 0) return true

  const normalizedPath = filePath.split(sep).join('/')

  for (const rule of rules) {
    const matched = matchPattern(normalizedPath, rule)
    if (matchMode === 'include' && matched) return true
    if (matchMode === 'exclude' && matched) return false
  }

  return matchMode === 'exclude'
}

function matchPattern(filePath: string, pattern: string): boolean {
  // Simple glob pattern matching
  const regexPattern = pattern
    .replace(/\*\*/g, '§§')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/§§/g, '.*')
  const regex = new RegExp(`^${regexPattern}$`)
  return regex.test(filePath)
}

function connectSsh(host: HostCore): Promise<SftpClient> {
  return new Promise((resolve, reject) => {
    const client = new SftpClient()

    logDebug(`正在建立 SFTP 连接: ${host.host}:${host.port}`)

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
      logError(`SFTP 连接失败: ${host.host}:${host.port}, 错误: ${err.message}`)
      reject(err)
    })
    client.connect(config)
  })
}

function getSftp(client: SftpClient): Promise<SFTPWrapper> {
  return new Promise((resolve, reject) => {
    client.sftp((err, sftp) => {
      if (err) {
        logError(`获取 SFTP 会话失败: ${err.message}`)
        reject(err)
      } else {
        resolve(sftp)
      }
    })
  })
}

async function sftpMkdir(sftp: SFTPWrapper, dir: string): Promise<void> {
  // Check if directory exists
  try {
    await new Promise<void>((resolve, reject) => {
      sftp.stat(dir, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })
    return // Directory exists
  } catch {
    // Directory doesn't exist, create it
  }

  // Create directory recursively
  const parts = dir.split('/').filter((p) => p.length > 0)
  let currentPath = dir.startsWith('/') ? '/' : ''

  for (const part of parts) {
    currentPath = join(currentPath, part).split(sep).join('/')
    try {
      await new Promise<void>((resolve, reject) => {
        sftp.mkdir(currentPath, (err) => {
          if (err && err.message !== 'No such file') reject(err)
          else resolve()
        })
      })
    } catch {
      // Directory might already exist
    }
  }
}
