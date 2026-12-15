package main

import (
	"os/exec"
	"syscall"
)

func configureOutput(cmd *exec.Cmd) { cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true} }
