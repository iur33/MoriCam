# 下载与安装 · Install MoriCam

[中文首页](../README.md) · [English overview](../README.en.md)

## Download

**[macOS](#macos) · [Windows](#windows) · [Go](https://go.dev/dl/) · [OBS Studio](https://obsproject.com/download)**

[直接下载 Mac 或 Windows 安装包](https://github.com/iur33/MoriCam/releases/latest) · [安装与使用步骤](Guide.txt) · [Windows 原生组件构建](windows.md)

以下是从源码构建的方法。请下载 [main 分支源代码](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip)，解压后进入包含 go.mod 的目录。

For a prebuilt package, use [Releases](https://github.com/iur33/MoriCam/releases/latest). For development, clone the main branch. The default branch only contains the download guide.

### macOS

**Apple 芯片 · Apple silicon**

- 已有本地构建包时，解压并打开 MoriCam.app。应用仅做本地签名，没有开发者公证。如果系统未能验证来源，建议自行从源码构建。
- With a local build, extract and open MoriCam.app. The app is ad hoc signed for local use. Build from source if macOS cannot verify the download.

安装 Go 1.23 或更高版本后，在项目根目录打开终端。运行以下命令可生成本地 App。打包脚本需要 macOS 签名工具。

With Go 1.23+ and macOS signing tools installed, run the following in Terminal from the repository root.

```sh
./build.sh
target="$(mktemp -d)/MoriCam.app"
./scripts/package-mac.sh "$target"
open -R "$target"
```

将 Finder 选中的 MoriCam.app 移到本机的「应用程序」目录再打开。若已有旧版，请先退出并做好备份。同步目录可能添加影响签名校验的元数据，以上命令在临时目录打包。打包需要 Xcode Command Line Tools。仅运行 `go run .` 或 `dist/MoriCam` 时使用 OBS 兼容模式。

Move the selected app into a local Applications folder before opening it. Back up an existing copy first. Packaging uses Xcode Command Line Tools and a temporary destination to avoid metadata added by synced folders. Only the app bundle includes the Direct helper.

Mac 默认通过 Safari 打开本机控制页，不修改系统默认浏览器。首次使用需单独同意 Safari 的相机请求。建议把控制页留在独立可见窗口。若切换标签后进入待机，返回控制页。如果需要原来的独立浏览器窗口，先退出 MoriCam，再在项目根目录执行 `MORICAM_BROWSER=chromium go run .`。

Safari is preferred on macOS. Keep the controller visible. If background tabs pause, exit MoriCam and use `MORICAM_BROWSER=chromium go run .` for the dedicated Chromium window.

### Windows

**Windows 11 x64**

发布包请运行 MoriCam-Setup.exe 后从开始菜单打开 MoriCam。下方命令只生成 OBS 兼容版本。

For the native camera, run MoriCam-Setup.exe from the release archive and launch MoriCam from Start. The commands below only build the OBS-compatible version.

- 已有本地构建包时，完整解压后运行 MoriCam.exe。程序未做商业签名，请先确认来源。
- With a local build, extract the entire folder before opening MoriCam.exe. Use a trusted source for unsigned software.

安装 Go 1.23 或更高版本后，在项目根目录打开 PowerShell。每条命令成功后再继续。

With Go 1.23+ installed, run each command from the repository root in PowerShell. Stop on an error.

```powershell
go run ./cmd/assets
go test ./...
go build -trimpath -buildvcs=false -ldflags="-s -w -H=windowsgui" -o dist/MoriCam.exe .
.\dist\MoriCam.exe
```

### First launch

浏览器需支持 WebGL 2。应用默认只展示动画。需要开会时，再[接入虚拟摄像头](camera.md)。如果启动时跳出旧版窗口，使用窗口右上角电源按钮退出旧服务，随后重新运行新版。先确认会议视频已停止。

Use a WebGL 2 browser. The animal moves without camera access. For meetings, follow the [camera setup](camera.md). If an older controller opens, stop meeting video, exit the previous instance with the power button and launch the new version.
