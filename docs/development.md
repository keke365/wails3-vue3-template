# 桌面与 Web 开发

## 前置依赖

- Go 工具链固定为 `1.27.4`，与当前环境已安装的工具链一致。
- Node.js `>=22.13.0`，Corepack，GNU Make；本机和 CI 使用 Node.js `24.11.1`。
- pnpm 固定为 `11.22.0`，由 `frontend/package.json` 的 `packageManager` 选择。
- Wails Go 模块和 CLI 均固定为 `v3.1.0`，前端 `@wailsio/runtime` 固定为 `3.1.0`。
- Linux 桌面构建需要 C 编译器、pkg-config、GTK 4 与 WebKitGTK 6 开发库；运行桌面需要图形会话。Ubuntu 可安装：

  ```sh
  sudo apt-get install build-essential pkg-config libgtk-4-dev libwebkitgtk-6.0-dev
  ```

- macOS 桌面构建需要 Xcode Command Line Tools；Windows 需要 Go、WebView2 和 GNU Make（例如 Git Bash/MSYS2 中使用）。打包安装器另需 NSIS。

首次安装依赖需要联网。如没有 Corepack，先执行 `npm install --global corepack`。
Make 会通过 `go run ...@v3.1.0` 调用固定版 Wails，不依赖 PATH 中其他版本；
也无需单独安装 Task。手动使用 CLI 时安装相同版本：

```sh
env -u GOROOT GOTOOLCHAIN=go1.27.4 go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
```

Make、Task 和 Wails 开发配置会选择 `go1.27.4`，并清除继承的 `GOROOT`，
让工具链定位自身的编译器，避免旧系统 Go 与新编译器混用。
首次使用时 Go 可自动下载指定工具链；直接执行 Go 命令前，也应避免设置指向旧版本的 `GOROOT`。
前端统一使用 `corepack pnpm`，不要用全局旧 pnpm 重写锁文件。
`engines.pnpm` 同时限制依赖安装所用的 pnpm 版本。
文中的 `env -u` 命令适用于 Linux/macOS 或 Git Bash；PowerShell 中先运行
`Remove-Item Env:GOROOT -ErrorAction SilentlyContinue` 和 `$env:GOTOOLCHAIN='go1.27.4'`，再执行对应 Go 命令。

## 从干净源码构建

在仓库根目录执行：

```sh
env -u GOROOT GOTOOLCHAIN=go1.27.4 go mod download
cd frontend
corepack pnpm install --frozen-lockfile
cd ..
make build
make test
```

构建会自动生成 `frontend/bindings/` 和前端资源，再分别编译桌面与 Web。
不要手动修改生成的 bindings，也不要把本地旧 bindings 复制进新检出目录。
Linux/macOS 产物为 `bin/myapp2` 和 `bin/myapp2-server`；Windows 增加 `.exe` 后缀。
`make build` 构建当前主机平台，不是一次生成所有平台；跨平台发布由 CI 矩阵负责。

```sh
make run           # 运行已有桌面产物
make run MODE=web  # 运行已有 Web 产物，默认 http://127.0.0.1:8080
```

这两个 run 命令不重新编译。Web 的页面和静态资源已嵌入产物，只复制对应系统及
架构的 `myapp2-server` 即可部署；目标服务器不需要源码、Go、Node、GTK 或 Vite。
Linux Web 构建使用 `CGO_ENABLED=0`。正式部署直接运行二进制，详见
[部署说明](deployment.md)。

## 开发

```sh
make dev      # 启动桌面窗口、真实 Go 后端和前端热更新
make dev-web  # 启动 Web 后端与 Vite；浏览器打开 http://localhost:9245
```

两种开发模式都监听 Go 修改并重建后端，Vite 负责前端热更新。
Web 开发通过同源代理访问真实后端，默认后端在 `127.0.0.1:8080`。
使用 Ctrl+C 停止开发任务。开发构建会覆盖对应的 `bin/` 产物，部署前重新运行 `make build`。

建议开发时指定独立的数据目录；Linux 桌面可通过 `XDG_CONFIG_HOME` 隔离：

```sh
XDG_CONFIG_HOME=/tmp/teletool-desktop-dev make dev
TELETOOL_DATA_DIR=/tmp/teletool-web-dev make dev-web
```

若要同时开发两个模式，使用不同的 Vite 端口。后端端口也可调整：

```sh
WAILS_VITE_PORT=9246 make dev
WAILS_VITE_PORT=9245 WAILS_SERVER_PORT=18080 TELETOOL_DATA_DIR=/tmp/teletool-web-dev make dev-web
```

`make test` 执行无需 GUI 的 Go 存储/HTTP 边界测试及 Vue TypeScript 项目检查。
完整的人工验证步骤与本次结果见 [验收记录](deployment-acceptance.md)。
