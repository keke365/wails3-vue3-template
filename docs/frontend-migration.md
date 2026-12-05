# Vben Naive 迁移基线与验收清单

本次基线：`vbenjs/vue-vben-admin` 提交 `1b46346fd1fad2aeabae9d379341471821eb753f`。保留 MIT 许可证于 `frontend/Vben-LICENSE`。`apps/web-naive` 与 30 个共享工作区包组成单应用闭包；其他 UI 应用、playground、上游文档站和 backend-mock 未引入。版本来自提交中的 catalog 与本仓库锁文件；应用和根 package 的版本号不视为统一上游发布号。

## 保留边界

- Go `UserBinding`、`SettingBinding`、`SystemBinding`、`NotificationBinding`、屏幕与导出能力继续保留。Go 用户表是业务 CRUD，不是模拟登录账号表。
- `internal/storage/paths.go`：桌面默认系统配置目录下 `MyApp2`，Web 为 `MyApp2-server`，Web 可通过 `TELETOOL_DATA_DIR` 指定。数据文件为 `data/app_data.db`，另有 `config.yaml`、`files/` 和 `logs/`。
- 旧设置键 `theme`、`language`、`isSidebarCollapsed`、`zoom` 保留。新版在专用 `teletool-…-v1` 命名空间保存；迁移不删除旧键、业务表或数据目录。
- `frontend/bindings/` 由 Wails 生成。迁移仅调整导入别名，不手写生成文件。
- 开始实施时，`README copy.md`、`build/darwin/icons.icns`、`build/windows/icon.ico` 已有用户修改；保留其内容，不用上游素材覆盖。

## 功能保留清单

- 导航：侧栏、顶部、混合、侧栏混合、顶部混合、顶部侧栏、全内容七种布局；分割菜单、手风琴、菜单样式与对齐。
- 外观：明暗/跟随系统、预置配色、自定义颜色、圆角、字体、半深色顶栏/侧栏、灰色/色弱模式、紧凑内容、内边距、背景水印。
- 布局：Logo、顶栏显示/定位、侧栏宽度/折叠/悬停、面包屑、标签页样式/持久化/拖动/缓存、页脚和版权选项。
- 工具：菜单搜索、偏好、主题、语言、时区、全屏、刷新、提醒、锁屏、退出。保留上游工具排序和放置位置、快捷键选项。
- TeleTool 扩展：50–200% 缩放；桌面真实 OS 开机自启、原生拖动/最小化/最大化/还原/托盘隐藏/恢复/退出、独立关于窗口。
- 账户：演示账号、本地注册、登录、个人中心编辑、刷新/重开恢复、独立密码锁屏、明确退出；桌面与浏览器设备存储隔离。
- 展示：模拟仪表盘卡片、趋势图和动态列表；提醒单条/全部已读、移除、清空、完整列表。

执行结果见 [部署验收](deployment-acceptance.md)。清单代表迁移要求，不能代替实际平台验收结果。
