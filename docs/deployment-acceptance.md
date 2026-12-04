# desktop-web-deployment 验收

## 本机结果（2026-12-04）

验证平台为 Linux x86_64。测试数据均使用独立临时目录，没有使用个人桌面数据库。
以下结果不代表另一台机器、Windows/macOS 或远程 CI 已通过。

- 从不含 `node_modules`、`frontend/bindings`、`frontend/dist`、`bin`、Task 缓存的源码副本，
  按 [开发说明](development.md) 安装依赖，`make build` 与 `make test` 成功。
  Wails Go 模块/CLI 固定 `v3.1.0`，前端 runtime `3.1.0`、pnpm `10.30.3`。
- `bin/myapp2` 为桌面动态链接产物，`bin/myapp2-server` 为静态链接 Web 产物。
  `make run` 打开 GTK/WebKit 窗口；无 DISPLAY 的 `make run MODE=web` 启动 HTTP。
- `make dev` 打开真实桌面开发窗口；`make dev-web` 的 Vite 页面创建
  `web-dev@example.test`，直接检查开发后端 SQLite，记录存在。
- Chrome 会话 A 通过 `http://127.0.0.1:18080` 新建
  `Browser A / browser-a@example.test`。停止并重启服务，使用相同持久目录。
  新会话 B 经 `http://teletool.localhost:18081` 读取记录并改名为 `Browser B updated`；
  A 刷新后看到修改。IP 与域名下载的 JSON 经逐字节比较一致。
- nginx 在 `https://teletool.localhost:18443` 终止 TLS，转发到同一 HTTP 后端。
  设置对应 `TELETOOL_PUBLIC_ORIGIN` 后，Chrome 读写成功，WebSocket 返回 101；
  HTTPS 修改为 `HTTPS proxy updated` 后，HTTP 直连刷新可见。
  此项使用临时自签名证书和测试浏览器证书例外，正式部署应使用有效证书。
- 浏览器直接请求窗口、剪贴板、对话框等原生 runtime 对象返回 403；
  原生系统服务、通知服务、屏幕服务及桌面导出方法未绑定，调用返回 422。
- 桌面导出显示原生“导出用户数据”保存框，保存 JSON 成功。
  图形测试使用 Xvfb；该测试会话的 GNOME 文件选择门户不完整，因此设置
  `GDK_DEBUG=no-portals`，由 GTK 显示原生选择器。正常桌面不需要此测试设置。
- 将干净构建生成的 Web 二进制单独复制到空目录，清空子进程环境（仅提供数据路径与端口），
  不启动 Vite 或桌面进程，验证页面、创建、重启后读取、更新、导出和删除均成功。
- 存储测试覆盖旧版 SQLite 副本、写入与重开、桌面/Web 隔离、不可写路径及完整目录恢复。
  `git diff --check` 和 `openspec validate desktop-web-deployment` 通过。

## 工具链对齐后的复验（2026-12-04）

当前项目固定 Go `1.27.4`、Wails Go 模块/CLI `v3.1.0`、前端 runtime `3.1.0`
和 pnpm `11.22.0`，本机 Node.js 为 `24.11.1`。上节 pnpm `10.30.3` 为升级前的验收记录。

- 清空前端依赖目录后，使用 `corepack pnpm install --frozen-lockfile` 安装成功，保留已验证的依赖版本。
- `make build` 和 `make test` 成功；桌面与 Web 生产产物均确认由 Go `1.27.4` 编译。
- `wails3 dev` 成功启动 Vite 和桌面窗口，日志确认 Wails `v3.1.0`、Go `1.27.4`。
- 显式继承指向旧 Go `1.25.3` 的 `GOROOT=/usr/local/btgo`，执行 `make run`
  仍成功初始化桌面窗口；项目入口清除了旧 `GOROOT`，不再出现编译器版本冲突。
- 相同旧 `GOROOT` 环境下，移除 `DISPLAY` 和 `WAYLAND_DISPLAY`，执行
  `make run MODE=web` 成功启动 HTTP；环境接口确认桌面能力关闭，用户列表绑定调用成功。
- 启动检查使用独立临时数据目录，验证后由测试脚本停止进程。
  日志末尾的 `Terminated` 来自该清理步骤，不是启动失败。

跨机器访问及目标服务器启动由用户执行；确认结果见下方“用户手动验收”。

## 可重复执行的浏览器验收

1. 构建生产产物，按 [部署说明](deployment.md) 启动一个 Web 实例，记录日志中的数据路径。
2. 浏览器 A 访问内网 HTTP 地址，在“用户管理”新增一条唯一邮箱的记录。
3. 正常停止服务，再使用相同账户、相同 `TELETOOL_DATA_DIR` 启动。
4. 使用另一个浏览器或新的无痕会话 B，经反代域名打开应用，应看到 A 的记录；修改名称并保存。
5. A 刷新应看到 B 的修改。从 IP 和域名分别导出，比较 JSON 内容应一致，文件下载到浏览器所在设备。
6. 浏览器访问 `/#/demo/file` 或 `/#/settings/notifications` 应转回用户管理，不显示原生功能。
7. 在浏览器开发者工具确认资源与业务请求使用当前来源，没有固定开发机地址。
   HTTPS 入口无混合内容，`/wails/events` 升级成功；服务器后端仍监听 HTTP。
8. 桌面单独启动，原有记录保留；Web 新增记录不出现在桌面。
   桌面“全量导出”仍显示本机原生保存框。

可在访问端执行以下只读边界检查；地址改成实际部署入口：

```sh
curl -i -X POST http://192.168.1.10:8080/wails/runtime \
  -H 'Content-Type: application/json' \
  --data '{"object":6,"method":0}'
```

预期 HTTP 403，不能通过直接请求绕过界面隐藏来控制服务器窗口。

## 用户手动验收（2026-12-04）

用户反馈“已经手动验收通过”，确认跨机器访问与目标服务器启动验收完成。
OpenSpec 的 3.1、4.3 据此标记完成，任务进度为 12/12。
此处记录用户确认的结论；服务器系统、架构及逐项日志未另行提供。

保留以下步骤，供后续部署复验：

1. 只将适配目标系统和架构的 Web 产物复制到目标服务器，不复制源码或前端目录。
2. 在无显示会话下，指定独立持久目录和内网监听地址，直接启动二进制；确认无需 Go、Node、Vite 或桌面应用。
3. 另一台设备通过服务器内网 IP 打开页面，无需登录，完成新增、读取、更新及导出；执行上述边界检查，收到 403。
4. 在两台设备间执行上述 A/B 重启持久化流程，使用同一个实例和持久目录。
5. 如使用正式域名，配置有效证书与根路径反代，再验证 HTTPS 写入、HTTP 直连读取及浏览器下载。
