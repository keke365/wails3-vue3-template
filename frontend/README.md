# TeleTool · Vben Admin + Naive UI

一个官方 Naive 应用同时服务 Wails 桌面和浏览器。包含模拟登录/注册、仪表盘、个人中心、提醒、完整 Vben 导航/外观偏好及平台设置。演示账号 `vben`、`admin`、`jack`，密码均为 `123456`。

应用源码在 `apps/web-naive/src/`；`packages/`、`internal/` 为固定提交的共享依赖。`bindings/` 自动生成，`dist/` 为 Go 嵌入产物。来源与许可证见 [Vben-UPSTREAM.md](Vben-UPSTREAM.md)。

在本目录执行 `corepack pnpm install --frozen-lockfile`、`corepack pnpm dev`、`corepack pnpm build`、`corepack pnpm type-check`、`corepack pnpm test:unit`。单独 dev 仍需要真实 Go 后端，优先从仓库根运行 `make dev` 或 `make dev-web`。工具链、别名、端口、测试和复制偏好说明见 [开发说明](../docs/development.md)。

页面与菜单仅包含仪表盘、个人中心、应用设置、提醒中心；桌面另外保留关于窗口。旧用户管理和原生演示页面已移除，Go 业务 API 保留。仪表盘和提醒数据接口分别位于 `api/dashboard.ts`、`api/notifications.ts`，本地实现位于 `mocks/`；页面刷新重新获取 DTO，提醒状态在当前账户运行周期内维护。

身份接口定义在 `api/identity.ts`，注入点在 `api/services.ts`。页面通过接口保存注册和个人资料；账户仅存在于本机或当前浏览器来源。它不构成后端真实授权。架构与替换方式见 [架构文档](../docs/architecture.md)。
