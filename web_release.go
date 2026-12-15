//go:build release

package main

import "embed"

const fetchModels = true

// Release archives ship the runtime and artwork, but no model weights.
//
//go:embed public/*.js public/*.css public/*.html public/*.svg public/idle/*.webp public/vendor/*.js public/vendor/*.mjs public/vendor/wasm/*.js public/vendor/wasm/*.wasm
var web embed.FS
