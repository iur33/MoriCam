package main

import (
	"context"
	"crypto/sha256"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"moricam.local/app/internal/assets"
)

func TestModelCache(t *testing.T) {
	dir := t.TempDir()
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-Mori-Key") != "" {
			t.Error("forwarded credentials")
		}
		fmt.Fprint(w, "verified")
	}))
	defer upstream.Close()
	dep := assets.Dependency{URL: upstream.URL, SHA256: fmt.Sprintf("%x", sha256.Sum256([]byte("other")))}
	ctx := context.Background()
	if _, err := cachedModel(ctx, dir, dep); err == nil {
		t.Fatal("accepted mismatched model")
	}
	if files, _ := os.ReadDir(dir); len(files) > 0 {
		t.Fatal("cached unverified data")
	}
	dep.SHA256 = fmt.Sprintf("%x", sha256.Sum256([]byte("verified")))
	if err := os.WriteFile(filepath.Join(dir, dep.SHA256), []byte("broken"), 0600); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 2; i++ {
		b, err := cachedModel(ctx, dir, dep)
		if err != nil || string(b) != "verified" {
			t.Fatal(err)
		}
		upstream.Close()
	}
}
func TestModelRequiresController(t *testing.T) {
	h, _ := newRelay("localhost", "view", "control", func() {}, func() {})
	req := httptest.NewRequest("GET", "http://localhost/vendor/face.task", nil)
	req.Header.Set("X-Mori-Key", "view")
	w := httptest.NewRecorder()
	h.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("got %d", w.Code)
	}
}
