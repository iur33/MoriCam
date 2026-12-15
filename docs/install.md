# 下载与安装 · Install MoriCam

[中文首页](../README.md) · [English overview](../README.en.md)

## Download

**[macOS](#macos) · [Windows](#windows) · [Go](https://go.dev/dl/) · [OBS Studio](https://obsproject.com/download)**

[Mac 源码 ZIP](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip) · [Windows 11 安装包](https://github.com/iur33/MoriCam/releases/latest) · [安装与使用步骤](Guide.txt) · [Windows 原生组件构建](windows.md)

### macOS

Mac 仅提供源码，适用于 **Apple 芯片 Mac，macOS 13 或更新版本**。构建时需要联网访问 npm 和 Google 模型存储，完成后可离线使用。

1. 安装 [Go 1.23 或更高版本](https://go.dev/dl/)，选择 macOS ARM64 安装包。打开「终端」，运行 `xcode-select --install` 安装命令行工具。如果已安装，跳过这一步。
2. [下载 main 分支源码 ZIP](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip)，解压到「下载」目录。默认分支只有 README，请使用这里的源码链接。
3. 重新打开终端，粘贴下面的命令。若文件夹已改名，在终端输入 `cd `（含空格），拖入解压后的文件夹并回车，再执行第二行。

```sh
cd ~/Downloads/MoriCam-main &&
sh scripts/build-mac.sh
```

构建通过后，Finder 会选中 **MoriCam.app**。退出旧版，将新应用移到「应用程序」并替换旧版，只保留一份。

**Apple silicon · source only**

Install Go 1.23+ for macOS ARM64 and the Xcode Command Line Tools. Extract the [main branch ZIP](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip) in Downloads and run the commands above. Finder selects the locally signed app after the tests and signature checks pass. Move it to Applications. Only the app bundle includes the Direct helper. The default branch contains only the README.

首次接入时安装 [OBS Studio](https://obsproject.com/download)，启用 OBS 相机扩展并退出 OBS。打开 MoriCam，点「启动虚拟摄像头」，在会议设置中选择 **OBS Virtual Camera**。[接入指引](camera.md)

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
