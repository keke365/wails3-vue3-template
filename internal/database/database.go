package database

import (
	"fmt"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"myapp2/internal/domain"
	"myapp2/internal/storage"
)

// InitDB 初始化本地 SQLite 数据库连接并自动迁移结构体
// 返回 GORM DB 对象供各 Repository 层直接使用
func InitDB(paths storage.Paths, log domain.Logger) (*gorm.DB, error) {
	dbPath := paths.DatabaseFile
	log.Infof("正在连接本地 SQLite 数据库: %s", dbPath)

	// 配置 GORM：将 Gorm 自身的日志级别设为 Warn，避免污染你的业务日志
	db, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	})
	if err != nil {
		return nil, fmt.Errorf("open database %q: %w", dbPath, err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		return nil, err
	}
	// One SQLite connection serializes writes from concurrent browser sessions.
	sqlDB.SetMaxOpenConns(1)

	// 执行自动迁移（Auto Migrate）
	// Gorm 会自动对比目前的 domain.User, domain.Setting 结构体，如果没有表就建表，缺字段就加字段
	err = db.AutoMigrate(&domain.User{}, &domain.Setting{})
	if err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("migrate database %q: %w", dbPath, err)
	}

	log.Info("数据库表结构迁移与加载成功！")
	return db, nil
}
