# build-and-run Specification

## Purpose

让开发者通过固定命令开发、构建并运行两个发行目标，使部署者可以只取所需产物，而不必了解平台构建任务及前端资源打包细节。

## Requirements

### Requirement: 双端开发命令
项目 MUST 提供 `make dev` 和 `make dev-web`，分别启动桌面和浏览器开发环境。

#### Scenario: 选择开发目标
- **WHEN** 在满足该目标开发依赖的环境执行任一开发命令
- **THEN** `make dev` 打开桌面开发窗口；`make dev-web` 提供可在浏览器访问且能读写真实开发后端的地址

### Requirement: 构建及选择性运行
项目 MUST 通过 `make build` 为当前支持的构建平台产出桌面应用及独立 Web 服务端，并通过 `make run` 选择运行目标。

#### Scenario: 构建和运行
- **WHEN** 完成 `make build` 后分别执行 `make run` 和 `make run MODE=web`
- **THEN** 可找到两个独立产物；前一命令运行桌面应用，后一命令只运行 Web 服务
