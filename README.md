# MoriCam 1.2

**开会不想露脸？打开 MoriCam，戴上 3D 动物头套。**\
通过 **OBS 虚拟摄像头** 接入腾讯会议。你眨眼，橘猫也眨眼。你转头，它也跟着转。你可以保留房间，也可以换上虚拟背景。离开座位时，橘猫会自己晃晃脑袋。

[English](README.en.md) · [视频会议接入](docs/camera.md) · [开发与测试](CONTRIBUTING.md)

**[下载与安装 ↓](docs/install.md)　[Mac · Apple 芯片](docs/install.md#macos)　[Windows · x64](docs/install.md#windows)**

**Mac 直连**　[打包后的 Mac 应用](docs/install.md#macos)默认用 Safari，点「启动虚拟摄像头」即可向 OBS 相机扩展发送画面。首次需要安装 OBS 并允许相机扩展，之后无需打开 OBS 主程序。Windows 和直接运行源码时仍使用 OBS 浏览器源。

当前提供源码安装。可离线运行，无需注册。只看待机动画不用开摄像头。

| 1 · 橘猫 | 2 · 柴犬 |
| :---: | :---: |
| [![橘猫转头和眨眼](docs/animals/tabby.webp)](docs/animals/tabby.webp) | [![柴犬轻轻歪头](docs/animals/shiba.webp)](docs/animals/shiba.webp) |
| **3 · 熊猫** | **4 · 水豚** |
| [![熊猫眨眼](docs/animals/panda.webp)](docs/animals/panda.webp) | [![水豚顶着橘子晃动](docs/animals/capybara.webp)](docs/animals/capybara.webp) |

以上是四款头套的待机动画。点动图可单独放大，运行时按数字键 **1～4** 切换。

## 从源码运行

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

**Windows 和兼容模式**　先启动 MoriCam，再打开 [OBS Studio](https://obsproject.com/download)。新建空白场景，把「接入腾讯会议」（Mac 应用中为「接入说明」）里的绿色按钮拖到 OBS 预览区，启动虚拟摄像头，在会议软件中选择 **OBS Virtual Camera**。麦克风沿用原来的设备。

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

Mac 已通过模拟摄像头测试，并从 OBS 相机扩展回读了 720p 待机动画。Windows x64 已交叉编译。真实摄像头、OBS 和腾讯会议的端到端通话及虚拟背景叠加效果仍待实机验证。

## 参与和授权

项目使用 OpenAI Codex 辅助开发。四款动物由[代码建模](public/animals.js)，追踪使用 Google MediaPipe，渲染使用 Three.js，OBS 独立安装。

项目自有代码和美术资源采用 [MIT 许可证](LICENSE)。外部组件保留各自许可，详见[第三方说明](licenses/THIRD_PARTY.md)。本地编译的程序会嵌入下载的运行库和模型，公开分发二进制前请单独核查授权。
