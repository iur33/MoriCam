package main

import (
	"bytes"
	"encoding/json"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"moricam.local/app/internal/assets"
)

const viewKey = "test-viewer"
const uiKey = "test-controller"

func relay() http.Handler {
	h, _ := newRelay(addr, viewKey, uiKey, func() {}, func() {})
	return h
}
func call(h http.Handler, method, path, key string, body []byte) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, base+path, bytes.NewReader(body))
	req.Header.Set("X-Mori-Key", key)
	w := httptest.NewRecorder()
	h.ServeHTTP(w, req)
	return w
}

func TestRoleSeparation(t *testing.T) {
	h := relay()
	for _, tc := range []struct{ method, path, token string }{
		{"GET", "/latest", ""}, {"GET", "/latest", uiKey}, {"POST", "/status", viewKey}, {"POST", "/publish", viewKey}, {"POST", "/clear", viewKey}, {"POST", "/exit", viewKey}, {"GET", "/exit", uiKey},
	} {
		if got := call(h, tc.method, tc.path, tc.token, nil); got.Code != 403 {
			t.Errorf("%s %s returned %d", tc.method, tc.path, got.Code)
		}
	}
}

func TestLocalOnly(t *testing.T) {
	for _, field := range []string{"Host", "Origin", "Sec-Fetch-Site"} {
		req := httptest.NewRequest("POST", base+"/status", nil)
		req.Header.Set("X-Mori-Key", uiKey)
		switch field {
		case "Host":
			req.Host = "example.org"
		case "Origin":
			req.Header.Set(field, "https://example.org")
		case "Sec-Fetch-Site":
			req.Header.Set(field, "cross-site")
		}
		w := httptest.NewRecorder()
		relay().ServeHTTP(w, req)
		if w.Code != 403 {
			t.Errorf("%s not rejected", field)
		}
	}
}

func TestFrameLifecycle(t *testing.T) {
	h := relay()
	read := func() *httptest.ResponseRecorder { return call(h, "GET", "/latest", viewKey, nil) }
	if read().Code != 204 {
		t.Fatal("unexpected initial frame")
	}
	var status struct {
		View  string
		Watch bool
	}
	r := call(h, "POST", "/status", uiKey, nil)
	if json.Unmarshal(r.Body.Bytes(), &status) != nil || !status.Watch || status.View != base+"/view.html#"+viewKey {
		t.Fatal("unexpected viewer status")
	}
	if call(h, "POST", "/publish", uiKey, []byte("not a frame")).Code != 400 {
		t.Fatal("bad frame accepted")
	}
	frame := []byte{0xff, 0xd8, 0xff, 0xd9}
	publish := func() {
		if call(h, "POST", "/publish", uiKey, frame).Code != 200 {
			t.Fatal("publish failed")
		}
	}
	publish()
	w := read()
	if !bytes.Equal(frame, w.Body.Bytes()) || w.Header().Get("Cache-Control") != "no-store" || w.Header().Get("X-Frame") != "1" {
		t.Fatal("frame delivery failed")
	}
	call(h, "POST", "/clear", uiKey, nil)
	if read().Code != 204 {
		t.Fatal("cleared frame still visible")
	}
	publish()
	time.Sleep(frameTTL + 10*time.Millisecond)
	if read().Code != 204 {
		t.Fatal("stale frame still visible")
	}
}

func TestPublicFiles(t *testing.T) {
	h := relay()
	for _, path := range []string{"/", "/app.js", "/view.html", "/view.js", "/style.css", "/tracking.js", "/backdrop.js", "/animals.js", "/mark.svg", "/standby.js", "/idle/0.webp", "/idle/1.webp", "/idle/2.webp", "/idle/3.webp"} {
		w := call(h, "GET", path, "", nil)
		if w.Code != 200 || w.Body.Len() == 0 || w.Header().Get("Content-Security-Policy") == "" {
			t.Errorf("missing or unprotected %s", path)
		}
	}
	if call(h, "GET", "/view.key", "", nil).Code != 404 {
		t.Fatal("view.key should never be served")
	}
}

func TestBundledFiles(t *testing.T) {
	// Tests also run before the first download. A partial or unexpected runtime is an error.
	if _, err := fs.Stat(web, "public/vendor"); err != nil {
		t.Skip("prepare runtime with go run ./cmd/assets")
	}
	cache, _ := fs.Sub(web, "public/vendor")
	allowed := map[string]bool{}
	for _, d := range assets.Dependencies {
		if fetchModels && modelFile(d) {
			continue
		}
		if err := d.Verify(cache); err != nil {
			t.Fatal(err)
		}
		for _, f := range d.Files {
			allowed[f.Path] = true
		}
	}
	err := fs.WalkDir(cache, ".", func(name string, e fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if !e.IsDir() && !allowed[name] {
			t.Errorf("unexpected bundled asset %q", name)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
}

func TestStandbySelection(t *testing.T) {
	h := relay()
	for _, pair := range [][2]string{{"2", "2"}, {"9", "2"}, {"1", "1"}} {
		req := httptest.NewRequest("POST", base+"/publish", bytes.NewReader([]byte{0xff, 0xd8, 0xff, 0xd9}))
		req.Header.Set("X-Mori-Key", uiKey)
		req.Header.Set("X-Mori-Pet", pair[0])
		h.ServeHTTP(httptest.NewRecorder(), req)
		w := call(h, "GET", "/latest", viewKey, nil)
		if w.Header().Get("X-Mori-Pet") != pair[1] {
			t.Fatal("unexpected fallback animal")
		}
	}
}
