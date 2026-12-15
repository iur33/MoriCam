package main

import (
	"bytes"
	"net/http"
	"testing"
	"time"
)

func TestDirectPermissions(t *testing.T) {
	out := &directOutput{}
	h, _ := relayWithOutput(addr, viewKey, uiKey, func() {}, func() {}, out)
	for _, path := range []string{"/direct/start", "/direct/stop"} {
		for _, tc := range []struct {
			method, token string
			code          int
		}{
			{"GET", uiKey, 403}, {"POST", viewKey, 403}, {"POST", "", 403}, {"POST", uiKey, 404},
		} {
			if r := call(h, tc.method, path, tc.token, nil); r.Code != tc.code {
				t.Fatalf("%s returned %d", path, r.Code)
			}
		}
	}
	if out.status() != "unavailable" {
		t.Fatal("unpackaged binary should use browser source")
	}
}

func TestDirectOutput(t *testing.T) {
	q := make(chan packet, 1)
	out := &directOutput{helper: "test-only", state: "on", queue: q}
	h, _ := relayWithOutput(addr, viewKey, uiKey, func() {}, func() {}, out)
	if !bytes.Contains(call(h, "POST", "/status", uiKey, nil).Body.Bytes(), []byte(`"watch":true`)) {
		t.Fatal("no viewer for direct output")
	}
	for i := 0; i < 3; i++ {
		call(h, "POST", "/publish", uiKey, []byte{255, 216, byte(i), 255, 217})
	}
	if len(q) != 1 || (<-q).data[2] != 2 {
		t.Fatal("expected only the latest frame")
	}
	call(h, "POST", "/clear", uiKey, nil)
	if len(q) != 1 || len((<-q).data) != 0 {
		t.Fatal("clear should request standby")
	}
	if r := call(h, "POST", "/direct/stop", uiKey, nil); r.Code != http.StatusNoContent || out.status() != "off" {
		t.Fatal("stop failed")
	}
}

func TestDirectMissingHelper(t *testing.T) {
	out := &directOutput{helper: t.TempDir() + "/missing"}
	out.start()
	defer out.stop()
	deadline := time.Now().Add(3 * time.Second)
	for out.status() == "starting" && time.Now().Before(deadline) {
		time.Sleep(time.Millisecond)
	}
	if out.status() != "failed" {
		t.Fatal("helper failure must be visible")
	}
}
