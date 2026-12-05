# TeleTool

[中文说明](README_zh.md)

One **Vben Admin + Naive UI** frontend for Wails desktop and standalone Web. Includes configurable navigation/layouts, device preferences, Chinese/English, light/dark/system themes, menu search, refresh, fullscreen, notifications, lock screen and profile editing.

The dashboard, identity and notifications use local demo providers. Sign in with `vben`, `admin` or `jack`, password `123456`, or register a persistent local account. Sessions survive refresh/reopening; logout clears the session while keeping accounts and preferences. This is a frontend demo session, not backend authentication or authorization.

Developers set defaults; users can change layouts and colors. Preferences are shared across accounts on the same device. Desktop state uses local SQLite; Web state belongs to the visiting browser origin. Business Go data remains independent.

```sh
make dev                 # Desktop development
make dev-web             # Web development
make build               # Desktop and standalone Web binaries
make run                 # Desktop binary
make run MODE=web         # Web binary
make test                # Go regression, frontend types and unit tests
```

Use Node 24.12.0 and pnpm 11.22.0. See [development](docs/development.md) for platform prerequisites, workspace installation, generated bindings and proxy ports. Source lives in `frontend/apps/web-naive`, shared packages in `frontend/packages` and `frontend/internal`; the build emits `frontend/dist` for Go embedding.

Desktop retains its native title bar, tray, about window and OS autostart. Old user-management and native-demo pages are removed; Go CRUD, persistent data, export and the Web native-operation guard remain available.

- [Frontend guide](frontend/README.md)
- [Architecture](docs/architecture.md)
- [Deployment](docs/deployment.md)
- [Acceptance and screenshots](docs/deployment-acceptance.md)
- [Migration baseline](docs/frontend-migration.md)

Upstream source and MIT license are recorded in `frontend/Vben-UPSTREAM.md` and `frontend/Vben-LICENSE`. Historical records retain their original context.
