package main

import (
	"crypto/subtle"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"path/filepath"
	"runtime"
	"sync"
	"time"
)

const frameTTL = 800 * time.Millisecond

// newRelay separates the transient UI token from the read-only OBS token.
// It retains one JPEG in RAM. checkIdle expires old frames and reports inactivity.
func newRelay(addr, viewer, control string, reopen, shutdown func()) (http.Handler, func() bool) {
	return relayWithOutput(addr, viewer, control, reopen, shutdown, &directOutput{helper: bundledHelper()})
}

func relayWithOutput(addr, viewer, control string, reopen, shutdown func(), output *directOutput) (http.Handler, func() bool) {
	base := "http://" + addr
	pub, _ := fs.Sub(web, "public")
	files := http.FileServer(http.FS(pub))
	var mu sync.Mutex
	var frame []byte
	var received, watch time.Time
	last := time.Now()
	var serial uint64
	pet := "0"
	changed := make(chan struct{})
	checkIdle := func() bool {
		mu.Lock()
		idle := time.Since(last) > 40*time.Second
		if time.Since(received) > time.Second {
			frame = nil
		}
		mu.Unlock()
		if idle {
			output.stop()
		}
		return idle
	}
	valid := func(r *http.Request, k string) bool {
		return subtle.ConstantTimeCompare([]byte(r.Header.Get("X-Mori-Key")), []byte(k)) == 1
	}
	fn := func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Cache-Control", "no-store")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Cross-Origin-Resource-Policy", "same-origin")
		h.Set("Permissions-Policy", "microphone=(),camera=(self)")
		h.Set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
		if r.Host != addr || (r.Header.Get("Origin") != "" && r.Header.Get("Origin") != base) || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		switch r.URL.Path {
		case "/vendor/face.task", "/vendor/selfie.tflite":
			if !valid(r, control) || r.Method != http.MethodGet {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(95 * time.Second))
			model, err := modelBytes(r.Context(), filepath.Base(r.URL.Path))
			if err != nil {
				http.Error(w, "Model unavailable", http.StatusServiceUnavailable)
				return
			}
			h.Set("Content-Type", "application/octet-stream")
			w.Write(model)
		case "/reopen":
			if r.Method != "POST" || r.Header.Get("Origin") != "" || r.Header.Get("Sec-Fetch-Site") != "" {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			h.Set("X-Mori", "open")
			go reopen()
		case "/direct/start", "/direct/stop":
			if !valid(r, control) || r.Method != "POST" {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			if output.helper == "" {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			if r.URL.Path == "/direct/start" {
				output.start()
			} else {
				output.stop()
			}
			w.WriteHeader(http.StatusNoContent)
		case "/status", "/publish", "/clear", "/exit":
			if !valid(r, control) || r.Method != "POST" {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			var data []byte
			if r.URL.Path == "/publish" {
				var e error
				data, e = io.ReadAll(http.MaxBytesReader(w, r.Body, 3000000))
				if e != nil || len(data) < 4 || data[0] != 255 || data[1] != 216 {
					w.WriteHeader(http.StatusBadRequest)
					return
				}
			}
			mu.Lock()
			last = time.Now()
			if r.URL.Path != "/status" {
				if choice := r.Header.Get("X-Mori-Pet"); len(choice) == 1 && choice[0] >= '0' && choice[0] <= '3' {
					pet = choice
				}
				frame = data
				output.offer(data, pet)
				received = last
				serial++
				close(changed)
				changed = make(chan struct{})
			}
			direct := output.status()
			watching := time.Since(watch) < 2200*time.Millisecond || direct == "on"
			mu.Unlock()
			if r.URL.Path == "/exit" {
				output.stop()
				go shutdown()
			}
			if r.URL.Path == "/status" {
				h.Set("Content-Type", "application/json")
				fmt.Fprintf(w, `{"view":"%s/view.html#%s","watch":%t,"direct":%q,"platform":%q}`, base, viewer, watching, direct, runtime.GOOS)
			}
		case "/latest":
			// A viewer may only read the latest composited frame. When caught
			// up, wait for the next frame without holding the publisher lock.
			if r.Method != "GET" || !valid(r, viewer) {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			mu.Lock()
			watch = time.Now()
			wait := changed
			shouldWait := r.Header.Get("X-Frame") == fmt.Sprint(serial)
			mu.Unlock()
			if shouldWait {
				select {
				case <-wait:
				case <-time.After(500 * time.Millisecond):
				case <-r.Context().Done():
					return
				}
			}
			mu.Lock()
			b := frame
			n := serial
			animal := pet
			age := time.Since(received)
			mu.Unlock()
			h.Set("X-Frame", fmt.Sprint(n))
			h.Set("X-Mori-Pet", animal)
			if b == nil || age > frameTTL {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			h.Set("Content-Type", "image/jpeg")
			w.Write(b)
		default:
			if r.Method != http.MethodGet && r.Method != http.MethodHead {
				w.WriteHeader(http.StatusMethodNotAllowed)
				return
			}
			if r.URL.Path != "/" && len(r.URL.Path) > 1 && r.URL.Path[len(r.URL.Path)-1] == '/' {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			if filepath.Ext(r.URL.Path) == ".mjs" || filepath.Ext(r.URL.Path) == ".js" {
				h.Set("Content-Type", "text/javascript; charset=utf-8")
			}
			if filepath.Ext(r.URL.Path) == ".wasm" {
				h.Set("Content-Type", "application/wasm")
			}
			files.ServeHTTP(w, r)
		}
	}

	return http.HandlerFunc(fn), checkIdle
}
