import { ipcRenderer } from 'electron'

export default {
  showItemInFolder: (path: string): Promise<void> => {
    return ipcRenderer.invoke(`/api/shell/showItemInFolder`, path);
  }
}
