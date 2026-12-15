# Windows 11 原生虚拟摄像头

[双端安装使用指引](Guide.txt) · [发布包](https://github.com/iur33/MoriCam/releases/latest)

## 构建与打包

1. 在 Windows 11 x64 安装 Visual Studio 2022 的 C++ 桌面开发组件和 Windows SDK 10.0.22000 或更高版本。运行 `native\windows\build.cmd`。脚本校验 WIL 1.0.250325.1 的 SHA-256 后再解压。构建路径尽量不含个人信息。
2. 将生成的 `MoriCamSource.dll` 和 `MoriCamOutput.exe` 拷到打包用的 Mac 临时目录，前者放在 `$pkg`，后者放在 `$pkg/bin`。Probe.exe 仅用于测试。
3. 在 Mac 上准备 Go、Xcode Command Line Tools 和 NSIS 3.13，令 `NSIS_COPYING` 指向 NSIS 自带的 COPYING 文件。以下命令在项目根目录运行，`pkg` 为上一步目录的绝对路径。打包使用同一组待机资源，运行 Windows 版无需 Mac。

```sh
go run ./cmd/assets
go test -tags release ./...
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -tags release -buildvcs=false -trimpath -ldflags="-s -w -H=windowsgui" -o "$pkg/bin/MoriCam.exe" .
xcrun clang -fobjc-arc -O2 -framework Foundation -framework CoreGraphics -framework ImageIO native/macos/standby.m -o "$pkg/standby"
mkdir -p "$pkg/idle"
"$pkg/standby" public/idle "$pkg/idle"
./scripts/package-windows.sh "$pkg" "$pkg/MoriCam-Setup.exe"
```

安装程序写入 Program Files 下的 MoriCam 目录。媒体源使用专属 CLSID，注册到系统的 64 位 COM 视图。安装和卸载需要管理员权限。给打包脚本追加 `-DTEST_INSTALL` 可生成隔离测试包，使用本机用户目录和测试注册项，不注册真实设备，也不创建快捷方式。测试包不能用来发布。

## 视频传输与验证

Go 启动 MoriCamOutput.exe，通过标准输入发送长度和 JPEG。辅助程序用 MFCreateVirtualCamera 创建当前用户的会话设备。WIC 解码后转为 1280 × 720 NV12，通过本地命名管道交给 Windows 相机服务。控制页断流超过 600 毫秒时改发待机动画，服务退出后设备消失。只支持一路输出。

在没有通话时启动输出，再运行 Probe.exe。它只读取名称以 MoriCam 开头的设备，统计 120 帧，不保存画面。单独测试可先在另一终端运行 `MoriCamOutput.exe --pattern`。设备交付帧可能重复，不能当作人脸推理帧率。改编来源和授权见[第三方说明](../licenses/THIRD_PARTY.md)。
