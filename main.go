package main

import (
	"embed"
	"fmt"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
	"go.uber.org/zap"
	"myapp2/internal/binding"
	"myapp2/internal/buildinfo"
	"myapp2/internal/config"
	"myapp2/internal/database"
	"myapp2/internal/logger"
	"myapp2/internal/repository"
	"myapp2/internal/service"
	"myapp2/internal/storage"
)

//go:embed all:frontend/dist
var assets embed.FS

const appName = "MyApp2"

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

// Both targets assemble the same business services over their own host storage.
func run() error {
	paths, err := storage.Resolve(isServer)
	if err != nil {
		return err
	}
	log.Printf("TeleTool data directory: %s (server=%v)", paths.Root, isServer)
	if err := config.InitConfig(zap.S(), paths); err != nil {
		return err
	}
	if err := logger.InitLogger(buildinfo.IsDevMode(), paths); err != nil {
		return err
	}
	defer zap.L().Sync()
	appLogger := zap.S()
	appLogger.Infof("应用环境: isDev=%v, version=%s", buildinfo.IsDevMode(), buildinfo.Version)
	db, err := database.InitDB(paths, appLogger)
	if err != nil {
		return err
	}
	sqlDB, err := db.DB()
	if err != nil {
		return err
	}
	defer sqlDB.Close()
	userSvc := service.NewUserService(repository.NewSqliteUserRepository(db, appLogger), appLogger)
	settingSvc := service.NewSettingService(repository.NewSqliteSettingRepository(db, appLogger), appLogger)
	options := application.Options{
		Name:        config.Cfg.App.Name,
		Description: "TeleTool",
		Services: []application.Service{
			application.NewService(binding.NewUserBinding(userSvc)),
			application.NewService(binding.NewSettingBinding(settingSvc)),
		},
		Assets: application.AssetOptions{Handler: application.AssetFileServerFS(assets)},
	}
	// Native platforms may terminate without returning from Run.
	options.OnShutdown = func() { _ = sqlDB.Close(); _ = zap.L().Sync() }
	if err := runApplication(options, userSvc, appLogger); err != nil {
		return fmt.Errorf("run TeleTool: %w", err)
	}
	return nil
}
