# 桌面与 Web 部署

先按 [开发说明](development.md) 构建。以下部署只需要目标平台的
`bin/myapp2-server`；不在服务器上运行 `make dev-web`。

## 内网 HTTP 直连

Web 首版无登录和授权：任何能访问监听端口的人都能读取、修改和导出该实例的数据。
绑定指定内网接口并设置防火墙访问范围。默认监听 `127.0.0.1:8080`，只允许本机连接。

以下 IP 是示例，替换为服务器实际内网地址：

```sh
TELETOOL_DATA_DIR=/var/lib/teletool \
WAILS_SERVER_HOST=192.168.1.10 WAILS_SERVER_PORT=8080 \
/opt/teletool/myapp2-server
```

从另一台设备打开 `http://192.168.1.10:8080`。若需要监听所有接口，可显式设置
`WAILS_SERVER_HOST=0.0.0.0`，并用防火墙限制来源。Web 不创建窗口、托盘、原生通知或自启项；
文件导出下载到访问者的浏览器。桌面端仍使用原生保存框。

## Linux 服务账户与开机运行

以有管理权限的账户进行一次安装，应用本身用专用普通账户运行：

```sh
sudo useradd --system --home-dir /var/lib/teletool --shell /usr/sbin/nologin teletool
sudo install -d -o teletool -g teletool /var/lib/teletool
sudo install -d /opt/teletool
sudo install -m 0755 ./myapp2-server /opt/teletool/myapp2-server
```

账户已存在时跳过 `useradd`。将以下内容保存为 `/etc/systemd/system/teletool.service`：

```ini
[Unit]
Description=TeleTool Web
After=network.target

[Service]
User=teletool
Group=teletool
WorkingDirectory=/opt/teletool
Environment=TELETOOL_DATA_DIR=/var/lib/teletool
Environment=WAILS_SERVER_HOST=127.0.0.1
Environment=WAILS_SERVER_PORT=8080
ExecStart=/opt/teletool/myapp2-server
Restart=on-failure
UMask=0077

[Install]
WantedBy=multi-user.target
```

内网直连时将 Host 改成内网 IP；反代模式使用回环地址。安装后：

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now teletool
sudo journalctl -u teletool -n 50 --no-pager
```

检查日志中的持久目录和监听地址。端口必须是 1–65535 的整数，配置非法、端口被占用
或持久目录不可写时应修正配置后重启。

## 根域名反代与 HTTPS

应用只提供 HTTP；证书和 HTTPS 由 nginx 等反代处理。示例域名为
`teletool.example.com`，替换域名和证书路径，不支持把本示例直接部署在子路径。
在上面的 systemd `[Service]` 中再加入：

```ini
Environment=TELETOOL_PUBLIC_ORIGIN=https://teletool.example.com
```

该值是完整外部来源（含非标准端口时也要写端口），不得带路径或末尾 `/`，
用于 Wails 的浏览器事件连接来源校验，不是前端固定 API 地址。
然后重载 systemd 并重启应用。

nginx 的 `http` 上下文中配置：

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 443 ssl;
    server_name teletool.example.com;
    ssl_certificate /etc/nginx/certs/teletool.fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/teletool.key;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
    }
}
```

保留 Host 和 WebSocket Upgrade 头，页面、`/wails/`、`/api/`、`/teletool/` 均转发到同一实例。
HTTPS 不提供用户授权；若只允许通过代理访问，保持应用绑定回环或用防火墙禁止直接连接。
若同时提供内网 HTTP 与域名 HTTPS，可将应用绑定内网地址并相应调整 `proxy_pass`。
无需重建前端或为应用安装证书。

检查配置后重载 nginx，再按 [验收步骤](deployment-acceptance.md) 验证浏览器业务和重启持久化。

## 数据目录与服务账户

桌面使用 `os.UserConfigDir()/MyApp2`：Linux 通常为
`~/.config/MyApp2`，Windows 为 `%AppData%/MyApp2`，macOS 为
`~/Library/Application Support/MyApp2`。升级保留原有
`data/app_data.db`，不需要网络，也不连接 Web 服务。

Web 默认使用同一账户配置目录下的 `MyApp2-server`。部署时应固定服务账户，
并设置绝对路径 `TELETOOL_DATA_DIR=/var/lib/teletool`；该变量仅影响 Web。
更换账户时也必须沿用这个目录并赋予新账户读写权限。启动日志会打印实际根目录。
目录或文件不可写时启动失败，不会回退到当前工作目录或桌面数据库。

两个模式各自在根目录保存：

- `config.yaml`：启动配置。
- `data/app_data.db`：SQLite 业务记录和设置。
- `files/`：业务文件。
- `logs/app.log`：文件日志。

一个 Web 实例的所有浏览器共享该实例的数据；浏览器本地存储不持有业务记录。
两个模式不迁移、不连接、不同步。不要让多个服务实例同时使用同一个目录。

## 备份、恢复与回退

备份前关闭桌面程序，或停止对应 Web 服务，确保进程已经退出。
备份整个根目录，同时保留该版本的可执行文件；不能只复制正在写入的 SQLite 文件。
桌面、Web 分别备份，不互相覆盖。以下以 Linux Web 目录为例：

```sh
sudo systemctl stop teletool
sudo tar -C /var/lib -czf /srv/backups/teletool-before-upgrade.tar.gz teletool
# 备份完成后可启动当前版本，或替换二进制再启动。
sudo systemctl start teletool
```

先在独立目录恢复测试副本，不覆盖当前数据：

```sh
mkdir -p /tmp/teletool-restore-check
sudo tar -C /tmp/teletool-restore-check -xzf /srv/backups/teletool-before-upgrade.tar.gz
sudo chown -R "$(id -u):$(id -g)" /tmp/teletool-restore-check/teletool
TELETOOL_DATA_DIR=/tmp/teletool-restore-check/teletool WAILS_SERVER_HOST=127.0.0.1 WAILS_SERVER_PORT=18080 ./myapp2-server
```

打开 `http://127.0.0.1:18080`，核对用户记录和设置，新增一条测试记录，停止后
以相同目录重启并再次读取。测试结束后关闭该进程。

正式回退时停止服务，将失败升级后的目录重命名保留，恢复升级前的完整备份，
恢复与备份配套的旧版本二进制，修正目录所有者为原服务账户，再启动并核对记录。
桌面回退同理：退出程序，保留当前目录，恢复该桌面版本的目录备份和应用。
不要把升级后的数据库直接交给旧版本，也不要在桌面和 Web 间复制或合并数据库。

自动验证副本恢复：`go test ./internal/storage -run 'TestLegacy|TestStopped'`。
