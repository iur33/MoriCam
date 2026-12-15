# 下载与安装 · Install MoriCam

[中文首页](../README.zh-CN.md) · [English overview](../README.md)

## Download

**[macOS](#macos) · [Windows](#windows) · [Go](https://go.dev/dl/) · [OBS Studio](https://obsproject.com/download)**

本仓库提供源码。打开 GitHub 仓库首页，点击 **Code → Download ZIP** 并解压，进入含 `go.mod` 的目录。已经获得本地编译包的用户可以直接看下方对应平台的步骤。当前没有公开的预编译发行包。

On the GitHub repository home page, choose **Code → Download ZIP**, extract the [source archive](https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives) and open the folder containing `go.mod`. No public prebuilt release is available. If you already have a locally built copy, skip the source steps.

### macOS

**Apple 芯片 · Apple silicon**

- 已有本地构建包时，解压并打开 MoriCam.app。应用仅做本地签名，没有开发者公证。如果系统未能验证来源，建议自行从源码构建。
- With a local build, extract and open MoriCam.app. The app is ad hoc signed for local use. Build from source if macOS cannot verify the download.

安装 Go 1.23 或更高版本后，在项目根目录打开终端。运行以下命令可生成本地 App。打包脚本需要 macOS 签名工具。

With Go 1.23+ and macOS signing tools installed, run the following in Terminal from the repository root.

```sh
./build.sh
./scripts/package-mac.sh
open dist/MoriCam.app
```

### Windows

**Windows x64**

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

两端都建议准备支持 WebGL 2 的 Chrome 或 Edge。应用默认只展示动画。需要开会时，再[接入 OBS 虚拟摄像头](camera.md)。如果启动时跳出旧版窗口，使用窗口右上角电源按钮退出旧服务，随后重新运行新版。先确认会议视频已停止。

Use Chrome or Edge with WebGL 2. The animal moves without camera access. For meetings, follow the [OBS setup](camera.md). If an older controller opens, stop meeting video, exit the previous instance with the power button and launch the new version.
