package main

import (
	"net/http/httptest"
	"os"
	"os/exec"
	"testing"
)

// TestBrowser is opt-in. It uses its own port and never touches a running app,
// a production view key, the physical camera or a user's browser profile.
func TestBrowser(t *testing.T) {
	if os.Getenv("MORICAM_BROWSER_TEST") != "1" {
		t.Skip("see CONTRIBUTING.md for the browser test")
	}
	srv := httptest.NewUnstartedServer(nil)
	srv.Config.Handler, _ = newRelay(srv.Listener.Addr().String(), secret(), uiKey, func() {}, func() {})
	srv.Start()
	defer srv.Close()
	cmd := exec.Command("node", "scripts/smoke.cjs")
	cmd.Env = append(os.Environ(), "MORICAM_TEST_URL="+srv.URL+"/#"+uiKey)
	if output, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("browser smoke: %v\n%s", err, output)
	} else {
		t.Log(string(output))
	}
}
