# TeleTool

桌面与 Web 共享 **Vben Admin + Naive UI** 界面，前端 Vue 3 + TypeScript，后端 Go / Wails。保留完整导航布局、偏好、简体中文/英文、明暗/跟随系统、搜索、刷新、全屏、提醒与锁屏。

首页为带卡片、趋势图和动态的模拟仪表盘；登录、注册和个人中心使用可持久保存的本地模拟数据。演示账号 `vben`、`admin`、`jack`，密码均为 `123456`。注册后可登录，资料可编辑；刷新与重开恢复会话，退出保留账号和外观。模拟登录尚不提供真实后端授权。

开发者配置默认外观，用户仍可自由切换导航和配色。桌面外观及模拟账号存在本机数据目录，Web 存在访问端浏览器来源；账号之间共用设备外观，不自动跨设备同步。

```sh
make dev                 # 桌面开发
make dev-web             # Web 开发
make build               # 两个独立正式产物
make run                 # 桌面
make run MODE=web         # Web 服务
make test                # Go / 前端检查
```

先按 [开发说明](docs/development.md) 安装 Node 24.12.0、pnpm 11.22.0 及 Go/Wails 平台依赖。新前端位于 `frontend/apps/web-naive`，共享包位于 `frontend/packages` 和 `frontend/internal`，`frontend/dist` 嵌入二进制。桌面保留原生标题栏、托盘、独立关于窗口和开机自启。旧业务/桌面演示页面已退场，原 Go CRUD、数据持久化、导出和 Web 原生操作隔离继续保留。

- [前端页面与接口](frontend/README.md)
- [架构与数据边界](docs/architecture.md)
- [部署与反向代理](docs/deployment.md)
- [实际验收记录](docs/deployment-acceptance.md)
- [上游基线与功能清单](docs/frontend-migration.md)
- [后续产品路线图](README%20copy.md)

界面截图见验收记录。历史 OpenSpec 和历史验收保持各自版本背景。Vben 来源与 MIT 许可位于 `frontend/Vben-UPSTREAM.md` 和 `frontend/Vben-LICENSE`。
