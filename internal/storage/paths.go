// Package storage resolves the host-owned files once, before services start.
package storage

import (
	"fmt"
	"os"
	"path/filepath"
)

type Paths struct {
	Root         string
	ConfigFile   string
	DataDir      string
	DatabaseFile string
	FilesDir     string
	LogFile      string
}

// Resolve preserves the desktop layout. TELETOOL_DATA_DIR applies only to Web.
func Resolve(server bool) (Paths, error) {
	root := ""
	if server {
		root = os.Getenv("TELETOOL_DATA_DIR")
	}
	if root == "" {
		configDir, err := os.UserConfigDir()
		if err != nil {
			return Paths{}, fmt.Errorf("resolve user configuration directory: %w", err)
		}
		name := "MyApp2"
		if server {
			name += "-server"
		}
		root = filepath.Join(configDir, name)
	}
	root, err := filepath.Abs(root)
	if err != nil {
		return Paths{}, fmt.Errorf("resolve data directory %q: %w", root, err)
	}
	p := Paths{
		Root:         root,
		ConfigFile:   filepath.Join(root, "config.yaml"),
		DataDir:      filepath.Join(root, "data"),
		DatabaseFile: filepath.Join(root, "data", "app_data.db"),
		FilesDir:     filepath.Join(root, "files"),
		LogFile:      filepath.Join(root, "logs", "app.log"),
	}
	for _, dir := range []string{p.Root, p.DataDir, p.FilesDir, filepath.Dir(p.LogFile)} {
		if err := os.MkdirAll(dir, 0700); err != nil {
			return Paths{}, fmt.Errorf("prepare data directory %q: %w", dir, err)
		}
		probe, err := os.CreateTemp(dir, ".teletool-write-*")
		if err != nil {
			return Paths{}, fmt.Errorf("data directory %q is not writable: %w", dir, err)
		}
		name := probe.Name()
		closeErr := probe.Close()
		removeErr := os.Remove(name)
		if closeErr != nil {
			return Paths{}, fmt.Errorf("close write probe in %q: %w", dir, closeErr)
		}
		if removeErr != nil {
			return Paths{}, fmt.Errorf("remove write probe in %q: %w", dir, removeErr)
		}
	}
	// Check existing files too: a writable directory can contain read-only files.
	for _, path := range []string{p.ConfigFile, p.DatabaseFile, p.LogFile} {
		f, err := os.OpenFile(path, os.O_RDWR, 0)
		if os.IsNotExist(err) {
			continue
		}
		if err != nil {
			return Paths{}, fmt.Errorf("data file %q is not writable: %w", path, err)
		}
		if err := f.Close(); err != nil {
			return Paths{}, fmt.Errorf("close data file %q: %w", path, err)
		}
	}
	return p, nil
}
