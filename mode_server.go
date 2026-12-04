//go:build server

package main

import (
	"github.com/wailsapp/wails/v3/pkg/application"
	"log"
	"myapp2/internal/domain"
	"myapp2/internal/service"
	"myapp2/internal/webapp"
)

const isServer = true

func runApplication(options application.Options, users *service.UserService, logger domain.Logger) error {
	server, err := webapp.ServerOptions()
	if err != nil {
		return err
	}
	options.Server = server
	options.Assets.Handler = webapp.Assets(options.Assets.Handler, users, false, false)
	options.Assets.Middleware = webapp.RuntimeGuard
	log.Printf("TeleTool HTTP listening on %s:%d (anonymous read/write)", server.Host, server.Port)
	return application.New(options).Run()
}
