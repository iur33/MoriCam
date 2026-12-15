// MoriCam runs a private, loopback-only camera compositor and a separate read-only OBS view.
package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"

	"moricam.local/app/internal/assets"
)

//go:embed public
var web embed.FS

const addr = "127.0.0.1:17643"
const base = "http://" + addr

func secret() string {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

func key() string {
	root, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}
	dir := filepath.Join(root, "MoriCam")
	if err = os.MkdirAll(dir, 0700); err != nil {
		panic(err)
	}
	path := filepath.Join(dir, "view.key")
	if raw, e := os.ReadFile(path); e == nil && len(raw) == 48 {
		if _, e = hex.DecodeString(string(raw)); e == nil {
			return string(raw)
		}
	}
	k := secret()
	if err = os.WriteFile(path, []byte(k), 0600); err != nil {
		panic(err)
	}
	return k
}

func openApp(url string) {
	if openWindow(url) {
		return
	}
	var c *exec.Cmd
	if runtime.GOOS == "darwin" {
		c = exec.Command("open", "-a", "Google Chrome", url)
	} else {
		c = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
	}
	if err := c.Run(); err != nil && runtime.GOOS == "darwin" {
		exec.Command("open", url).Run()
	}
}

func main() {
	// Fail before opening a camera window if a build skipped asset preparation.
	cache, err := fs.Sub(web, "public/vendor")
	if err != nil {
		panic(err)
	}
	for _, dep := range assets.Dependencies {
		if err := dep.Verify(cache); err != nil {
			fmt.Fprintln(os.Stderr, "Missing or invalid bundled files. Run go run ./cmd/assets and rebuild.", err)
			os.Exit(1)
		}
	}
	ln, err := net.Listen("tcp4", addr)
	if err != nil {
		client := &http.Client{Timeout: 2 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
		if resp, e := client.Post(base+"/reopen", "text/plain", nil); e == nil {
			resp.Body.Close()
			if resp.Header.Get("X-Mori") == "open" {
				return
			}
		}
		fmt.Println("MoriCam 启动失败，端口 17643 被占用", err)
		return
	}
	viewer, control := key(), secret()
	url := base + "/#" + control
	srv := &http.Server{ReadHeaderTimeout: 4 * time.Second, ReadTimeout: 6 * time.Second, WriteTimeout: 10 * time.Second, IdleTimeout: 20 * time.Second}
	closeServer := func() { srv.Close() }
	handler, idle := newRelay(addr, viewer, control, func() { openApp(url) }, func() { time.Sleep(200 * time.Millisecond); closeServer() })
	srv.Handler = handler
	go func() {
		ticker := time.NewTicker(5 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			if idle() {
				closeServer()
				return
			}
		}
	}()
	go openApp(url)
	fmt.Println("MoriCam · 仅在本机运行。关闭页面后服务会自动退出。")
	if err = srv.Serve(ln); err != http.ErrServerClosed {
		fmt.Fprintln(os.Stderr, err)
	}
}
