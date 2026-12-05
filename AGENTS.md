# TeleTool 开发约定

桌面与 Web 共用 Vben Admin + Naive UI 前端，后端为 Go / Wails。版本以 `go.mod`、`frontend/package.json`、`frontend/pnpm-lock.yaml` 为准。

<!-- CODEGRAPH_START -->
## CodeGraph

仓库存在可用 `.codegraph/` 索引时，理解或定位代码先使用 `codegraph_explore` MCP 或 `codegraph explore "问题或符号"`。没有可用索引时使用普通搜索；索引初始化由用户决定。
<!-- CODEGRAPH_END -->

## 修改入口

- 页面、路由、翻译：`frontend/apps/web-naive/src/`。新增业务 UI 使用 Naive UI 及应用 `adapter/`，布局与偏好复用 Vben。
- Vben 来源、共享包修改和分层：修改布局、存储或认证前阅读 [架构](docs/architecture.md)。固定来源见 `frontend/Vben-UPSTREAM.md`。
- 构建、绑定生成、依赖与检查：执行前阅读 [开发说明](docs/development.md)。根入口为 `make dev`、`make dev-web`、`make build`、`make run`、`make test`。
- 部署、反代、数据目录及真实授权边界：阅读 [部署说明](docs/deployment.md)。验证记录追加到 [验收记录](docs/deployment-acceptance.md)，保留历史时间背景。

## 数据与平台边界

- `#/*` 指向 Naive 应用源码；`@bindings/*` 指向 `frontend/bindings/`。绑定仅由 Wails 生成，禁止手工编辑。Go embed 入口仍为 `frontend/dist/`。
- `api/` 定义异步接口，`mocks/` 提供本地身份和展示实现。模拟注册/资料不调用 Go 业务用户 CRUD；真实 API 通过替换服务实现接入。
- 外观由 Vben preferences 驱动，项目默认值在应用 `preferences.ts`。设备缓存优先；外观不按账号区分。恢复默认只重置外观，退出只清会话与账户 UI。
- `persistence/` 封装设备存储：桌面专用 SQLite 设置键，Web 浏览器来源存储。保留旧设置键、已有业务表及宿主数据目录。
- 原生调用集中在 `platform/`，以后端 `/teletool/environment.js` 标识分支。Web 隐藏原生控制且保留后端原生接口隔离。
- 顶部应用全屏与标题栏原生最大化分别处理。关闭主窗口隐藏到托盘；退出登录与退出进程独立。
- 默认图标、头像和图表使用本地资源。修改菜单图标时同步本地图标集合，避免运行时访问 Iconify API。

## 验证

每次行为修改运行相关测试、`frontend` 根 `type-check`；跨构建/平台改动再运行 `make build` 和对应模式。涉及原生窗口行为需实际窗口验证；仅编译通过不能标记原生验收完成。保持用户未提交图标与文档修改。
