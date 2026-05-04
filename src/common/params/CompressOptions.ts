export interface CompressMapper {
  localPath: string
  zipPath?: string
  zipName?: string
  comment?: string
}

export interface CompressOptions {
  path: string
  mapper: Array<CompressMapper>
}
