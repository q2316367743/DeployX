import { openDeployStepListDrawer } from '@/pages/project/components/deploy/DeployStepListDrawer'
import { getDeployScript, getHost, getHostCredential } from '@/service'
import { buildHostCore } from '@common/entity'
import { DeployInvokeOptions } from '@common/params'

export async function deployInvoke(scriptId: string, deployId?: string) {
  const script = await getDeployScript(scriptId)
  if (!script) {
    return Promise.reject('无法找到部署脚本')
  }
  let host = buildHostCore()

  if (script.script_type === 'remote') {
    const res = await getHost(script.target_host_id)
    if (!res) {
      return Promise.reject('远程部署脚本无法找到远程服务器')
    }
    host = res
    if (host.auth_type === 'credential') {
      const hc = await getHostCredential(host.credential_id)
      if (!hc) {
        return Promise.reject('远程服务器凭证未找到')
      }
      host.auth_type = hc.type
      host.auth_user = hc.username
      host.auth_password = hc.password
      host.auth_secret = hc.secret
    }
  }

  const options: DeployInvokeOptions = {
    script,
    host,
    deploy_id: deployId || ''
  }

  const recordId = await window.deployAPI.deploy(options)
  // 打开步骤对话框
  openDeployStepListDrawer(recordId)
}

export async function deployRecordStop(recordId: string): Promise<void> {
  return window.deployAPI.stop(recordId)
}
