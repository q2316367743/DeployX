!macro customInstall
  ; 使用当前用户的 APPDATA 路径
  SetShellVarContext current

  ; 创建应用数据目录（位于 %APPDATA%/xyz.esion.deploy-x）
  ; 对应 src/main/global/Constant.ts 中的 APP_DATA_DIR / APP_DATA_DB_DIR / APP_DATA_ASSET_DIR
  ; CreateDirectory 是幂等的，目录已存在时会静默跳过
  CreateDirectory "$APPDATA\xyz.esion.deploy-x"
  CreateDirectory "$APPDATA\xyz.esion.deploy-x\db"
  CreateDirectory "$APPDATA\xyz.esion.deploy-x\asset"
!macroend
