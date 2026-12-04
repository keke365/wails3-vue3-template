# Legacy database fixture

`legacy.db` was generated using `internal/database/database.go` from commit
`52662ce0f73686c7890999d5ea876ae6177e03f0`, before the desktop/Web deployment change.
The unchanged `User` and `Setting` models were used with that initializer.
The database was closed before copying it here. It contains synthetic data only:
`Legacy User / legacy@example.test` and `language=zh-CN`.

The persistence test copies this file to the old desktop path, opens it with the
new initializer, saves another record, reopens it, and verifies that a Web
database started by the same account contains independent records.
