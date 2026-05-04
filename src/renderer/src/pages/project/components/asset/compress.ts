import type { ReleaseAssetListItem } from '@/pages/project/components/asset/types'

export async function compressList(filename: string, items: Array<ReleaseAssetListItem>) {
  if (!items || !items.length) {
    return Promise.reject(Error('附件列表为空'))
  }
  // 获取保存目录
  const path = await window.dialogAPI.save({
    title: '选择压缩包保存位置',
    defaultPath: `${filename}.zip`
  })
  if (!path) return Promise.reject(Error('取消保存位置选择'))
  await window.deployAPI.compressTo({
    path,
    mapper: items.map((item) => ({
      localPath: item.path,
      zipPath: '',
      zipName: item.filename
    }))
  })
  await window.shellAPI.showItemInFolder(path)
}

/**
 * 打包多版本
 */
export async function compressVersions(
  filename: string,
  versions: Array<{
    version: string
    items: Array<ReleaseAssetListItem>
  }>
) {
  const mapper = versions.flatMap((version) =>
    version.items.map((item) => ({
      localPath: item.path,
      zipPath: `/${version.version}`,
      zipName: item.filename
    }))
  )

  if (!mapper || !mapper.length) {
    return Promise.reject(Error('附件列表为空'))
  }
  // 获取保存目录
  const path = await window.dialogAPI.save({
    title: '选择压缩包保存位置',
    defaultPath: `${filename}.zip`
  })
  if (!path) return Promise.reject(Error('取消保存位置选择'))
  await window.deployAPI.compressTo({ path, mapper })
  await window.shellAPI.showItemInFolder(path)
}
