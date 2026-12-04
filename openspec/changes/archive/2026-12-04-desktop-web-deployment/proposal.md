# Proposal

## Why

同一位使用者需要在个人电脑上离线使用 TeleTool，也需要从其他设备访问服务器上的 TeleTool。目前已有桌面入口和服务端构建任务，但两种部署的数据归属、浏览器可用功能和统一启动命令尚无验收约定。

## What Changes

- 将 Wails 从 v3 alpha 升至本次选定的稳定版 v3.1.0，固定与之兼容的构建工具和前端运行时。
- 桌面端保留本机已有数据；独立 Web 服务持有自己的数据目录和 SQLite。同一服务的访问者操作同一份数据，两种模式之间不连接、不迁移、不同步。
- Web 服务在无图形环境运行，支持内网 HTTP 直连及反代域名访问；TLS 交给反代。第一版不提供应用内登录或授权。
- 通过 Make 统一桌面/Web 的开发、构建与运行入口，复用已有构建任务。

## Capabilities

### New Capabilities

- `host-data-storage`：桌面和 Web 各自的宿主机存储、升级兼容、服务端数据一致性。
- `web-access`：无桌面环境部署、通过浏览器直连或反代访问，以及原生功能在 Web 中的边界。
- `build-and-run`：双端的开发入口、独立产物与启动方式。

### Modified Capabilities

无。

## Impact

影响 Go 依赖与 Wails CLI、前端 runtime 和 bindings、启动初始化、配置及数据库路径、桌面原生功能入口、Taskfile/Makefile 和部署文档。不引入外部数据库、跨端同步服务或账户系统。
