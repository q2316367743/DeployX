import type { DeployScriptView, HostCore } from '@common/entity'

export interface DeployInvokeOptions extends Record<string, unknown> {
  // 执行的脚本
  script: DeployScriptView
  // 主机信息，只有脚本是远程脚本才有效
  host: HostCore
  // 此时的版本 ID
  version_id: string
}
