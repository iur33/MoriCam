//go:build !release

package main

import "embed"

const fetchModels = false

//go:embed public
var web embed.FS
