# Spec Delta

## MODIFIED Requirements

### Requirement: 双端开发命令
项目 MUST 提供 `make dev` 和 `make dev-web`，分别启动桌面和浏览器开发环境；命令 MUST 启动新的前端应用并连接对应的真实 Go 开发后端，模拟账户和仪表盘 MUST 不依赖额外手动启动的服务。

#### Scenario: 选择开发目标
- **WHEN** 在满足该目标开发依赖的环境执行任一开发命令
- **THEN** `make dev` 打开桌面开发窗口；`make dev-web` 提供可在浏览器访问的地址；两端未登录时显示登录页，保留的真实开发业务接口均可独立验证读写

### Requirement: 构建及选择性运行
项目 MUST 通过 `make build` 为当前支持的构建平台产出桌面应用及独立 Web 服务端，并通过 `make run` 选择运行目标；两个产物 MUST 包含新前端资源和可运行的本地模拟流程。

#### Scenario: 构建和运行
- **WHEN** 完成 `make build` 后分别执行 `make run` 和 `make run MODE=web`
- **THEN** 可找到两个独立产物；前一命令运行桌面应用，后一命令只运行 Web 服务；关闭前端开发服务和外部模拟服务后仍可使用登录、注册、个人中心和仪表盘

## ADDED Requirements

### Requirement: 桌面离线所需资源完整打包
桌面产物 MUST 包含启动、导航、账户流程、图表和默认界面所需的脚本、样式、图标、字体与图片，不依赖外部 CDN 或远端演示 API 才能完成基本使用。

#### Scenario: 断网启动正式产物
- **WHEN** 在断网环境打开正式桌面产物，完成模拟登录并切换主题、语言、导航和仪表盘图表
- **THEN** 核心界面和交互可用，没有因外部资源缺失导致的空白页面、缺失默认头像或不可用图标
