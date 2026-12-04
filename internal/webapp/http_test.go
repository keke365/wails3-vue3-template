package webapp

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"go.uber.org/zap"
	"myapp2/internal/database"
	"myapp2/internal/domain"
	"myapp2/internal/repository"
	"myapp2/internal/service"
	"myapp2/internal/storage"
)

func TestRuntimeBoundary(t *testing.T) {
	handler := RuntimeGuard(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusNoContent) }))
	for _, object := range []int{1, 2, 4, 5, 6, 7, 9, 11, 12, -1, 999} {
		t.Run(fmt.Sprint(object), func(t *testing.T) {
			r := httptest.NewRequest("POST", "/wails/runtime", strings.NewReader(fmt.Sprintf(`{"object":%d,"method":0}`, object)))
			w := httptest.NewRecorder()
			handler.ServeHTTP(w, r)
			if w.Code != http.StatusForbidden {
				t.Fatalf("desktop object %d allowed: %d", object, w.Code)
			}
		})
	}
	for _, body := range []string{`{"object":0,"method":0}`, `{"object":3,"method":0}`, `{"object":10,"method":0}`, `{"object":8,"method":1}`, `{"object":8,"method":2}`} {
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, httptest.NewRequest("POST", "/wails/runtime", strings.NewReader(body)))
		if w.Code != http.StatusNoContent {
			t.Fatalf("valid runtime rejected: %s (%d)", body, w.Code)
		}
	}
	for _, tc := range []struct {
		method, path, body, chunk string
		status                    int
	}{
		{"GET", "/wails/runtime?object=2&method=0", "", "", 405},
		{"POST", "/wails/runtime?object=2&method=0", "", "", 400},
		{"POST", "/wails/runtime", `{"object":2,"method":0}`, "fragment", 413},
		{"POST", "/wails/runtime", `{"object":8,"method":0}`, "", 403},
		{"POST", "/wails/runtime", `{`, "", 400},
		{"POST", "/wails/runtime", strings.Repeat("x", 1024*1024+1), "", 413},
	} {
		r := httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body))
		r.Header.Set("x-wails-chunk-id", tc.chunk)
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		if w.Code != tc.status {
			t.Fatalf("%s %s: got %d, want %d", tc.method, tc.path, w.Code, tc.status)
		}
	}
}

func TestBrowserAndDesktopExportMatch(t *testing.T) {
	t.Setenv("TELETOOL_DATA_DIR", t.TempDir())
	paths, err := storage.Resolve(true)
	if err != nil {
		t.Fatal(err)
	}
	log := zap.NewNop().Sugar()
	db, err := database.InitDB(paths, log)
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	defer sqlDB.Close()
	users := service.NewUserService(repository.NewSqliteUserRepository(db, log), log)
	_, err = users.RegisterUser(context.Background(), domain.UserRegisterRequest{Name: "Export User", Email: "export@example.test"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), "native-export.json")
	if err := users.ExportToJSON(context.Background(), path); err != nil {
		t.Fatal(err)
	}
	expected, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	for _, host := range []string{"http://192.0.2.10:8080", "https://teletool.example.test"} {
		w := httptest.NewRecorder()
		Assets(http.NotFoundHandler(), users, false, false).ServeHTTP(w, httptest.NewRequest("GET", host+"/api/exports/users", nil))
		if w.Code != 200 || w.Body.String() != string(expected) || w.Header().Get("Content-Disposition") != `attachment; filename="users_export.json"` {
			t.Fatalf("incorrect browser export: %d %s %s", w.Code, w.Header(), w.Body.String())
		}
	}
}
