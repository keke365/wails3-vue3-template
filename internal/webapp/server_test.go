package webapp

import "testing"

func TestServerOptions(t *testing.T) {
	t.Setenv("WAILS_SERVER_HOST", "")
	t.Setenv("WAILS_SERVER_PORT", "")
	t.Setenv("TELETOOL_PUBLIC_ORIGIN", "")
	opts, err := ServerOptions()
	if err != nil || opts.Host != "127.0.0.1" || opts.Port != 8080 || opts.TLS != nil {
		t.Fatalf("invalid defaults: %+v %v", opts, err)
	}
	t.Setenv("WAILS_SERVER_HOST", "192.0.2.1")
	t.Setenv("WAILS_SERVER_PORT", "18080")
	t.Setenv("TELETOOL_PUBLIC_ORIGIN", "https://teletool.example.test")
	opts, err = ServerOptions()
	if err != nil || opts.Host != "192.0.2.1" || opts.Port != 18080 || len(opts.WebSocketOriginPatterns) != 1 || opts.TLS != nil {
		t.Fatalf("invalid overrides: %+v %v", opts, err)
	}
	for _, port := range []string{"0", "65536", "wrong", "-1"} {
		t.Setenv("WAILS_SERVER_PORT", port)
		if _, err := ServerOptions(); err == nil {
			t.Fatalf("accepted port %q", port)
		}
	}
	t.Setenv("WAILS_SERVER_PORT", "8080")
	for _, origin := range []string{"example.test", "https://user:pass@example.test", "https://example.test/path", "https://example.test?x=1"} {
		t.Setenv("TELETOOL_PUBLIC_ORIGIN", origin)
		if _, err := ServerOptions(); err == nil {
			t.Fatalf("accepted origin %q", origin)
		}
	}
}
