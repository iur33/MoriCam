# MoriCam 1.2

**开会不想露脸？打开 MoriCam，戴上 3D 动物头套。**\
使用虚拟摄像头接入腾讯会议。你眨眼，橘猫也眨眼。你转头，它也跟着转。你可以保留房间，也可以换上虚拟背景。离开座位时，橘猫会自己晃晃脑袋。

[English](README.en.md) · [视频会议接入](docs/camera.md) · [开发与测试](CONTRIBUTING.md)

**[Mac · Apple 芯片 · 仅源码构建](docs/install.md#macos)　[下载 Windows 11 · x64](https://github.com/iur33/MoriCam/releases/download/v1.2.0/MoriCam-1.2.0-Windows11-x64.zip)**

[安装和使用指南](docs/Guide.txt) · Mac 请先[下载源码](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip)，在解压目录中运行 `sh scripts/build-mac.sh`。首次启用 OBS 相机扩展，此后默认打开 Safari。Windows 11 使用原生虚拟摄像头，优先打开 Edge，无需 OBS。Windows 版首次使用追踪或背景时各下载一次模型，缓存后可离线使用。

| 1 · 橘猫 | 2 · 柴犬 |
| :---: | :---: |
| [![橘猫转头和眨眼](docs/animals/tabby.webp)](docs/animals/tabby.webp) | [![柴犬轻轻歪头](docs/animals/shiba.webp)](docs/animals/shiba.webp) |
| **3 · 熊猫** | **4 · 水豚** |
| [![熊猫眨眼](docs/animals/panda.webp)](docs/animals/panda.webp) | [![水豚顶着橘子晃动](docs/animals/capybara.webp)](docs/animals/capybara.webp) |

以上是四款头套的待机动画。点动图可单独放大，运行时按数字键 **1～4** 切换。

## 从源码运行（OBS 浏览器源兼容模式）

要使用 Mac 直连，请按[源码构建指引](docs/install.md#macos)生成 MoriCam.app。以下命令仅启动本地网页服务。

安装 [Go 1.23 或更高版本](https://go.dev/dl/)，浏览器需支持 WebGL 2。Mac 默认用 Safari，Windows 优先用 Edge。在解压后的项目根目录打开终端或 PowerShell，依次运行以下命令。

```sh
go run ./cmd/assets
go run .
```

首次运行会从 npm 和 Google 下载固定版本的运行库和模型并校验 SHA-256。文件保存在本机的 `public/vendor/`，不进入 Git。以后可用 `go run ./cmd/assets -check` 离线复核。

![MoriCam 控制窗口，左侧为实时预览，右侧可切换动物、调整大小和位置](docs/preview.png)

选好实体摄像头，点「开启摄像头」。镜像选项只影响本机实时预览，输出分辨率为 1280 × 720。

- **虚拟背景**　在右侧选「薄荷」或「暮蓝」，先在本机抠出人像，再合成头套。默认关闭，关闭时保留真实环境。建议关闭会议软件的二次抠图。
- **Safari**　首次启动摄像头时需要允许该网站使用相机。开会时保持控制页可见，避免切换标签导致画面暂停。[兼容模式](docs/install.md#macos)
- **暂时离开**　检测不到脸、检测到多人或摄像头停帧时，画面切换到待机动画。连续三帧重新检测到一张有效人脸后恢复实景。
- **主动关闭摄像头**　在控制窗口按 Esc。动画继续播放，重新开启摄像头后才恢复实景。拔掉摄像头也需要重新连接并手动开启。
- **停止向会议发送视频**　在会议应用里关闭视频，或在当前输出端停止虚拟摄像头。已加载的输出页在 MoriCam 退出后仍能播放动画。

## 接入腾讯会议和其他应用

**Mac 应用**　关闭 OBS 主程序，点「启动虚拟摄像头」。在会议设置中选择 **OBS Virtual Camera**，先预览待机动物，再根据需要开启实体摄像头。离开时点「停止虚拟摄像头」。若直连不可用，先停止直连再按下方步骤操作。

**Windows 11 安装版**　从开始菜单打开 MoriCam，点「启动虚拟摄像头」，在腾讯会议视频设置中选择名称以 **MoriCam** 开头的摄像头，确认预览有待机动画。停止输出后该设备消失。[Windows 开发说明](docs/windows.md)

**源码运行和 OBS 兼容模式**　先启动 MoriCam，再打开 [OBS Studio](https://obsproject.com/download)。新建空白场景，把「接入腾讯会议」（Mac 应用中为「接入说明」）里的绿色按钮拖到 OBS 预览区，启动虚拟摄像头，在会议软件中选择 **OBS Virtual Camera**。麦克风沿用原来的设备。

**能同时开腾讯会议虚拟背景吗？** 可以试，但要先预览。腾讯会议会对合成画面再做人像分割，可能裁掉耳朵或胡须，也可能把待机动物当成背景。先转头，再按 Esc 检查待机画面。出现误抠时关闭腾讯会议的虚拟背景或背景虚化。[设置步骤与兼容范围](docs/camera.md)

## 历史性能测试

以下是 1.1 版使用 Chrome 在 Apple 芯片 Mac 上测得的模拟摄像头数据。1.2 新增的 Safari 直连和虚拟背景不在本次测试范围内。两档各测两轮，每轮 10 秒，帧率按纯净输出页实际绘制的帧数计算。

| 模式 | 输出帧率 | 整机 CPU 占比 | 内存 |
| --- | ---: | ---: | ---: |
| 节能 | 14.8 fps | 7.5～7.8% | 1.20～1.38 GiB |
| 流畅 | 27.6～28.3 fps | 11.8% | 1.30～1.48 GiB |

统计包括浏览器、模型推理、3D 渲染、本机传输和测试工具，未计入 OBS 与会议软件。[测试方法与原始数值](docs/performance.md)

## 隐私和兼容性

追踪和渲染在本机完成。MoriCam 只向本机输出页提供合成画面，不录制视频，不要求麦克风权限。请勿公开本机链接或 OBS 场景配置。**快速转头、遮挡、漏检和设备切换仍可能露出真人或背景。** [隐私说明](SECURITY.md)

Mac 已通过模拟摄像头测试，并从 OBS 相机扩展回读了 720p 待机动画。Windows 11 已以模拟输入回读原生虚拟摄像头。真实摄像头、OBS 和腾讯会议的端到端通话及虚拟背景叠加效果仍待实机验证。

## 参与和授权

项目使用 OpenAI Codex 辅助开发。四款动物由[代码建模](public/animals.js)，追踪使用 Google MediaPipe，渲染使用 Three.js，OBS 独立安装。

项目自有代码和美术资源采用 [MIT 许可证](LICENSE)。外部组件保留各自许可，详见[第三方说明](licenses/THIRD_PARTY.md)。本地默认构建包含模型。公开包使用 release 构建标签，不含模型。
