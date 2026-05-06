import { useColorMode } from '@/hooks/ColorMode'
import { useBoolState } from '@/hooks'
import { LocalName } from '@/global/LocalName'
import s0000 from '@/assets/migrate/0000_main.sql?url&no-inline'
import s0001 from '@/assets/migrate/0001_deploy.sql?url&no-inline'
import s0002 from '@/assets/migrate/0002.sql?url&no-inline'
import s1000 from '@/assets/migrate/1000.sql?url&no-inline'

let appData = ''

export const APP_DATA_ASSET_DIR = () => window.pathAPI.join(appData, 'asset')

export const initPath = async () => {
  appData = await window.pathAPI.appDataDir()
}

// 主要
export const MAIN_MIGRATE_FILES = [
  {
    file: s0000,
    version: 0
  },
  {
    file: s0001,
    version: 1
  },
  {
    file: s0002,
    version: 2
  }
]
export const LOG_MIGRATE_FILES = [
  {
    file: s1000,
    version: 0
  }
]

export const { colorMode, isDark } = useColorMode()

export const [collapsed, toggleCollapsed] = useBoolState(false, LocalName.KEY_COLLAPSED)
