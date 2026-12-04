//go:build !server

package main

import (
	"fmt"
	"runtime"
	"runtime/debug"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/services/notifications"
	"myapp2/internal/binding"
	"myapp2/internal/buildinfo"
	"myapp2/internal/config"
	"myapp2/internal/domain"
	"myapp2/internal/manager"
	"myapp2/internal/service"
	"myapp2/internal/webapp"
)

const isServer = false

func runApplication(options application.Options, users *service.UserService, log domain.Logger) (err error) {
	defer func() {
		if r := recover(); r != nil {
			log.Errorf("Fatal panic: %v\n%s", r, debug.Stack())
			if app := application.Get(); app != nil {
				app.Dialog.Error().SetTitle("App Critical Crash").SetMessage(fmt.Sprint(r)).Show()
			}
			err = fmt.Errorf("desktop panic: %v", r)
		}
	}()
	options.Services = append(options.Services, application.NewService(binding.NewSystemBinding(appName)))
	notificationsEnabled := !(buildinfo.IsDevMode() && runtime.GOOS == "darwin")
	if notificationsEnabled {
		notifier := notifications.New()
		options.Services = append(options.Services,
			application.NewService(binding.NewNotificationBinding(notifier, log)),
			application.NewService(notifier),
		)
	}
	options.Assets.Handler = webapp.Assets(options.Assets.Handler, users, true, notificationsEnabled)
	options.Mac.ApplicationShouldTerminateAfterLastWindowClosed = true
	options.SingleInstance = &application.SingleInstanceOptions{
		UniqueID: "com.myapp2.app",
		OnSecondInstanceLaunch: func(data application.SecondInstanceData) {
			if win, ok := application.Get().Window.GetByName("main"); ok {
				win.Show()
				win.UnMinimise()
				win.Focus()
			}
		},
	}
	app := application.New(options)
	app.RegisterService(application.NewService(binding.NewScreenService(app)))
	cfg := config.Cfg.Window
	windows := manager.NewWindowManager(app, log, cfg.Width, cfg.Height, cfg.Title)
	windows.CreateMainWindow()
	windows.SetupSystemTray()
	return app.Run()
}
