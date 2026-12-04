package storage_test

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"go.uber.org/zap"
	"myapp2/internal/config"
	"myapp2/internal/database"
	"myapp2/internal/domain"
	"myapp2/internal/repository"
	"myapp2/internal/service"
	"myapp2/internal/storage"
)

func openUsers(t *testing.T, paths storage.Paths) (*service.UserService, func()) {
	t.Helper()
	log := zap.NewNop().Sugar()
	if err := config.InitConfig(log, paths); err != nil {
		t.Fatal(err)
	}
	db, err := database.InitDB(paths, log)
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	closeDB := func() {
		if err := sqlDB.Close(); err != nil {
			t.Fatal(err)
		}
	}
	return service.NewUserService(repository.NewSqliteUserRepository(db, log), log), closeDB
}

func assertEmails(t *testing.T, svc *service.UserService, expected ...string) {
	t.Helper()
	users, err := svc.GetAllUsers(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if len(users) != len(expected) {
		t.Fatalf("got %d users, want %d: %+v", len(users), len(expected), users)
	}
	got := make(map[string]bool)
	for _, user := range users {
		got[user.Email] = true
	}
	for _, email := range expected {
		if !got[email] {
			t.Fatalf("missing %s in %v", email, got)
		}
	}
}

func TestLegacyDesktopRestartAndIndependentWeb(t *testing.T) {
	isolatedConfig(t)
	desktop, err := storage.Resolve(false)
	if err != nil {
		t.Fatal(err)
	}
	legacy, err := os.ReadFile("testdata/legacy.db")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(desktop.DatabaseFile, legacy, 0600); err != nil {
		t.Fatal(err)
	}
	// Startup uses only the copied desktop files, repositories and SQLite.
	desktopUsers, closeDesktop := openUsers(t, desktop)
	assertEmails(t, desktopUsers, "legacy@example.test")
	_, err = desktopUsers.RegisterUser(context.Background(), domain.UserRegisterRequest{Name: "Desktop User", Email: "desktop@example.test"})
	if err != nil {
		t.Fatal(err)
	}
	closeDesktop()
	desktopUsers, closeDesktop = openUsers(t, desktop)
	defer closeDesktop()
	assertEmails(t, desktopUsers, "legacy@example.test", "desktop@example.test")

	web, err := storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	webUsers, closeWeb := openUsers(t, web)
	assertEmails(t, webUsers)
	_, err = webUsers.RegisterUser(context.Background(), domain.UserRegisterRequest{Name: "Web User", Email: "web@example.test"})
	if err != nil {
		t.Fatal(err)
	}
	closeWeb()
	webUsers, closeWeb = openUsers(t, web)
	defer closeWeb()
	assertEmails(t, webUsers, "web@example.test")
	assertEmails(t, desktopUsers, "legacy@example.test", "desktop@example.test")
}

func TestStoppedDirectoryBackupAndRestore(t *testing.T) {
	root := filepath.Join(t.TempDir(), "persistent")
	t.Setenv("TELETOOL_DATA_DIR", root)
	p, err := storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	users, closeDB := openUsers(t, p)
	_, err = users.RegisterUser(context.Background(), domain.UserRegisterRequest{Name: "Backup User", Email: "backup@example.test"})
	if err != nil {
		t.Fatal(err)
	}
	closeDB()
	if err := os.WriteFile(filepath.Join(p.FilesDir, "record.txt"), []byte("business file"), 0600); err != nil {
		t.Fatal(err)
	}
	backup := filepath.Join(t.TempDir(), "backup")
	if err := os.CopyFS(backup, os.DirFS(root)); err != nil {
		t.Fatal(err)
	}
	users, closeDB = openUsers(t, p)
	_, err = users.RegisterUser(context.Background(), domain.UserRegisterRequest{Name: "Later User", Email: "later@example.test"})
	if err != nil {
		t.Fatal(err)
	}
	closeDB()
	if err := os.RemoveAll(root); err != nil {
		t.Fatal(err)
	}
	if err := os.CopyFS(root, os.DirFS(backup)); err != nil {
		t.Fatal(err)
	}
	p, err = storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	users, closeDB = openUsers(t, p)
	defer closeDB()
	assertEmails(t, users, "backup@example.test")
	data, err := os.ReadFile(filepath.Join(p.FilesDir, "record.txt"))
	if err != nil || string(data) != "business file" {
		t.Fatalf("business file was not restored: %q, %v", data, err)
	}
}
