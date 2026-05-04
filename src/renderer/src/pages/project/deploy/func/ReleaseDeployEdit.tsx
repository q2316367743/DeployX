import {
  ReleaseDeploy,
  ReleaseDeployBase,
  ReleaseDeployCore,
  ReleaseDeployUpdate
} from '@common/entity'
import { DatePicker, DialogPlugin, Form, FormItem, Input, Link } from 'tdesign-vue-next'
import { addReleaseDeployService, updateReleaseDeployService } from '@/service'
import { MessageUtil } from '@/util'
import Cxt from '@imengyu/vue3-context-menu'
import { DeleteIcon, EditIcon } from 'tdesign-icons-vue-next'
import { isDark } from '@/global/Constants'

interface ReleaseDeployAddProp extends ReleaseDeployBase {
  instanceName: string
  versionName: string
  onUpdate: () => void
}

export function openReleaseDeployAdd(prop: ReleaseDeployAddProp) {
  const data = ref<ReleaseDeployCore>({
    project_id: prop.project_id,
    version_id: prop.version_id,
    instance_id: prop.instance_id,
    deploy_time: Date.now(),
    deploy_user: ''
  })
  // `在 ${prop.instanceName} 上部署 ${prop.versionName}`
  const dp = DialogPlugin({
    header: () => (
      <div>
        <span>在「</span>
        <Link theme={'primary'}>{prop.instanceName}</Link>
        <span>」上部署「</span>
        <Link theme={'primary'}>{prop.versionName}</Link>
        <span>」</span>
      </div>
    ),
    confirmBtn: '部署',
    closeOnEscKeydown: false,
    closeOnOverlayClick: false,
    default: () => (
      <Form data={data.value}>
        <FormItem label={'部署用户'} labelAlign={'top'}>
          <Input v-model={data.value.deploy_user} clearable placeholder="请输入部署用户" />
        </FormItem>
        <FormItem label={'部署时间'} labelAlign={'top'}>
          <DatePicker
            v-model={data.value.deploy_time}
            placeholder="请输入部署时间"
            enableTimePicker={true}
            format={'YYYY-MM-DD HH:mm'}
          />
        </FormItem>
      </Form>
    ),
    onConfirm() {
      addReleaseDeployService(data.value)
        .then(() => {
          MessageUtil.success('发布成功')
          dp.destroy()
          prop.onUpdate()
        })
        .catch((e) => {
          MessageUtil.error('发布失败', e)
        })
    }
  })
}

export function openReleaseDeployEdit(prop: ReleaseDeploy) {
  const data = ref<ReleaseDeployUpdate>({
    deploy_time: prop.deploy_time,
    deploy_user: prop.deploy_user
  })
  // `在 ${prop.instanceName} 上部署 ${prop.versionName}`
  const dp = DialogPlugin({
    header: '修改部署信息',
    confirmBtn: '部署',
    closeOnEscKeydown: false,
    closeOnOverlayClick: false,
    default: () => (
      <Form data={data.value}>
        <FormItem label={'部署用户'} labelAlign={'top'}>
          <Input v-model={data.value.deploy_user} clearable placeholder="请输入部署用户" />
        </FormItem>
        <FormItem label={'部署时间'} labelAlign={'top'}>
          <DatePicker
            v-model={data.value.deploy_time}
            placeholder="请输入部署时间"
            enableTimePicker={true}
            format={'YYYY-MM-DD HH:mm'}
          />
        </FormItem>
      </Form>
    ),
    onConfirm() {
      updateReleaseDeployService(prop.id, data.value)
        .then(() => {
          MessageUtil.success('修改成功')
          dp.destroy()
        })
        .catch((e) => {
          MessageUtil.error('修改 失败', e)
        })
    }
  })
}

export function openReleaseDeployCxt(e: MouseEvent, prop: ReleaseDeploy) {
  e.preventDefault()
  e.stopPropagation()
  Cxt.showContextMenu({
    x: e.x,
    y: e.y,
    theme: isDark.value ? 'mac dark' : 'mac',
    items: [
      {
        label: '编辑',
        icon: () => <EditIcon />,
        onClick: () => {
          openReleaseDeployEdit(prop)
        }
      },
      {
        label: <span class={'color-red label'}>删除</span>,
        icon: () => <DeleteIcon class={'color-red'} />,
        onClick: () => {
          MessageUtil.info('功能待开发')
        }
      }
    ]
  })
}
