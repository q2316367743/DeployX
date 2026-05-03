import { compressTo } from '@/lib/invoke'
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
  await compressTo(
    path,
    items.map((item) => ({
      source: item.path,
      target: '/' + item.filename
    }))
  )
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
  const list = versions.flatMap((version) =>
    version.items.map((item) => ({
      source: item.path,
      target: `/${version.version}/${item.filename}`
    }))
  )

  if (!list || !list.length) {
    return Promise.reject(Error('附件列表为空'))
  }
  // 获取保存目录
  const path = await window.dialogAPI.save({
    title: '选择压缩包保存位置',
    defaultPath: `${filename}.zip`
  })
  if (!path) return Promise.reject(Error('取消保存位置选择'))
  await compressTo(path, list)
  await window.shellAPI.showItemInFolder(path)
}
