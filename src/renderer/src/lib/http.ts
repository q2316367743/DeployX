import { type AxiosRequestConfig } from 'axios'

export type Method =
  | 'get'
  | 'GET'
  | 'delete'
  | 'DELETE'
  | 'head'
  | 'HEAD'
  | 'options'
  | 'OPTIONS'
  | 'post'
  | 'POST'
  | 'put'
  | 'PUT'
  | 'patch'
  | 'PATCH'
  | 'purge'
  | 'PURGE'
  | 'link'
  | 'LINK'
  | 'unlink'
  | 'UNLINK'

export const instance = window.axios

export interface RequestConfig extends AxiosRequestConfig {
  webview?: boolean
}

export function requestAction<T = Record<string, any>>(config: RequestConfig) {
  return instance.request<T>(config)
}

export function getAction<T = Record<string, any>>(
  url: string,
  params?: Record<string, any>,
  config?: RequestConfig
) {
  return instance.get<T>(url, {
    ...config,
    params
  })
}

export function postAction<T = Record<string, any>>(
  url: string,
  data?: Record<string, any>,
  config?: RequestConfig
) {
  return instance.post<T>(url, data, config)
}

export async function getTextAction(url: string, config?: RequestConfig): Promise<string> {
  const { data } = await instance.get<string>(url, {
    ...config,
    responseType: 'text'
  })
  return data
}
