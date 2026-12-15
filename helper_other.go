//go:build !windows

package main

import "os/exec"

func configureOutput(cmd *exec.Cmd) {}
