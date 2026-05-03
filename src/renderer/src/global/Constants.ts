import {useColorMode} from "@/hooks/ColorMode";
import {useBoolState} from "@/hooks";
import {logDebug} from "@/lib/log";
import {LocalName} from "@/global/LocalName";
import s0000 from '@/assets/migrate/0000_main.sql?url&no-inline';
import s0001 from '@/assets/migrate/0001_deploy.sql?url&no-inline';
import s1000 from '@/assets/migrate/1000.sql?url&no-inline';

let appData = '';

export const APP_DATA_DIR = () => appData;
export const APP_DATA_ASSET_DIR = () => window.pathAPI.join(APP_DATA_DIR(), "asset");
export const APP_DATA_DB_DIR = () => window.pathAPI.join(APP_DATA_DIR(), "db");
export const APP_DATA_STORE_DIR = () => window.pathAPI.join(APP_DATA_DIR(), "store");


export const APP_DATA_DB_PATH = (fileName: string) => window.pathAPI.join(APP_DATA_DB_DIR(), `${fileName}.sqlite`);
export const APP_DATA_STORE_PATH = (storeName: string) => window.pathAPI.join(APP_DATA_STORE_DIR(), `${storeName}.json`);

export const initPath = async () => {
  // 获取应用数据目录
  appData = await window.pathAPI.appDataDir();
  const items = [
    APP_DATA_ASSET_DIR(),
    APP_DATA_DB_DIR(),
    APP_DATA_STORE_DIR(),
  ]
  for (const dir of items) {
    logDebug("初始化目录：" + dir);
    if (!window.fsAPI.exists(dir)) {
      await window.fsAPI.mkdir(dir, {
        recursive: true
      })
    }
  }

};

// 主要
export const MAIN_MIGRATE_FILES = [{
  file: s0000,
  version: 0
}, {
  file: s0001,
  version: 1
}];
export const LOG_MIGRATE_FILES = [{
  file: s1000,
  version: 0
}];

export const {colorMode, isDark} = useColorMode();

export const [collapsed, toggleCollapsed] = useBoolState(false, LocalName.KEY_COLLAPSED);
