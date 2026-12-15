package main

import (
	"bufio"
	"context"
	"encoding/binary"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"
)

const directTimeout = 600 * time.Millisecond

// Bare binaries (including go run) retain the OBS browser-source flow.
func bundledHelper() string {
	if runtime.GOOS == "windows" {
		exe, err := os.Executable()
		if err != nil {
			return ""
		}
		dir := filepath.Dir(exe)
		if !strings.EqualFold(filepath.Base(dir), "bin") {
			return ""
		}
		path := filepath.Join(dir, "MoriCamOutput.exe")
		if info, err := os.Stat(path); err == nil && info.Mode().IsRegular() {
			return path
		}
		return ""
	}
	if runtime.GOOS != "darwin" {
		return ""
	}
	exe, err := os.Executable()
	dir := filepath.Dir(exe)
	if err != nil || filepath.Base(dir) != "MacOS" || filepath.Base(filepath.Dir(dir)) != "Contents" {
		return ""
	}
	path := filepath.Join(dir, "MoriCamOutput")
	if info, err := os.Stat(path); err != nil || !info.Mode().IsRegular() || info.Mode()&0111 == 0 {
		return ""
	}
	return path
}

type packet struct {
	data []byte
	pet  string
	at   time.Time
}

// A blocked output must never stall the browser or build a backlog of old video.
type directOutput struct {
	helper string
	mu     sync.Mutex
	queue  chan packet
	cancel context.CancelFunc
	state  string
}

func (d *directOutput) status() string {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.helper == "" {
		return "unavailable"
	}
	if d.state == "" {
		return "off"
	}
	return d.state
}

func (d *directOutput) offer(data []byte, pet string) {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.queue == nil {
		return
	}
	select {
	case <-d.queue:
	default:
	}
	d.queue <- packet{data, pet, time.Now()}
}

func (d *directOutput) stop() {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.cancel != nil {
		d.cancel()
		d.cancel = nil
	}
	d.queue = nil
	d.state = "off"
}

func (d *directOutput) start() {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.helper == "" || d.queue != nil {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	q := make(chan packet, 1)
	d.cancel = cancel
	d.queue = q
	d.state = "starting"
	go func() {
		defer cancel()
		d.stream(ctx, q)
		d.mu.Lock()
		defer d.mu.Unlock()
		if d.queue == q {
			d.state = "failed"
			d.queue = nil
			d.cancel = nil
		}
	}()
}

func (d *directOutput) stream(ctx context.Context, q chan packet) {
	cmd := exec.CommandContext(ctx, d.helper)
	configureOutput(cmd)
	pipe, err := cmd.StdinPipe()
	if err != nil {
		return
	}
	defer pipe.Close()
	// EOF lets the Windows helper stop the session-scoped camera normally.
	if runtime.GOOS == "windows" {
		cmd.Cancel = func() error { return pipe.Close() }
	}
	out, err := cmd.StdoutPipe()
	if err != nil {
		return
	}
	defer out.Close()
	if cmd.Start() != nil {
		return
	}
	defer func() {
		pipe.Close()
		timer := time.AfterFunc(1800*time.Millisecond, func() { cmd.Process.Kill() })
		cmd.Wait()
		timer.Stop()
	}()
	ready := make(chan bool, 1)
	go func() {
		sc := bufio.NewScanner(out)
		ready <- sc.Scan() && sc.Text() == "READY"
	}()
	select {
	case <-ctx.Done():
		return
	case <-time.After(7 * time.Second):
		return
	case ok := <-ready:
		if !ok {
			return
		}
	}
	d.mu.Lock()
	if d.queue == q {
		d.state = "on"
	}
	d.mu.Unlock()

	idleDir := filepath.Join(filepath.Dir(d.helper), "..", "Resources", "idle")
	tick := time.NewTicker(time.Second / 12)
	defer tick.Stop()
	var last time.Time
	pet := "0"
	for {
		var data []byte
		select {
		case <-ctx.Done():
			return
		case f := <-q:
			pet = f.pet
			if len(f.data) == 0 || time.Since(f.at) > directTimeout {
				last = time.Time{}
				continue
			}
			last = f.at
			data = f.data
		case now := <-tick.C:
			if now.Sub(last) < directTimeout {
				continue
			}
			name := fmt.Sprintf("%s-%02d.jpg", pet, now.UnixMilli()*12/1000%48)
			data, err = os.ReadFile(filepath.Join(idleDir, name))
			if err != nil {
				return
			}
		}
		// The helper reads a big-endian length followed by one 720p JPEG.
		if binary.Write(pipe, binary.BigEndian, uint32(len(data))) != nil {
			return
		}
		if _, err = pipe.Write(data); err != nil {
			return
		}
	}
}
