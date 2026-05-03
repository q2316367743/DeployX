export function logDebug(message: string, ...args: any[]) {
  window.logAPI.debug(message, ...args);
}

export function logInfo(message: string, ...args: any[]) {
  window.logAPI.info(message, ...args)
}

export function logError(message: string, ...args: any[]) {
  window.logAPI.error(message, ...args)
}

export function logWarning(message: string, ...args: any[]) {
  window.logAPI.warn(message, ...args)
}
