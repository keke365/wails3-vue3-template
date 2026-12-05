unexport GOROOT
export GOTOOLCHAIN := go1.27.4

WAILS := go run github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
MODE ?= desktop

.PHONY: dev dev-web build run test

dev:
	$(WAILS) task dev

dev-web:
	$(WAILS) task dev:web

build:
	$(WAILS) task build:all

run:
ifeq ($(MODE),desktop)
	$(WAILS) task run
else ifeq ($(MODE),web)
	$(WAILS) task run:server
else
	$(error MODE must be desktop or web)
endif

test:
	go test -tags server ./internal/...
	cd frontend && corepack pnpm type-check
	cd frontend && corepack pnpm test:unit
