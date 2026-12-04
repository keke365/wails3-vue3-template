package webapp

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"myapp2/internal/service"
)

// Assets adds deployment metadata and a browser-owned download to shared assets.
func Assets(next http.Handler, users *service.UserService, desktop, notifications bool) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/teletool/environment.js":
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store")
			fmt.Fprintf(w, "window.teletool = {desktop:%t, notifications:%t};", desktop, notifications)
		case "/api/exports/users":
			if desktop {
				http.NotFound(w, r)
				return
			}
			if r.Method != http.MethodGet {
				w.Header().Set("Allow", "GET")
				http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
				return
			}
			data, err := users.ExportJSON(r.Context())
			if err != nil {
				http.Error(w, "export failed", http.StatusInternalServerError)
				return
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.Header().Set("Content-Disposition", `attachment; filename="users_export.json"`)
			w.Header().Set("Cache-Control", "no-store")
			w.Header().Set("X-Content-Type-Options", "nosniff")
			_, _ = w.Write(data)
		default:
			next.ServeHTTP(w, r)
		}
	})
}

// RuntimeGuard rejects native controls before Wails dispatch, including direct HTTP calls.
func RuntimeGuard(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/wails/runtime" {
			next.ServeHTTP(w, r)
			return
		}
		if r.Method != http.MethodPost {
			w.Header().Set("Allow", "POST")
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		// Do not allow unvalidated fragments to be assembled behind this boundary.
		if r.Header.Get("x-wails-chunk-id") != "" {
			http.Error(w, "fragmented runtime requests are not supported", http.StatusRequestEntityTooLarge)
			return
		}
		data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1024*1024))
		if err != nil {
			http.Error(w, "request too large", http.StatusRequestEntityTooLarge)
			return
		}
		var call struct {
			Object *int `json:"object"`
			Method *int `json:"method"`
		}
		if json.Unmarshal(data, &call) != nil || call.Object == nil || call.Method == nil {
			http.Error(w, "invalid runtime request", http.StatusBadRequest)
			return
		}
		object, method := *call.Object, *call.Method
		// Business bindings, events, cancellation, and read-only bootstrap metadata.
		allowed := (object == 0 && method == 0) || object == 3 || (object == 10 && method == 0) || (object == 8 && (method == 1 || method == 2))
		if !allowed {
			http.Error(w, "desktop operation unavailable in Web mode", http.StatusForbidden)
			return
		}
		r.Body = io.NopCloser(bytes.NewReader(data))
		next.ServeHTTP(w, r)
	})
}
