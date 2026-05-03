import { mkdir, rm, readFile, writeFile, copyFile, readdir, stat, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export interface DirEntry {
  name: string
  isDirectory: boolean
  isFile: boolean
  isSymlink: boolean
}

export default {
  readDir: async (path: string) => {
    const items = await readdir(path)
    const entries = new Array<DirEntry>()
    const res = await Promise.all(
      items.map(async (item) => {
        const stats = await stat(join(path, item))
        return { item, stats }
      })
    )

    for (const { item, stats } of res) {
      entries.push({
        name: item,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile(),
        isSymlink: stats.isSymbolicLink()
      })
    }
    return entries
  },
  mkdir: mkdir,
  remove: rm,
  exists: (path: string) => existsSync(path),
  copyFile: (src: string, dest: string) => copyFile(src, dest),
  rename: (src: string, dest: string) => rename(src, dest),
  readTextFile: (path: string) => {
    return readFile(path, 'utf-8')
  },
  writeFile: (path: string, content: Uint8Array) => writeFile(path, content),
  writeTextFile: (path: string, content: string) => writeFile(path, content, 'utf-8')
}
