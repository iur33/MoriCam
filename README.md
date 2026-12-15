# MoriCam

**开会不想露脸？打开 MoriCam，戴上 3D 动物头套。**

MoriCam 是一款桌面虚拟摄像头。你眨眼，橘猫也眨眼。你离开座位，它会自己晃晃脑袋。在腾讯会议等支持虚拟摄像头的应用中，选对摄像头就能用。

| 选择系统下载 · v1.2.0 | 默认打开方式 | 会议里选择的摄像头 |
| --- | --- | --- |
| **[下载 macOS · Apple 芯片 ↓](https://github.com/iur33/MoriCam/releases/download/v1.2.0/MoriCam-1.2.0-macOS-AppleSilicon.zip)** | Safari | **OBS Virtual Camera** · 首次需启用 OBS 扩展 |
| **[下载 Windows 11 · x64 ↓](https://github.com/iur33/MoriCam/releases/download/v1.2.0/MoriCam-1.2.0-Windows11-x64.zip)** | Edge | **MoriCam** · 无需 OBS |

[Mac 安装](#macos) · [Windows 安装](#windows) · [如何使用](#usage) · [发布说明与校验值](https://github.com/iur33/MoriCam/releases/tag/v1.2.0) · [源代码](https://github.com/iur33/MoriCam/tree/main) · [English](https://github.com/iur33/MoriCam/blob/main/README.en.md)

| 1 · 橘猫 | 2 · 柴犬 |
| :---: | :---: |
| ![橘猫](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/tabby.webp) | ![柴犬](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/shiba.webp) |
| **3 · 熊猫** | **4 · 水豚** |
| ![熊猫](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/panda.webp) | ![水豚](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/capybara.webp) |

<a id="macos"></a>
## Mac 安装与接入

适用于 **Apple 芯片 Mac，macOS 13 或更新版本**。Mac 应用未公证，Windows 安装程序未做商业签名。请核对下载来源，若系统阻止安装，可[从源码构建](https://github.com/iur33/MoriCam/blob/main/docs/install.md)。

1. 解压下载包，退出旧版，将 **MoriCam.app** 拖到「应用程序」替换旧版。直连已集成，旧版 MoriCam Direct 可以移除。
2. **首次使用**请安装 [OBS Studio](https://obsproject.com/download)，在 OBS 中点「启动虚拟摄像头」。如系统提示，在「系统设置 → 通用 → 登录项与扩展 → 摄像头扩展」允许 OBS。旧版系统按弹窗指引操作。授权后停止 OBS 输出并退出 OBS。
3. 打开 MoriCam，保持 Safari 控制页可见。点「启动虚拟摄像头」。以后开会可直接从这一步开始。
4. 打开腾讯会议「设置 → 视频」，选 **OBS Virtual Camera**。看到待机动物就接通了。

<a id="windows"></a>
## Windows 11 安装与接入

适用于 **Windows 11 x64（Intel 或 AMD）**。无需安装 OBS。

1. 完整解压，退出旧版，双击 **MoriCam-Setup.exe**。核对来源后允许管理员安装。安装程序会注册 Windows 摄像头组件。
2. 从开始菜单打开 **MoriCam**，控制页优先使用 Edge。日常运行无需管理员权限。
3. 点「启动虚拟摄像头」，再打开腾讯会议「设置 → 视频」，选名称以 **MoriCam** 开头的设备，确认能看到待机动物。
4. 找不到设备时，检查 Windows 是否允许桌面应用使用摄像头，再重新打开会议软件。设备只在启动输出后出现。

<a id="usage"></a>
## 怎么用

- **让头套跟着你动**　在 MoriCam 里选择实体摄像头，点「开启摄像头」，允许浏览器访问相机。确认会议预览正确后再打开会议视频。麦克风照常选。
- **换动物和背景**　按数字键 **1～4** 切换动物。默认显示真实房间，可在右侧选择「薄荷」或「暮蓝」。如果耳朵被裁掉，先关掉会议软件的背景特效。
- **暂时离开**　在控制页按 **Esc** 关掉实体摄像头，动物继续晃动。回到座位后再点「开启摄像头」。
- **结束使用**　先关会议视频，再点「停止虚拟摄像头」并退出 MoriCam，避免会议软件自动切回实体摄像头。

待机无需开相机。首次使用追踪和虚拟背景时，会分别从 Google 下载模型并校验，缓存后可离线使用。画面在本机处理。**快速转头、遮挡或设备切换可能露出真人和房间，头套不能保证匿名。**

两端都已通过虚拟摄像头画面回读测试。真实摄像头接入腾讯会议的完整通话仍待验证。[排查问题](https://github.com/iur33/MoriCam/blob/main/docs/camera.md) · [反馈问题](https://github.com/iur33/MoriCam/issues) · [隐私说明](https://github.com/iur33/MoriCam/blob/main/SECURITY.md)

## 开源

首页只展示这份指南。源代码和开发文档在 [main 分支](https://github.com/iur33/MoriCam/tree/main)，请向 main 提交代码。自有代码和美术资源采用 [MIT 许可证](https://github.com/iur33/MoriCam/blob/main/LICENSE)。[第三方声明](https://github.com/iur33/MoriCam/blob/main/licenses/THIRD_PARTY.md)

```sh
git clone --branch main https://github.com/iur33/MoriCam.git
```
