// Command assets fetches the verified subset of the official release archives.
// It never executes package scripts or trusts paths supplied by an archive.
package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"flag"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"moricam.local/app/internal/assets"
)

const dir = "public/vendor"
const maxDownload = 32 << 20

func unpack(d assets.Dependency, b []byte) (map[string][]byte, error) {
	if err := assets.Check(b, d.SHA256); err != nil {
		return nil, err
	}
	out := make(map[string][]byte)
	if len(d.Files) == 1 && d.Files[0].Member == "" {
		out[d.Files[0].Path] = b
	} else {
		z, err := gzip.NewReader(bytes.NewReader(b))
		if err != nil {
			return nil, err
		}
		defer z.Close()
		t := tar.NewReader(z)
		for {
			h, err := t.Next()
			if err == io.EOF {
				break
			}
			if err != nil {
				return nil, err
			}
			for _, f := range d.Files {
				if h.Name != f.Member {
					continue
				}
				if h.Typeflag != tar.TypeReg || h.Size > maxDownload || out[f.Path] != nil {
					return nil, fmt.Errorf("invalid member %s", h.Name)
				}
				data, err := io.ReadAll(t)
				if err != nil {
					return nil, err
				}
				out[f.Path] = data
			}
		}
	}
	for _, f := range d.Files {
		if err := assets.Check(out[f.Path], f.SHA256); err != nil {
			return nil, fmt.Errorf("%s: %w", f.Path, err)
		}
	}
	return out, nil
}

func install(d assets.Dependency) error {
	client := http.Client{Timeout: 90 * time.Second}
	resp, err := client.Get(d.URL)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s: %s", d.URL, resp.Status)
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, maxDownload+1))
	if err != nil {
		return err
	}
	files, err := unpack(d, b)
	if err != nil {
		return fmt.Errorf("%s: %w", d.URL, err)
	}
	for path, data := range files {
		dest := filepath.Join(dir, filepath.FromSlash(path))
		if err := os.MkdirAll(filepath.Dir(dest), 0755); err != nil {
			return err
		}
		tmp, err := os.CreateTemp(filepath.Dir(dest), ".mori-*")
		if err != nil {
			return err
		}
		name := tmp.Name()
		if _, err := tmp.Write(data); err != nil {
			tmp.Close()
			os.Remove(name)
			return err
		}
		if err := tmp.Close(); err != nil {
			os.Remove(name)
			return err
		}
		if err := os.Rename(name, dest); err != nil {
			os.Remove(name)
			return err
		}
	}
	return d.Verify(os.DirFS(dir))
}
func main() {
	check := flag.Bool("check", false, "verify cached files without using the network")
	flag.Parse()
	log.SetFlags(0)
	if _, err := os.Stat("public/index.html"); err != nil {
		log.Fatal("Run this command from the MoriCam repository root")
	}
	for _, d := range assets.Dependencies {
		if err := d.Verify(os.DirFS(dir)); err != nil {
			if *check {
				log.Fatal(err)
			}
			log.Print("Fetching ", d.URL)
			if err = install(d); err != nil {
				log.Fatal(err)
			}
		}
		log.Print("Verified ", d.URL)
	}
}
