package webapp

import (
	"fmt"
	"net/url"
	"os"
	"strconv"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// ServerOptions deliberately leaves TLS unset; the reverse proxy terminates TLS.
func ServerOptions() (application.ServerOptions, error) {
	opts := application.ServerOptions{Host: "127.0.0.1", Port: 8080}
	if host := os.Getenv("WAILS_SERVER_HOST"); host != "" {
		opts.Host = host
	}
	if raw := os.Getenv("WAILS_SERVER_PORT"); raw != "" {
		port, err := strconv.Atoi(raw)
		if err != nil || port < 1 || port > 65535 {
			return opts, fmt.Errorf("invalid WAILS_SERVER_PORT %q: expected 1..65535", raw)
		}
		opts.Port = port
	}
	if origin := os.Getenv("TELETOOL_PUBLIC_ORIGIN"); origin != "" {
		u, err := url.Parse(origin)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" {
			return opts, fmt.Errorf("invalid TELETOOL_PUBLIC_ORIGIN %q: expected http(s)://host[:port] without a path", origin)
		}
		opts.WebSocketOriginPatterns = []string{origin}
	}
	return opts, nil
}
