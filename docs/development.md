# 开发说明

## 工具链与安装

前端采用 Vben Admin 官方 Naive 应用固定提交，见 [迁移基线](frontend-migration.md)。已采用 Node **24.12.0**、pnpm **11.22.0**；Node engines 为 `^22.18.0 || ^24.12.0`，旧的 24.11.1 不满足基线。Vue 使用上游 catalog 中稳定的 `3.5.41`，不再覆盖为 beta；精确依赖以锁文件为准。Go/Wails 维持既有版本（`go.mod` 与 Makefile），不随 UI 迁移升级。

```sh
# 使用你的 Node 版本管理器安装 frontend/.node-version 指定版本，例如 fnm：
fnm install 24.12.0
fnm use 24.12.0
npm install --global corepack
corepack enable
cd frontend
corepack pnpm install --frozen-lockfile
```

确认 `node --version` 和 `corepack pnpm --version`，也检查 `pnpm --version`，因为工作区子脚本会调用 pnpm。若环境中另有旧 pnpm 或使用不受支持的 SOCKS 代理，修正当前终端 PATH/HTTP 代理配置后再安装；不要通过关闭锁文件校验绕过版本问题。

## 开发与构建

```sh
make dev                       # 桌面与 Vite 热更新
make dev-web                   # Web Go 后端与 Vite
make dev-web WAILS_VITE_PORT=9246
make build                     # bin/myapp2 与 bin/myapp2-server（Windows 带 .exe）
make run                       # 桌面正式产物
make run MODE=web              # 独立 Web 正式产物
make test                      # Go 回归、前端类型与单元测试
```

`WAILS_SERVER_HOST` / `WAILS_SERVER_PORT` 控制真实后端，默认 `127.0.0.1:8080`。Vite 默认 9245，可经 `WAILS_VITE_PORT` 或前端 `--port` 参数调整。开发代理保留 `/wails`（含 WebSocket）、`/api` 和 `/teletool` 路径，不重写路径。`/teletool/environment.js` 在应用加载前提供环境标识。无需 Vben backend-mock 或额外身份服务。`frontend/scripts/run-host.mjs` 等待 Vite 就绪后启动宿主，避免冷启动超出 Wails 默认的 5 秒探测窗口。

在 `frontend/` 执行 `corepack pnpm dev`、`build`、`build:dev`、`type-check`、`test:unit` 均指向单一 Naive 应用。`vitest.config.ts` 发现应用的 `*.test.ts`。核心测试覆盖独立账户、资料与会话生命周期、锁屏、损坏状态、浏览器隔离、旧偏好迁移和模拟 DTO 行为。

绑定生成：根目录执行 `env -u GOROOT GOTOOLCHAIN=go1.27.4 go run github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0 generate bindings --ts -clean=true`（Windows 用对应终端设置环境）。共享前端需要完整桌面绑定集合；不要用 server tag 缩减。应用 `#/*` 指向 `apps/web-naive/src/*`，`@bindings/*` 指向 `frontend/bindings/*`。生成文件只读。应用 Vite 输出到根 `frontend/dist/`，供 Go embed 使用。

## 偏好默认与复制

在 `apps/web-naive/src/preferences.ts` 修改 `overridesPreferences`；完整导航、布局和配色仍可由用户自由调整。生效顺序：**有效设备缓存 > 项目默认 > Vben 默认**。普通发布不更换存储 schema，不按账号创建外观缓存。

偏好面板的复制按钮导出静态外观差量。把 JSON 合并到 `defineOverridesPreferences({...})` 后构建发布，才会改变新设备默认值；已有设备仍使用自己的有效缓存，需要在偏好面板恢复默认才采用新默认。扩展缩放位于导出 `custom.zoom`，将其对应到 `preferencesExtension.fields` 的默认值。剪贴板失败会显示可选文本。复制不包含账号、凭据、会话、设备路径或 OS 自启状态。

桌面 schema 首次启动读取旧 `theme`、`language`、`isSidebarCollapsed`、`zoom`，仅迁移可识别值；保留旧键。Web 不读取服务器共享外观设置。恢复默认不清账号、资料、登录、自启或真实业务记录。

## 窗口与页面调试

原生能力只在 `src/platform/` 调用，环境由 Go 明确声明。标题栏的拖动区与按钮区分开；标题栏最大化与工具栏全屏独立。测试桌面时使用隔离的系统配置目录（Linux 可设置 `XDG_CONFIG_HOME`），从托盘打开关于窗口检查主题、语言及锁屏同步。退出全屏、最小化恢复和托盘需在真实窗口环境验证。

新页面在 `router/routes/modules/teletool.ts` 注册，搜索直接使用可访问菜单及翻译标题。页面内容用 Naive UI 与现有 form adapter，复用 Vben Layout、Page、图表适配。中英文应用消息位于 `locales/langs/`。加入新的 Iconify 名称时更新 `platform/icons.ts` 本地集合；默认资源不依赖 CDN。
