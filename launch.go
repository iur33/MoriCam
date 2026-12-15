package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

// Prefer Safari on macOS. The opt-in Chromium window disables background throttling.
func openWindow(url string) bool {
	if runtime.GOOS == "darwin" && os.Getenv("MORICAM_BROWSER") != "chromium" {
		if err := exec.Command("/usr/bin/open", "-b", "com.apple.Safari", url).Run(); err == nil {
			return true
		}
	}
	root, e := os.UserCacheDir()
	if e != nil {
		return false
	}
	pp := filepath.Join(root, "MoriCam", "Browser")
	paths := []string{"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"}
	if runtime.GOOS == "windows" {
		paths = nil
		for _, name := range []string{"ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"} {
			if dir := os.Getenv(name); dir != "" {
				paths = append(paths, filepath.Join(dir, "Microsoft", "Edge", "Application", "msedge.exe"), filepath.Join(dir, "Google", "Chrome", "Application", "chrome.exe"))
			}
		}
	}
	for _, file := range paths {
		if _, err := os.Stat(file); err != nil {
			continue
		}
		args := []string{"--app=" + url, "--user-data-dir=" + pp, "--window-size=1250,865", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--no-first-run", "--no-default-browser-check", "--disable-sync", "--disable-background-networking"}
		cmd := exec.Command(file, args...)
		if err := cmd.Start(); err == nil {
			go cmd.Wait()
			return true
		}
	}
	return false
}
