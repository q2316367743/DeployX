import { platform } from 'node:os'

const isWindows = platform() === 'win32'

export default {
  platform: platform,
  isWindows: isWindows
}
