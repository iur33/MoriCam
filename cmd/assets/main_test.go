package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"fmt"
	"testing"

	"moricam.local/app/internal/assets"
)

func digest(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }

func TestPinnedArchive(t *testing.T) {
	var buf bytes.Buffer
	gz := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gz)
	content := []byte("example")
	for _, name := range []string{"package/ui.js", "package/ignored.js"} {
		if err := tw.WriteHeader(&tar.Header{Name: name, Size: int64(len(content)), Mode: 0644}); err != nil {
			t.Fatal(err)
		}
		if _, err := tw.Write(content); err != nil {
			t.Fatal(err)
		}
	}
	if err := tw.Close(); err != nil {
		t.Fatal(err)
	}
	if err := gz.Close(); err != nil {
		t.Fatal(err)
	}
	src := buf.Bytes()
	d := assets.Dependency{SHA256: digest(src), Files: []assets.File{{Path: "app.js", Member: "package/ui.js", SHA256: digest(content)}}}
	files, err := unpack(d, src)
	if err != nil || len(files) != 1 || !bytes.Equal(files["app.js"], content) {
		t.Fatal("wrong extraction", err)
	}
	if _, err := unpack(d, append(src, 0)); err == nil {
		t.Fatal("archive hash ignored")
	}
	d.Files[0].SHA256 = digest([]byte("other"))
	if _, err := unpack(d, src); err == nil {
		t.Fatal("member hash ignored")
	}
}
