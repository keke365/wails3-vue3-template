# Design

## Context

动机与已确认范围见 `proposal.md`。本设计适用于跨布局、状态、存储、构建和文档的迁移；新增工作区依赖、设备存储及双端运行差异使设计工件成为必要。

当前代码中的约束：

- `frontend/src/main.ts` 全局安装 TDesign，`App.vue` 负责主题、语言与缩放，`DefaultLayout.vue` 提供单一侧栏和原生窗口按钮。现有路由没有完整身份流程。
- `frontend/src/stores/settings.ts` 使用 `SettingBinding` 把主题、语言、折叠、缩放写入 SQLite，并用 Wails 事件同步桌面窗口；Web 也会调用共享设置服务，无法满足浏览器独立偏好。
- `internal/domain/setting.go` 只有应用级 key/value，没有账户范围。`internal/domain/user.go` 的用户是 name/email 业务 CRUD 记录，不是有凭据和会话的登录身份。
- `frontend/src/environment.ts` 读取后端提供的运行环境标识。Web 原生操作隔离与浏览器导出已经存在，不能通过 UI 迁移放开。
- Go 嵌入 `frontend/dist/`；绑定生成到 `frontend/bindings/`；`make dev`、`make dev-web`、`make build`、`make run`、`make run MODE=web` 是现有开发交付契约。
- 当前 `#` 别名指向 Wails bindings，而调研的 Vben Naive 应用使用 `#/*` 指向应用源码，需要显式消除冲突。
- 当前前端存在 Vue `beta` overrides；文档之间的组件库、工具链版本、模块名称和命令描述也不完全一致。迁移时以最终锁文件、运行代码和实际验证结果更新文档。

本次仅生成变更工件。`AGENTS.md`、README、应用代码和持久业务数据均在后续实施阶段按任务处理。工作区现有 `README copy.md` 与两份应用图标有用户修改，实施时须保留并在对应文件内合并，不整体覆盖。

## Goals / Non-Goals

**Goals:**

- 复用官方 Naive 应用的布局、偏好、国际化和组件适配层，维持一个双端前端，而不是分别维护桌面与 Web 页面。
- 建立清晰的数据分工：Vben 负责外观状态；设备存储负责持久化；原生能力适配层负责桌面操作；独立接口提供模拟账户、仪表盘和提醒数据。
- 保持现有 Go 数据和服务可用，避免迁入演示框架时把旧业务用户表混作认证用户表。
- 使新前端可通过现有命令构建嵌入，正式产物无需额外 Node 模拟服务，桌面核心体验离线可用。

**Non-Goals:**

- 本次不实现真实后端认证、授权、找回密码邮件、短信、OAuth 或跨设备同步。
- 不恢复旧业务与桌面演示页面，也不创建 Telegram 业务；后端能力保留供将来使用及回归验收。
- 不整体升级 Go/Wails 工具链，不更改业务表或桌面／服务器数据目录的既有隔离。
- 本次没有要求完整移动端产品改版；保留框架响应式能力并验证可用尺寸，不新增移动端专属流程。

## Decisions

### 1. 保留一个精简的 Vben 工作区

采用官方 `apps/web-naive` 及其必要共享包作为基础，工作区仍放在 `frontend/`。保留所选应用实际依赖的 `packages/`、`internal/` 和构建脚本；不引入其他组件库应用、上游文档站、无关 playground 或独立后端 mock 服务。

建议目录边界：

```text
frontend/
  apps/web-naive/
    src/
      adapter/
      api/
      platform/
      persistence/
      mocks/
      layouts/
      router/
      stores/
      locales/
      views/
      preferences.ts
  packages/
  internal/
  scripts/
  bindings/
  dist/
  package.json
  pnpm-workspace.yaml
  pnpm-lock.yaml
```

这些是计划中的职责目录，最终名称可随锁定的上游布局调整。`frontend/bindings/` 继续由 Wails 生成，`frontend/dist/` 继续是最终构建输出。根脚本代理到 Naive 应用，保留现有 `dev`、`build`、`build:dev`、`type-check` 等调用习惯，并提供真实可用的测试命令。

选择理由：用户需要完整导航布局与偏好生态，直接复用共享包比手工仿制更能保留上游行为。只复制应用文件而忽略 `workspace:*` 和 `catalog:` 依赖不能形成可安装工程；保留所有上游应用则引入无关成本。

上游参考基线为本次读取的提交 `1b46346fd1fad2aeabae9d379341471821eb753f`，不把滚动的 `main` 或不同 package 的 version 字段当作统一发行版本。实施开始时验证该提交与本地工具链的可安装性，再固定来源、许可证与锁文件。

该参考提交根配置要求 Node `^22.18.0 || ^24.12.0`，仓库文档所记的 Node `24.11.1` 不满足这一区间。实施前固定兼容的 Node 补丁版本，并同步 CI、engines、开发文档；pnpm 先验证现有 `11.22.0` 与选定工作区的兼容性。Vue、路由、Pinia、Vite 等采用同一基线的兼容组合，移除旧的浮动 Vue beta overrides。不能仅因 UI 迁移顺带更新全部 Go 依赖。

### 2. 保持 Go 嵌入和平台边界

Naive 应用采用 hash 路由，保留桌面独立窗口地址的可解析性，并通过路由守卫区分公开页、需会话页和桌面专用页。旧 `/users`、`/demo/**` 路由及其菜单与搜索索引不再注册；移除当前 Web 守卫跳转到 `/users` 的假设，改用有效首页或统一无效路由处理。

在主应用挂载和路由守卫之前加载运行环境、设备偏好与会话状态，防止登录页／受保护页闪现或主题初始化跳变。运行环境继续由现有后端标识决定，不用 user-agent 推测。

- `#/` 保持 Vben 的应用源码语义；增加独立的 `@bindings/` 别名定位根 `frontend/bindings/`，同步 TypeScript、Vite 与测试配置。
- Wails Vite 插件使用明确的绑定目录；环境脚本继续在启动逻辑前加载。
- Web 开发代理保留 `/wails`、`/api`、`/teletool` 到真实 Go 后端；替换上游指向独立演示服务的代理，不改写现有 Go 接口路径。
- 前端平台适配层封装窗口、托盘相关交互、原生语言同步和开机自启。Web 端这些能力不可用，并继续依赖现有服务器接口隔离作为边界。
- 保留主窗口关闭隐藏到托盘、最小化、恢复和托盘退出。标题栏可拖动区与所有交互控件区分开，避免点击触发拖动。
- 标题栏的最大化／还原控制原生窗口状态；工具栏全屏在桌面使用平台全屏能力、Web 使用浏览器全屏，监听用户退出全屏和窗口状态事件。返回时恢复进入前状态，不混用最大化图标。

选择理由：保持现有交付方式和原生能力；改成两个独立前端或移除 Go 嵌入会扩大本次范围。

### 3. 偏好是设备数据，Vben 状态为唯一界面来源

项目默认值放在 Naive 应用的 `src/preferences.ts`。语义固定为“有效设备缓存 > 项目覆盖 > 框架默认”。默认值是起点，不是限制用户修改的策略。

偏好命名空间包含应用、运行环境和数据 schema 版本，不包含账户 ID，不直接包含每次应用发布版本。这样切换账号共用外观，普通升级不会把偏好全部重置。开发与正式环境隔离；新 schema 通过显式迁移处理。

持久化分工：

- 桌面外观偏好：使用本机 SQLite 中一个新的版本化命名空间保存，继续通过现有设置绑定访问；读取一次后由内存快照供界面使用，合并后写入，避免每个控件单独建立一套状态。
- Web 外观偏好：使用访问端站点存储，浏览器 profile、来源及开发／正式命名空间自然隔离；不再向服务器共享 `SettingBinding` 写入外观值。
- 开机自启：直接查询／修改 OS 状态，保存失败则反馈实际结果，不纳入可复制的外观配置。
- 缩放：作为扩展偏好保留原有能力，与主题、语言一样由同一偏好入口更新。

调研的上游 `initPreferences` 只接收 namespace、overrides、extension，并在内部创建缓存管理器；设计不假设它已经支持注入 SQLite 驱动。实施时在 vendored 偏好包增加最小的可选存储适配入口，默认路径保留上游行为，由 TeleTool 注入异步设备存储适配；所有特定绑定逻辑放在应用层，不散入布局组件。根据锁定版本的实际缓存接口实现并验证，不通过两个独立 store 相互 watch 来拼接。

首次桌面迁移在新命名空间不存在时读取旧 `theme`、`language`、`isSidebarCollapsed`、`zoom`，做类型与范围校验，再写入新格式及迁移标记。保留旧键便于回退，不每次启动重新迁移。Web 使用项目默认值作为首次配置，不复制服务器历史共享主题。新旧命名空间冲突时，新版有效值优先。

桌面跨窗口通过 Wails 事件传递差量、来源标识和更新标识；接收方只合并已应用差量，不再次广播相同更新。存储适配层按键合并并验证并发场景，避免不同窗口各持完整旧快照导致覆盖；必要时集中串行写入。语言变更仍通知原生国际化与托盘。

恢复默认只重置外观偏好命名空间，不能调用全局清存储而清掉账户或开机自启。复制功能导出经过白名单过滤的静态外观差量，排除设备路径、运行时全屏／移动端状态和账户信息；剪贴板不可用时显示可选取文本。开发文档说明粘贴覆盖配置、构建发布、旧缓存优先及恢复默认的关系。

选择理由：只用浏览器缓存无法稳妥继承桌面 SQLite 与多窗口习惯；把所有 Web 偏好留在服务器又会导致访问者相互影响。平台存储适配保持统一 UI 状态，同时符合已确认的设备范围。

### 4. 模拟身份拥有独立接口与数据空间

在应用 API 层定义登录、注册、读取当前资料、编辑资料、退出、恢复会话和解锁校验的异步契约。页面与 store 只依赖这些契约；本次注入本地模拟实现，后续真实 HTTP 实现可替换。当前 Go 用户 CRUD 的 `Register`、`GetProfile` 等不作为登录接口使用。

账户、资料、凭据校验数据、会话、锁屏与外观分别保存，不用一个全局清空操作处理退出或重置。桌面通过设备存储适配使用专用模拟数据命名空间；Web 使用本地站点存储。演示账号只在不存在时播种，使用稳定标识，不覆盖用户注册数据或编辑结果。

凭据仅用于本地模拟校验，保存校验值而不是将明文凭据混入资料 DTO、日志或偏好导出。具体实现需支持项目承诺的内网 HTTP 和桌面 WebView 环境，不能引入只有某些安全上下文才存在而无回退的硬依赖。它仍不是服务端安全边界；真实认证接入时需替换身份适配及服务端授权。

会话初始化先核对账户和状态，再让路由进入主布局。会话为空／损坏时退回登录。按照用户补充确认的“沿用 Vben 默认交互”，保留本地持久会话，在刷新及应用重开后恢复有效状态，不额外增加“记住登录”定制选项；退出只清会话、锁屏、账户专属页面缓存和导航上下文，保留注册账户、资料和外观。账户切换后重新读取资料，清理上一账户的 keep-alive 内容。

状态流：

```text
Boot --> Restore device state
               |
         +-----+------+
         |            |
     SignedOut    SignedIn <----> Locked
         |            |             |
       Login          +----Logout---+
         |                          |
         +------> SignedIn      SignedOut
```

锁屏沿用 Vben 的独立锁屏密码流程，设置密码后手动锁屏，通过解锁校验接口恢复当前有效页面，也可从锁屏退出。状态独立于页面路由保存；刷新、切页和重新打开同一会话的桌面窗口不能绕过。只适配凭据保存及校验边界，不额外实现账号密码解锁模式或自动锁屏策略。

选择理由：只弹成功提示不能满足“注册后可登录、资料持久化”；依赖上游开发 mock HTTP 服务不能保证正式产物和桌面离线工作。本地异步适配既支持完整交互，也为后续 API 留出替换位置。

### 5. 首页与常用工具遵循统一数据入口

默认首页为展示型仪表盘，包含统计卡片、图表和动态列表。数据通过独立的 Dashboard 接口返回固定且可复现的 mock DTO，不在组件内散布随机数据，不关联旧业务用户表。图表复用所选 Vben 基线的图表适配，支持容器 resize、主题和语言变化；数据区包含加载、空和失败状态。

顶部提醒使用独立的 Notification 数据接口，与已有原生系统通知能力分开。沿用上游未读提示、单条已读、全部已读、移除和清空交互；当前列表状态按上游默认生命周期维护，不额外承诺跨设备或长期持久同步。将示例消息替换为本地资源与有效页面目标；上游示例中无实际行为的“查看全部”若继续显示，则接入当前完整模拟列表，不能保留空处理函数。本次保留的是可用的顶部提醒体验，桌面系统通知后端仍保留，不自动把每条模拟提醒转为 OS 通知。

顶部搜索沿用框架默认菜单搜索，索引源于当前可访问路由与其翻译标题，过滤移除路由和桌面专属入口；本次不增加业务全文检索。刷新默认重新加载当前路由内容及该页面数据，保留登录、导航和偏好，不用整站清缓存实现。

### 6. 一份应用主题与语言状态

主题和 locale 由 Vben 偏好统一驱动，Naive provider、日期／组件文案、应用翻译、图表、登录页和弹层都从同一状态派生。保留简体中文与英文，旧语言键按迁移需要映射，清理仅属于已移除页面的死引用。

移除运行应用中 TDesign 注册、样式变量、图标依赖及 API 提示插件，替换为 Naive 适配。Vben 自身的基础 UI 组件可以保留；“Naive 版”指使用官方 Naive 应用和业务组件适配，不承诺把上游所有内部组件重写为 Naive。

品牌图标、默认头像、字体和图表依赖都随应用打包；关闭或本地化上游的远端演示资源与无关联网检查。只使用本地可用的图标集，避免离线时运行时再拉取图标。

### 7. 文档是迁移交付的一部分

实施阶段更新下列现有文档，而不是只替换组件库名字：

- `AGENTS.md`：新工作区目录、命令、组件适配、偏好、mock API、平台层与绑定只读约定；保留适用的 CodeGraph 指引，不复制过时示例。
- `CLAUDE.md`：检查其对 `AGENTS.md` 的引用继续有效，避免新增另一份重复且漂移的指南。
- `README.md`、`README_zh.md`、`frontend/README.md`：实际项目定位、新 UI、登录与模拟数据说明、命令、目录、截图与文档入口。
- `ARCHITECTURE.md`、`docs/architecture.md`：说明双端与前端层次、设备偏好／模拟身份／真实业务数据的区别、真实 API 接入路径。重复内容采用主文档和链接组织，避免两份相互矛盾的架构。
- `docs/development.md`：兼容且实际验证过的 Node/pnpm 版本、工作区安装、绑定生成、单应用 dev/build、质量检查命令、默认配置覆盖与缓存迁移。
- `docs/deployment.md`：未登录先显示模拟登录页，但后端真实授权尚未接入；根路径反代、服务器持久数据和浏览器本地数据范围。
- `docs/deployment-acceptance.md`：新增本次验收记录并注明日期与环境；历史记录保留并标明适用版本，不重写成仿佛历史已使用新 UI。
- `docs/images/`：用新 UI 截图替换当前文档展示，旧图只有在历史说明中保留。
- `README copy.md`：先核对与正式 README 的关系以及现有用户修改，保留有效内容；若仍作为项目说明则同步并减少重复，不能无依据删除。

`openspec/changes/archive/` 为历史记录，不批量替换 TDesign 或历史“无需登录”等文字。当前主规格由本变更完成后按 OpenSpec 流程同步／归档，不在规划阶段直接改写。

## Risks / Trade-offs

- [Vben 工作区引入较多共享包] → 用应用实际依赖闭包裁剪，保留许可证和上游来源；先证明干净安装、类型检查与输出可嵌入，再迁移功能。
- [工具链和 Vue beta overrides 与上游冲突] → 固定兼容版本组合、锁文件与 CI，不在构建时追随浮动版本。
- [存储接口并非上游现成能力] → 对 vendored 偏好包只增加单一存储接缝，业务绑定留在应用；用持久化、重置和并发窗口场景验证语义。
- [设备重置、升级或账号退出误清其他数据] → 账户、会话、偏好、系统设置和真实业务数据分命名空间；迁移幂等、回退保留旧键。
- [mock 登录被误认为服务端授权] → 在登录体验说明和部署文档中准确标明模拟范围，保留接口边界测试，不伪造 JWT 安全保证。
- [localhost 与 IP／域名、不同浏览器 profile 不共享本地账号] → 文档明确浏览器来源边界，真实身份 API 接入前不承诺跨设备账号可用。
- [上游默认资源和演示代理联网] → 本地化资源，移除演示代理，用正式桌面产物断网验证，不只在 Vite dev 中验收。
- [全屏、最大化及拖动行为受平台差异影响] → 平台适配与状态事件分开处理，在可用平台实测；无法运行的平台列为待验证，不宣称通过。
- [旧页面移除后误删仍使用的 API 或数据库] → 删除界面与解除入口引用分开审查，继续执行已有 Go 持久化／导出／Web 隔离测试。

## Migration Plan

1. 固定上游来源与兼容工具链，记录现有后端接口、数据路径和用户改动；记录所保留的 Vben 布局／偏好选项清单。
2. 将 Naive 应用与必要依赖接入 `frontend/` 工作区，先打通生成绑定、运行环境、hash 路由、代理与 `frontend/dist/` 输出。
3. 实现设备持久化适配和一次性旧偏好迁移，完成主题／语言初始化、多窗口同步与系统设置接入。
4. 接入本地模拟身份和会话守卫，再加入个人中心、锁屏与退出；保证新注册账号可用且刷新不丢状态。
5. 完成仪表盘、顶部工具、原生窗口控制与全屏，移除旧页面路由、搜索入口和 TDesign 运行依赖。
6. 执行双端验收和后端数据回归，再按实测结果更新文档和截图。只在满足验收条件后标记实施任务完成。

回退：前端与构建配置通过版本控制恢复到迁移前状态；不删除或破坏旧业务表、数据目录与旧偏好键，因此旧版本仍能使用原数据。新版偏好与模拟身份使用独立命名空间，旧版可忽略；回退后再升级需重新验证迁移标记，不能以清空整个数据库恢复。

## Confirmed Defaults

用户在创建本变更期间补充确认：未单独指定的交互沿用所选 Vben Naive 基线，之前确认的设备存储、完整本地 mock 流程、刷新保留会话、退出清除会话和双端窗口行为优先。原来列出的交互选项据此收敛，不再以待定项阻塞任务清单。

- 初始导航、布局、主色和标签栏等沿用该基线默认配置；使用 TeleTool 名称与现有项目品牌资源，开发者仍可通过项目配置覆盖，用户仍可自由修改。该参考基线默认侧栏导航、展开侧栏、中文和深色主题，浅色与跟随系统也保持可选。
- 搜索按默认菜单搜索；提醒按默认列表操作；锁屏使用独立密码；有效会话按默认本地持久化方式跨刷新和重开恢复。
- 账户界面沿用默认表单结构并接入本地模拟账户，未要求的远端登录、短信、OAuth 或找回密码服务不因复制模板而扩入本次范围；不存在实现的入口不展示为可用功能。
- 仪表盘与个人资料的字段展示先按所选 Naive 应用已有页面组织，替换为可持久化账户资料和明确标注的模拟统计；具体文案、示例条数和品牌色值是可调整的展示内容，不影响规格或任务依赖。

## References

仓库依据：`frontend/package.json`、`frontend/pnpm-workspace.yaml`、`frontend/vite.config.ts`、`frontend/src/stores/settings.ts`、`frontend/src/router/index.ts`、`frontend/src/environment.ts`、`internal/domain/setting.go`、`internal/domain/user.go`、`internal/manager/window_manager.go`、`internal/webapp/http.go`、`main.go`、`Makefile`、`build/Taskfile.yml` 及三个现有主规格。

上游仅作为具体实现依据，不以可变网页决定需求。2026-12-04 调研并通过提交固定来源，以下地址采用同一提交：

- 工作区与 Node/pnpm 约束：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/package.json`
- Naive 应用依赖与源码别名：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/apps/web-naive/package.json`
- 启动和缓存命名空间：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/apps/web-naive/src/main.ts`
- 演示开发代理：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/apps/web-naive/vite.config.ts`
- 偏好缓存优先级、重置和初始化：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/@core/preferences/src/preferences.ts`
- 偏好初始化接口：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/@core/preferences/src/types.ts`
- 默认资源与选项：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/@core/preferences/src/config.ts`
- 顶部提醒和个人菜单默认交互：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/apps/web-naive/src/layouts/basic.vue`
- 锁屏交互：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/effects/layouts/src/widgets/lock-screen/lock-screen.vue`
- 会话与锁屏持久化字段：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/stores/src/modules/access.ts`
- 默认 store 持久化范围：`https://raw.githubusercontent.com/vbenjs/vue-vben-admin/1b46346fd1fad2aeabae9d379341471821eb753f/packages/stores/src/setup.ts`
