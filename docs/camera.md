# 从摄像头到会议窗口 · Camera setup

[中文首页](../README.md) · [English overview](../README.en.md)

### Mac 应用直连

1. 首次安装 OBS Studio 并允许 OBS 相机扩展。可先在 OBS 中启动一次虚拟摄像头完成系统授权，然后停止输出并退出 OBS。
2. 打开[打包的 MoriCam.app](install.md#macos)，保持 Safari 控制页可见。点击「启动虚拟摄像头」，在会议设置里选 **OBS Virtual Camera**，先检查待机画面。之后按需点击「开启摄像头」。
3. 直连只传合成画面。浏览器超过 600 毫秒未发新帧时，本机服务会改发当前动物的待机动画。退出应用、服务停止或扩展失效都会中断输出。直连状态不能确认会议端已收到视频。
4. 点击「停止虚拟摄像头」再使用兼容模式。若直连失败，检查 OBS 相机扩展是否已启用、其他程序是否正在向同一设备输出。不要同时启动两路虚拟摄像头输出。

### Windows 11 原生虚拟摄像头

安装后从开始菜单打开 MoriCam。点「启动虚拟摄像头」，在会议设置里选择名称以 MoriCam 开头的设备。先预览待机动画，再按需开启实体摄像头。无需 OBS。找不到设备时请先检查 Windows 相机权限和输出状态，重新打开会议软件。停止输出前先关闭会议视频。

### OBS 兼容模式

```text
实体摄像头 → MoriCam 人脸追踪、3D 合成
                 ↓  本机浏览器源
            OBS 当前场景 → OBS Virtual Camera → 会议软件或网页
```

MoriCam 调用实体摄像头。OBS 读取已经合成的画面，再向系统提供虚拟摄像头。每个接收应用都要单独选设备。腾讯会议可以保留原来的麦克风，因为这条链路只传视频。

### 兼容模式初次设置

1. 打开 MoriCam。先用待机动画测试输出，整个过程可以不开实体摄像头。
2. 打开 [OBS Studio](https://obsproject.com/download)，新建一个空白场景。检查场景里没有桌面或实体摄像头来源。
3. 在 MoriCam 点「接入腾讯会议」（Mac 应用中为「接入说明」），将绿色按钮拖到 OBS 预览区。如果拖动不生效，在 OBS「来源」点 ＋，选择「浏览器」，新建来源。把「复制 OBS 地址」得到的本机链接粘贴到 URL 一栏，宽 1280，高 720。请勿勾选「本地文件」。
4. 在 OBS 里让来源适配屏幕。确认预览只显示动物画面，点「启动虚拟摄像头」。Mac 首次使用可能需要在系统设置允许 OBS 相机扩展并重启 OBS。无需推流或录制。
5. 在腾讯会议视频设置或「开启视频」旁的设备菜单里选 **OBS Virtual Camera**。检查预览，再开启会议视频。回到 MoriCam 开启实体摄像头，即可切换为实时合成。
6. 下次先开 MoriCam，再打开 OBS。如果来源提前加载失败，待 MoriCam 启动后刷新该来源。

### 哪些应用能用

| 场景 | 判断方法 |
| --- | --- |
| 桌面会议、录制软件 | 在摄像头列表里寻找 MoriCam（Windows 安装版）或 OBS Virtual Camera，选择后确认预览 |
| 使用摄像头的网站 | 网站需有摄像头权限。检查网页和浏览器的摄像头设置 |
| 固定使用实体摄像头、限制虚拟设备的应用 | 可能无法使用。遵守场景和组织要求 |
| 手机端 | 本项目只给运行 MoriCam 的电脑提供视频源，手机不会自动获得该设备 |

### 在 MoriCam 里换背景

选择「薄荷」或「暮蓝」，开摄像头查看效果。分割模型在本机运行，按需加载。程序先从同一帧提取人像，再合成背景与头套，这样动物耳朵不会被分割模型裁掉。模型加载失败时显示待机动画，可以重选。选择「关闭」会显示房间，并释放分割模型。每次重新打开应用默认关闭，请在入会前确认预览。边缘、手指及快速运动区域可能误抠。

### 腾讯会议虚拟背景可以和头套一起用吗？

可以先试，尚未实测具体客户端的叠加效果。[腾讯会议的虚拟背景](https://cloud.tencent.com/document/product/1095/53925?lang=zh)依赖人像分割。它会处理 虚拟摄像头传入的合成画面，耳朵和胡须可能被裁掉。没有真人身体的待机动画也可能被整体判成背景。

1. 先在腾讯会议的视频设置里选择对应的虚拟摄像头，关闭背景特效，检查正常画面。
2. 打开虚拟背景或背景虚化，左右转头，看看耳朵和胡须是否完整。
3. 在 MoriCam 控制窗口按 Esc，回到腾讯会议预览，检查待机动物是否还在。确认效果后重新开启实体摄像头。
4. 如果画面被误抠，关闭腾讯会议的背景处理。如果 MoriCam 的虚拟背景也已关闭，实景里会重新显示房间，请在开视频前检查。

### OBS 兼容模式的断流和恢复

| 发生情况 | 输出行为 |
| --- | --- |
| 人离开、多人入镜被检测到、头部角度过大或摄像头卡住 | 显示已选动物的待机动画，隐藏实景。连续三帧检测到有效单人后切回 |
| 按 Esc 或设备被拔掉 | 关闭采集，保留动画。重新连接并手动点「开启摄像头」 |
| 输出页与本机服务失联、控制窗口关闭 | 已加载的输出页使用本地动画并尝试重连。服务恢复后重新接收合成画面 |
| OBS 退出、虚拟摄像头停止、视频来源被卸载或从未加载成功 | 无法靠待机动画维持视频。检查 OBS 和应用内设备选择 |

控制窗口的「镜像预览」不会翻转输出。点「查看纯净输出」确认实际方向。连接指示只能证明本机有浏览器源或预览页在读取画面，无法判断会议是否正在发送视频。

### English quick setup

**Mac Direct** · Install OBS, activate its camera extension once, stop OBS output and quit OBS. Open the packaged app, click **启动虚拟摄像头**, then preview **OBS Virtual Camera** in your meeting app. The local service supplies standby animation after a 600 ms gap. Quitting the app stops Direct. Stop Direct before starting OBS output.

**Windows 11** · Start virtual output and select MoriCam in the meeting preview. Stop meeting video before stopping output.

**Browser-source mode**

1. Start MoriCam, then OBS. Create an empty scene. Keep the camera off for the first test.
2. Click **接入腾讯会议** (**接入说明** on Mac) and drag the green link into the OBS preview. Alternatively add a Browser Source, paste the URL from **复制 OBS 地址**, set 1280 × 720 and fit the source to the canvas.
3. Confirm the scene contains only the composite. Start Virtual Camera and select **OBS Virtual Camera** in your destination. Keep your usual microphone. Preview before going live.
4. A loaded viewer keeps playing the selected animal if the controller drops. OBS must keep running with the source loaded. Reload the source if it opened before the local app. Virtual camera support varies by application and policy.

### Virtual backgrounds in Tencent Meeting

First select OBS Virtual Camera with effects off. Then enable background replacement or blur, turn your head and check the edges in the **meeting app**. Press Esc in MoriCam to check standby too. [Tencent's person segmentation](https://cloud.tencent.com/document/product/1095/53925?lang=zh) may remove ears, whiskers or the entire standby character. If that happens, disable the background effect and check the room behind you before enabling video. This combination has not been verified end to end.

[OBS browser source](https://obsproject.com/kb/browser-source) · [Virtual camera guide](https://obsproject.com/kb/virtual-camera-guide) · [Troubleshooting](https://obsproject.com/kb/virtual-camera-troubleshooting)
