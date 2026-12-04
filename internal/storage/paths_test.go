package storage_test

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"go.uber.org/zap"
	"myapp2/internal/config"
	"myapp2/internal/database"
	"myapp2/internal/logger"
	"myapp2/internal/storage"
)

func isolatedConfig(t *testing.T) string {
	t.Helper()
	root := t.TempDir()
	switch runtime.GOOS {
	case "linux":
		t.Setenv("XDG_CONFIG_HOME", root)
	case "windows":
		t.Setenv("AppData", root)
	default:
		t.Skip("default-directory fixture requires XDG_CONFIG_HOME or AppData")
	}
	t.Setenv("TELETOOL_DATA_DIR", "")
	return root
}

func TestDefaultDirectoriesAndWebOverride(t *testing.T) {
	base := isolatedConfig(t)
	desktop, err := storage.Resolve(false)
	if err != nil {
		t.Fatal(err)
	}
	web, err := storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	if desktop.Root != filepath.Join(base, "MyApp2") || desktop.DatabaseFile != filepath.Join(base, "MyApp2", "data", "app_data.db") {
		t.Fatalf("desktop layout changed: %+v", desktop)
	}
	if web.Root != filepath.Join(base, "MyApp2-server") || web.DatabaseFile == desktop.DatabaseFile {
		t.Fatalf("Web data is not independent: %+v", web)
	}
	override := filepath.Join(t.TempDir(), "persistent")
	t.Setenv("TELETOOL_DATA_DIR", override)
	web, err = storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	if web.Root != override {
		t.Fatalf("override ignored: %+v", web)
	}
	again, err := storage.Resolve(false)
	if err != nil {
		t.Fatal(err)
	}
	if again != desktop {
		t.Fatal("Web override changed desktop paths")
	}
}

func TestServicesUseSelectedRoot(t *testing.T) {
	t.Setenv("TELETOOL_DATA_DIR", t.TempDir())
	p, err := storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	log := zap.NewNop().Sugar()
	if err := config.InitConfig(log, p); err != nil {
		t.Fatal(err)
	}
	if config.GetConfigDir() != p.Root {
		t.Fatal("configuration uses a different root")
	}
	if err := logger.InitLogger(false, p); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = zap.L().Sync(); zap.ReplaceGlobals(zap.NewNop()) })
	db, err := database.InitDB(p, log)
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	defer sqlDB.Close()
	for _, path := range []string{p.ConfigFile, p.LogFile, p.DatabaseFile, p.FilesDir} {
		if _, err := os.Stat(path); err != nil {
			t.Fatalf("expected %s: %v", path, err)
		}
	}
}

func TestUnwritablePathsFailWithoutFallback(t *testing.T) {
	for _, target := range []string{"root", "data", "logs", "files", "config.yaml", "data/app_data.db", "logs/app.log"} {
		t.Run(target, func(t *testing.T) {
			root := t.TempDir()
			t.Setenv("TELETOOL_DATA_DIR", root)
			p, err := storage.Resolve(true)
			if err != nil {
				t.Fatal(err)
			}
			path := filepath.Join(root, target)
			mode := os.FileMode(0500)
			if target == "root" {
				path = root
			}
			if strings.Contains(target, ".") {
				mode = 0400
				if err := os.WriteFile(path, []byte("existing"), 0600); err != nil {
					t.Fatal(err)
				}
			}
			if err := os.Chmod(path, mode); err != nil {
				t.Fatal(err)
			}
			t.Cleanup(func() { _ = os.Chmod(path, 0700) })
			_, err = storage.Resolve(true)
			if err == nil || !strings.Contains(err.Error(), path) {
				t.Fatalf("expected error naming %s; got %v (root %s)", path, err, p.Root)
			}
		})
	}
}
