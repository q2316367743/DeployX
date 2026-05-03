import { MessageUtil, MessageBoxUtil } from '@/util'
import { APP_DATA_ASSET_DIR } from '@/global/Constants'
import {
  type ReleaseAssetListItem,
  type ReleaseAssetListItemType,
  ReleaseAssetListItemTypeLabel,
  type ReleaseAssetScope
} from '@/pages/project/components/asset/types'

interface ParseAssetFilenameResult {
  name: string
  type: ReleaseAssetListItemType
}

function parseAssetFilename(filename: string): ParseAssetFilenameResult {
  const typeIndex = filename.indexOf('|')
  const typeStr = filename.substring(0, typeIndex)
  const name = filename.substring(typeIndex + 1)
  const type = typeStr === '1' ? 1 : typeStr === '2' ? 2 : 3
  console.log(filename, name, type)
  return { name: name, type: type }
}

// 加载附件列表
export const loadAssetList = async (
  projectId: string,
  scope: ReleaseAssetScope,
  scopeId: string
) => {
  const items = new Array<ReleaseAssetListItem>()
  // 获取路径
  const folder = window.pathAPI.join(APP_DATA_ASSET_DIR(), projectId, scope, scopeId)
  const list = await window.fsAPI.readDir(folder)
  for (const item of list) {
    if (!item.isFile) continue
    const path = window.pathAPI.join(folder, item.name)

    const { name, type } = parseAssetFilename(item.name)

    items.push({
      filename: name,
      path: path,
      folder: folder,
      file_type: type
    })
  }
  return items
}

// 创建附件
export const createAssetItem = async (
  projectId: string,
  scope: ReleaseAssetScope,
  scopeId: string,
  type: ReleaseAssetListItemType,
  onUpdate: () => void
) => {
  MessageBoxUtil.prompt('请输入文件名', `新增${ReleaseAssetListItemTypeLabel[type]}文件`).then(
    (name) => {
      const path = window.pathAPI.join(
        APP_DATA_ASSET_DIR(),
        projectId,
        scope,
        scopeId,
        `${type}|${name}`
      )
      window.fsAPI
        .writeTextFile(path, '')
        .then(() => {
          onUpdate()
          MessageUtil.success('新增文件成功')
        })
        .catch((e) => {
          MessageUtil.error('新增文件失败', e)
        })
    }
  )
}

// 上传附件项
export const uploadAssetItem = async (
  projectId: string,
  scope: ReleaseAssetScope,
  scopeId: string
) => {
  // 选择文件
  const source = await window.dialogAPI.open({
    title: '请选择要上传的附件',
    properties: ['createDirectory', 'openFile']
  })
  if (!source || !source[0]) return Promise.reject()
  // 获取文件名
  const sourceBasename = window.pathAPI.basename(source[0])
  // 构建目标文件路径
  const target = window.pathAPI.join(
    APP_DATA_ASSET_DIR(),
    projectId,
    scope,
    scopeId,
    `3|${sourceBasename}`
  )
  // 复制文件
  await window.fsAPI.copyFile(source[0], target)
}

// 删除文件
export const deleteAssetItem = (asset: ReleaseAssetListItem, onUpdate: () => void) => {
  MessageBoxUtil.confirm(`是否删除文件 ${asset.filename}`, '删除文件').then(() => {
    window.fsAPI
      .remove(asset.path)
      .then(() => {
        onUpdate()
        MessageUtil.success('删除文件成功')
      })
      .catch((e) => {
        MessageUtil.error('删除文件失败', e)
      })
  })
}

export const readAssetContent = async (asset: ReleaseAssetListItem) => {
  return window.fsAPI.readTextFile(asset.path)
}

export const saveAssetContent = async (asset: ReleaseAssetListItem, content: string) => {
  await window.fsAPI.writeTextFile(asset.path, content)
}

export const renameAsset = async (asset: ReleaseAssetListItem) => {
  await window.fsAPI.rename(
    asset.path,
    window.pathAPI.join(asset.folder, `${asset.file_type}|${asset.filename}`)
  )
}
