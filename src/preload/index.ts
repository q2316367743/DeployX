import { contextBridge } from 'electron'
import axios from 'axios'
import dialogAPI from './api/dialog'
import pathAPI from './api/path'
import osAPI from './api/os'
import fsAPI from './api/fs'
import clipboardAPI from './api/clipboard'
import shellAPI from './api/shell'
import { logAPI } from './api/log'
import { sqlAPI } from './api/sql'
import { deployAPI } from './api/deploy'
import { appAPI } from '~/api/app'

const instance = axios.create({
  adapter: 'http'
})

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('axios', instance)
    contextBridge.exposeInMainWorld('dialogAPI', dialogAPI)
    contextBridge.exposeInMainWorld('pathAPI', pathAPI)
    contextBridge.exposeInMainWorld('osAPI', osAPI)
    contextBridge.exposeInMainWorld('fsAPI', fsAPI)
    contextBridge.exposeInMainWorld('clipboardAPI', clipboardAPI)
    contextBridge.exposeInMainWorld('shellAPI', shellAPI)
    contextBridge.exposeInMainWorld('logAPI', logAPI)
    contextBridge.exposeInMainWorld('sqlAPI', sqlAPI)
    contextBridge.exposeInMainWorld('deployAPI', deployAPI)
    contextBridge.exposeInMainWorld('appAPI', appAPI)
  } catch (error) {
    console.error(error)
  }
} else {
  window.axios = instance
  window.dialogAPI = dialogAPI
  window.pathAPI = pathAPI
  window.fsAPI = fsAPI
  window.osAPI = osAPI
  window.clipboardAPI = clipboardAPI
  window.shellAPI = shellAPI
  window.logAPI = logAPI
  window.sqlAPI = sqlAPI
  window.deployAPI = deployAPI
  window.appAPI = appAPI
}
