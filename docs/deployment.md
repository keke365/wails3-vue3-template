# 部署说明

## 产物与启动

`make build` 生成桌面 `bin/myapp2` 和独立 Web `bin/myapp2-server`（Windows 带 `.exe`）。两者嵌入同一 Vben Admin + Naive UI 资源，无需 Node、Vite 或额外 mock 服务运行。

```sh
make run
WAILS_SERVER_HOST=0.0.0.0 WAILS_SERVER_PORT=8080 TELETOOL_DATA_DIR=/srv/teletool make run MODE=web
```

Web 默认只监听 `127.0.0.1:8080`；内网访问显式设置 `0.0.0.0`。桌面保留本机能力；Web 不启动服务器桌面窗口。

## 登录与数据

首次访问显示模拟登录页。演示账号 `vben`、`admin`、`jack`，密码 `123456`。可注册本地模拟账号、保存资料并锁屏；会话刷新/重开恢复，退出明确清除。模拟登录只约束前端页面，**真实后端身份验证和接口授权尚未接入**，不能把此登录页当作服务端保护。

Web 模拟账号、会话和外观在访问端浏览器来源中保存。不同浏览器 profile、设备、IP/域名/端口、HTTP/HTTPS 来源之间不共享；切换来源需使用该来源的演示或注册账号。服务器持久数据仍为 Go 业务数据，不从浏览器存储恢复。

桌面默认数据根目录是系统配置目录的 `MyApp2`，服务器默认是 `MyApp2-server`。`TELETOOL_DATA_DIR` 只覆盖服务器目录。根目录包含 `data/app_data.db`、`config.yaml`、`files/` 和 `logs/`；备份时保留整个目录。升级不清业务表，旧 UI 页面删除不删除对应数据和接口。

## 根路径反向代理

静态资源和 API 通过同一来源访问；hash 路由无需服务端页面重写。TLS 由反代终止，设置 `TELETOOL_PUBLIC_ORIGIN=https://teletool.example.com` 允许对应 WebSocket 来源。当前承诺域名根路径，不承诺任意子路径部署。

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

不要单独暴露上游 Vben mock 服务。浏览器的导出应下载到访问端；窗口、剪贴板、系统通知、自启等宿主原生操作由 HTTP guard 拒绝。服务器文件、真实 API 授权和网络访问控制仍需部署者按真实服务接入要求配置。

## 验证与升级

按 [验收记录](deployment-acceptance.md) 检查两个产物、内网来源、反代、注册/登录/资料/锁屏、设备隔离和旧业务数据。桌面离线资源随产物提供。界面提醒为模拟列表，不是 OS 推送。

偏好默认值更新不会覆盖有效设备缓存。用户恢复默认只影响外观，退出只清会话。回退 UI 时保留现有数据库与旧设置键；不要通过删除整个数据目录回退。开发和工具链见 [开发说明](development.md)。
