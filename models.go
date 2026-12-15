package main

import (
	"context"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"

	"moricam.local/app/internal/assets"
)

var modelLock sync.Mutex

func modelFile(dep assets.Dependency) bool {
	return len(dep.Files) == 1 && dep.Files[0].Member == ""
}

func modelBytes(ctx context.Context, name string) ([]byte, error) {
	for _, dep := range assets.Dependencies {
		if !modelFile(dep) || dep.Files[0].Path != name {
			continue
		}
		if data, err := web.ReadFile("public/vendor/" + name); err == nil {
			return data, assets.Check(data, dep.SHA256)
		}
		root, err := os.UserCacheDir()
		if err != nil {
			return nil, err
		}
		modelLock.Lock()
		defer modelLock.Unlock()
		return cachedModel(ctx, filepath.Join(root, "MoriCam", "Models"), dep)
	}
	return nil, fs.ErrNotExist
}

// Only fixed upstream URLs and verified model bytes are used. Never forward
// headers, keys, frame data, or any other input from the controller.
func cachedModel(ctx context.Context, dir string, dep assets.Dependency) ([]byte, error) {
	const limit = 8 << 20
	path := filepath.Join(dir, dep.SHA256)
	if b, err := os.ReadFile(path); err == nil && assets.Check(b, dep.SHA256) == nil {
		return b, nil
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, dep.URL, nil)
	if err != nil {
		return nil, err
	}
	client := http.Client{Timeout: 40 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("model download: %s", resp.Status)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
	if err != nil {
		return nil, err
	}
	if err = assets.Check(data, dep.SHA256); err != nil {
		return nil, err
	}
	if err = os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	tmp, err := os.CreateTemp(dir, "download-*")
	if err != nil {
		return nil, err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(data)
	closeErr := tmp.Close()
	if err != nil {
		return nil, err
	}
	if closeErr != nil {
		return nil, closeErr
	}
	return data, os.Rename(tmp.Name(), path)
}
