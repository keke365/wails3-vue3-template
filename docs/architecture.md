# TeleTool 架构

## 运行与分层

Go / Wails 提供桌面或独立 HTTP 宿主，嵌入同一 `frontend/dist/`。前端为 Vben Admin + Naive UI 的单应用工作区，来源见 [基线](frontend-migration.md)。页面采用 hash 路由；无有效模拟会话先登录，旧用户管理和桌面演示地址进入统一无效路由处理。

`apps/web-naive/src/main.ts` 依次初始化运行环境、设备存储、偏好，再由 `bootstrap.ts` 初始化语言、Pinia、身份服务及会话，最后安装路由并挂载。`app.vue` 统一提供 Naive 主题、语言、缩放和全局锁屏。仪表盘、资料、设置与提醒复用 Vben 主布局。

- `api/` 定义身份、仪表盘与提醒异步契约；`mocks/` 是正式产物也可运行的本地实现。
- `persistence/device.ts` 定义设备 KV；桌面通过 SettingBinding 使用本机 SQLite，Web 使用浏览器 localStorage。
- `persistence/preferences.ts` 连接 Vben 状态与存储，按字段持久化、迁移与同步。
- `platform/` 处理后端环境标识、窗口、全屏、原生语言、自启和本地图标。
- `packages/` 和 `internal/` 保留实际依赖的上游包；应用定制留在应用层。

## 三类数据

真实业务用户仍由 Go service/repository/SQLite 管理，后端 CRUD、导出及数据目录隔离不变。移除 UI 示例不移除这些能力。

设备偏好命名空间为 `teletool-{desktop|web}-{dev|prod}-v1`，键前缀 `appearance:`。账号共用同一设备外观。`appearance:preferences:<字段路径>` 和 `appearance:preferences-custom:zoom` 分别存储 Vben 外观及缩放；无账户 ID 或每次发布版本。有效缓存优先于项目默认，新增字段使用默认。`appearance:migrated` 标识旧桌面设置已处理，旧键继续保留。

模拟身份使用 `identity:account:*`、`identity:profile:*`、`identity:credential:*` 和 `identity:session`。账号映射、资料、带盐 PBKDF2-SHA256 校验值与会话分离。纯 JS 哈希支持内网 HTTP；不把明文密码放入资料、日志或偏好导出。这里仅是本地模拟流程，不提供服务端认证或权限隔离。

注册持久保存，演示账号缺失时才播种。刷新和重开恢复有效会话；失效账户引用或损坏会话退回登录。锁屏使用独立密码，在全局根组件阻止所有页面内容，刷新和独立窗口继续锁定。退出先清持久会话，再清账户页面缓存与路由状态；保留注册账户、资料和外观。

## 跨窗口与平台

桌面 `teletool:device-change` 事件包含键、值、origin 和 updateId；接收方仅合并更新，不再次广播。偏好以字段键保存，避免两窗口的整份旧快照相互覆盖。语言另外通知原生服务与托盘。Web 不向服务器设置接口写外观或模拟身份。

开机自启直接查询和更新 OS，失败时显示最后确认的实际状态，不在外观复制/重置范围。标题栏调用原生最小化、最大化/还原与隐藏；工具栏全屏通过注入适配使用桌面全屏或浏览器 Fullscreen API，监听退出与窗口变化。主窗口隐藏后托盘可恢复，退出登录不退出进程。

浏览器仍受 `internal/webapp/http.go` 的原生操作拒绝约束。模拟登录只控制前端，不能当成真实 Go 接口授权。Web 导出交给访问端浏览器，不操作服务器桌面。

## 替换真实 API

以 `api/services.ts` 为身份注入点，实现 `IdentityApi` 的注册、登录、恢复、资料、保存、锁屏、解锁和退出。替换本地实现时同时在服务器补充真实认证与授权；保留页面契约并决定真实会话迁移策略，不把本地演示凭据传作服务端安全证明。

Dashboard 的 `load()` 返回统计、趋势和动态 DTO；Notification 提供 list/read/remove/clear。当前固定模拟数据可复现，页面有加载、空和失败状态。图表使用 Vben ECharts 适配监听主题和容器尺寸，页面更新翻译与主色。提醒为界面模拟，未连接 OS 推送；查看全部进入有效列表页。

## 与上游的有限适配

偏好包增加可选 storage（getItem/setItem/removeItem）入口，默认仍用上游 StorageManager。锁屏 store 增加异步凭据适配，并由本地身份 API 负责持久状态；不使用上游明文锁密码缓存。全屏控件接受注入的平台操作；偏好导出过滤运行时字段、支持手动复制，重置只影响外观。应用 Naive provider 与离散弹层以同一 `isDark` / locale 驱动。

默认图标、Logo、头像均随包提供；关闭更新检查、统计脚本、PWA 与演示远端 API。保留 Vben 自身基础 UI，不把所有基础组件重写为 Naive。
