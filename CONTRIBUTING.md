# Contributing

MoriCam uses Go's standard library and native browser modules. Go 1.23+ builds the browser-source version. The Mac app also requires Xcode Command Line Tools. Node and Playwright are optional for browser tests and art generation.

## Development

Clone the **main** branch and target it for pull requests. The default branch contains the download guide from docs/home.md. See [Windows native builds](docs/windows.md) for the installer. Use `-tags release` for Windows distribution to omit model files. Include docs/Guide.txt with the Windows installer. Mac is source-only. Run `sh scripts/build-mac.sh` locally and do not upload app bundles.

From the repository root, run the following commands.

```sh
go run ./cmd/assets
go run ./cmd/assets -check
go vet ./...
go test ./...
go run .
```

Stop a running copy before launching another on the same port. The frontend is embedded at compile time. Restart after edits. The server tests use isolated handlers. The optional browser test uses a separate ephemeral loopback port.

| Location | Purpose |
| --- | --- |
| main.go, launch.go, server.go | Local app launcher, user state, read-only output and frame lifetime |
| internal/assets, cmd/assets | Fixed dependency hashes and local preparation |
| public/tracking.js, public/animals.js | Pose filtering and 3D models |
| public/app.js, public/standby.js, public/view.js | Capture, compositing, shared idle motion and OBS output |
| scripts | Packaging, browser tests and animation renderers |
| direct.go, native/macos | Mac helper lifecycle, Core Media I/O output and generation of standby frames at packaging time |
| scripts/macos | App icon and bundle metadata |
| licenses | Third-party notices and license texts |

## Mac Direct checks

Run `go test -race ./...` for controller authorization, latest-frame delivery and helper failure checks. The packaging script builds an arm64 helper and renders 192 JPEGs from the four existing sprite sheets. Keep these generated files out of Git. On an Apple silicon Mac with the OBS camera extension enabled and no active call, start output in the packaged app with the physical camera off. Preview OBS Virtual Camera, change animals and verify animation. Check that stopping Direct releases the device before using OBS. Avoid testing on an active meeting.

## Local builds

For an Apple silicon Mac, use `sh scripts/build-mac.sh` to build and reveal the app. On macOS or Linux, run `./build.sh` to generate both desktop targets. Use `./scripts/package-mac.sh` on macOS to build an ad hoc signed Apple Silicon app. An optional argument specifies a new destination. The script refuses to overwrite an existing bundle. Ad hoc signing is for local use and does not provide Developer ID signing or notarization.

On Windows x64, run these commands in PowerShell.

```powershell
go run ./cmd/assets
go test ./...
go build -trimpath -buildvcs=false -ldflags="-s -w -H=windowsgui" -o dist/MoriCam.exe .
```

## Browser smoke test

With Node.js, Playwright and its Chromium installed, run the following in a POSIX shell. For example, install the optional tools with `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`. Set `CHROME_PATH` to use an existing Chrome installation.

```sh
MORICAM_BROWSER_TEST=1 go test -count=1 -run TestBrowser -v .
```

The test checks camera-free startup, the selected animal, connection loss, motion during standby and reconnection. Optionally set **MORICAM_TEST_IMAGE** to an absolute path to a permitted, centered single-face portrait (820 × 1024). The test simulates video frames to verify single-person recovery, multi-person input, no face, camera stalls and Esc. Never commit the portrait. The test does not start a physical camera.

After changing the meshes or idle motion, regenerate the four WebP sheets with `node scripts/render-standby.cjs`. The sheets let the output keep moving even when the controller has stopped and OBS lacks WebGL. Review the preview and run the browser test again.

### README animations

To regenerate the four animated previews after changing the animals, prepare the runtime, install Playwright and Sharp 0.35+ in the same Node environment, and run `node scripts/render-previews.cjs`. Use the same Chromium setup as the browser test. The renderer samples each character at 15 fps over a four-second cycle. Only `docs/animals/` is written.

## Before a pull request

- Run `gofmt` on edited Go files, then run the checks above. Run `go test -race ./...` where supported.
- Keep changes focused. Include platform, expected behavior, actual behavior and test steps. Prefer the camera-free demo for screenshots.
- Keep credentials, recorded frames, downloaded assets, compiled programs and OBS profiles out of Git. Check `git diff --cached --check` and `git diff --cached --stat`.
- Document the provenance and terms of new dependencies. Review [distribution notes](licenses/THIRD_PARTY.md) separately before sharing binaries.
