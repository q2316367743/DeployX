import type { DeployScriptList, ReleaseDeploy, ReleaseVersion } from '@common/entity'
import { formatDatetime, MessageUtil } from '@/util'
import {
  last2VersionByDeploy,
  listDeployScript,
  listReleaseVersionBetween,
  type ReleaseInstanceVersion
} from '@/service'
import { CalendarIcon, UserIcon } from 'tdesign-icons-vue-next'
import { Button, Card, DrawerPlugin, Tag } from 'tdesign-vue-next'
import VersionLogInfo from '@/pages/project/components/VersionLogInfo.vue'
import ReleaseAssetList from '@/pages/project/components/asset/list/ReleaseAssetList.vue'
import CredentialList from '@/pages/project/components/credential/list/CredentialList.vue'
import ReleaseAssetMultiVersion from '@/pages/project/components/asset/milti-version/ReleaseAssetMultiVersion.vue'
import DeployScriptItem from '@/pages/project/components/deploy/DeployScriptItem.vue'

interface ReleaseDeployInfoProp {
  deploy: ReleaseDeploy
  instance: ReleaseInstanceVersion
  version: ReleaseVersion
}

export async function openReleaseDeployInfo(prop: ReleaseDeployInfoProp) {
  const { deploy, instance, version } = prop

  // 1. 寻找这个实例的在${props.versionId}最后部署的两个版本
  const [maxVersion, minVersion] = await last2VersionByDeploy(
    instance.instance_id,
    version.publish_time
  )
  if (!maxVersion) return MessageUtil.error('系统异常，未找到对应版本')
  // 2. 查询全部的版本
  const versions = await listReleaseVersionBetween(
    deploy.project_id,
    maxVersion.publish_time,
    minVersion?.publish_time
  )
  //
  const versionIds = versions.map((v) => v.id)
  const logRef = ref()

  const scripts = ref(new Array<DeployScriptList>())

  const loadScript = () =>
    listDeployScript(deploy.project_id, deploy.instance_id).then((res) => {
      scripts.value = res
    })

  loadScript()

  const copyAllLog = () => {
    logRef.value?.copyAll()
  }
  DrawerPlugin({
    header: false,
    footer: false,
    size: '680px',
    drawerClassName: 'release-deploy-info',
    default: () => (
      <div class={'deploy-info'}>
        <div class="deploy-header">
          <div class="header-main">
            <div class="deploy-title">
              <span class="title-icon">🚀</span>
              <span class="title-text">{instance.instance_name}</span>
            </div>
            <div class="deploy-path">
              <Tag variant="light" theme="warning">
                {minVersion?.version || '初始'}
              </Tag>
              <span class="path-arrow">→</span>
              <Tag variant="light" theme="success">
                {maxVersion.version}
              </Tag>
            </div>
          </div>
          {deploy.deploy_user && (
            <Tag variant="light-outline" theme="success">
              {{
                icon: () => <UserIcon />,
                default: () => <span>{deploy.deploy_user}</span>
              }}
            </Tag>
          )}
          <Tag variant="outline" theme="primary">
            {{
              icon: () => <CalendarIcon />,
              default: () => <span>{formatDatetime(deploy.deploy_time)}</span>
            }}
          </Tag>
        </div>

        <div class="deploy-body">
          {scripts.value.length > 0 && (
            <Card title="部署列表" bordered shadow>
              <DeployScriptItem
                scripts={scripts.value}
                deployId={deploy.id}
                onReload={() => loadScript()}
              />
            </Card>
          )}
          <Card title="📝 更新日志" bordered shadow>
            {{
              actions: () => (
                <Button variant={'outline'} theme={'primary'} size={'small'} onClick={copyAllLog}>
                  📋 复制全部日志
                </Button>
              ),
              default: () => <VersionLogInfo versionIds={versionIds} ref={logRef} />
            }}
          </Card>

          <ReleaseAssetMultiVersion
            versions={versions}
            title={'📦 更新物料'}
            filename={`版本${minVersion?.version || '初始'}到${maxVersion?.version}更新物料`}
          />

          <ReleaseAssetList
            scope="instance"
            title={'🖥️ 实例物料'}
            scopeId={instance.instance_id}
            projectId={deploy.project_id}
            filename={instance.instance_name}
          />

          <Card title="🔑 实例凭证" bordered shadow>
            <CredentialList instanceId={instance.instance_id} projectId={deploy.project_id} />
          </Card>
        </div>
      </div>
    )
  })
}
