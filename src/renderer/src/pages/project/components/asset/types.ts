export type ReleaseAssetListItemType =
  // markdown
  | 1
  // code
  | 2
  // attachment
  | 3

export const ReleaseAssetListItemTypeLabel: Record<ReleaseAssetListItemType, string> = {
  1: '文档',
  2: '代码文件',
  3: '附件'
}

export type ReleaseAssetScope = 'version' | 'instance'

export interface ReleaseAssetListItem {
  // 文件名
  filename: string
  // 路径
  path: string
  // 文件夹
  folder: string

  file_type: ReleaseAssetListItemType
}
