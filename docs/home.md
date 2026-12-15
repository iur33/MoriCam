# MoriCam

**开会不想露脸？打开 MoriCam，戴上 3D 动物头套。**

MoriCam 是一款桌面虚拟摄像头。你眨眼，橘猫也眨眼。你离开座位，它会自己晃晃脑袋。在腾讯会议等支持虚拟摄像头的应用中，选对摄像头就能用。

| 安装方式 · v1.2.0 | 默认打开方式 | 会议里选择的摄像头 |
| --- | --- | --- |
| **[Mac · Apple 芯片 · 下载源码 ↓](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip)** | Safari | **OBS Virtual Camera** · 首次需启用 OBS 扩展 |
| **[Windows 11 · x64 · 下载安装包 ↓](https://github.com/iur33/MoriCam/releases/download/v1.2.0/MoriCam-1.2.0-Windows11-x64.zip)** | Edge | **MoriCam** · 无需 OBS |

[Mac 源码构建](#macos) · [Windows 安装](#windows) · [如何使用](#usage) · [发布说明与校验值](https://github.com/iur33/MoriCam/releases/tag/v1.2.0) · [源代码](https://github.com/iur33/MoriCam/tree/main) · [English](https://github.com/iur33/MoriCam/blob/main/README.en.md)

| 1 · 橘猫 | 2 · 柴犬 |
| :---: | :---: |
| ![橘猫](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/tabby.webp) | ![柴犬](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/shiba.webp) |
| **3 · 熊猫** | **4 · 水豚** |
| ![熊猫](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/panda.webp) | ![水豚](https://raw.githubusercontent.com/iur33/MoriCam/v1.2.0/docs/animals/capybara.webp) |

<a id="macos"></a>
## Mac 源码构建与接入

Mac 仅提供源码，适用于 **Apple 芯片 Mac，macOS 13 或更新版本**。构建时需要联网访问 npm 和 Google 模型存储，完成后可离线使用。

1. 安装 [Go 1.23 或更高版本](https://go.dev/dl/)，选择 macOS ARM64 安装包。打开「终端」，运行 `xcode-select --install` 安装命令行工具。如果已安装，跳过这一步。
2. [下载 main 分支源码 ZIP](https://github.com/iur33/MoriCam/archive/refs/heads/main.zip)，解压到「下载」目录。默认分支只有 README，请使用这里的源码链接。
3. 重新打开终端，粘贴下面的命令。若文件夹已改名，在终端输入 `cd `（含空格），拖入解压后的文件夹并回车，再执行第二行。

```sh
cd ~/Downloads/MoriCam-main &&
sh scripts/build-mac.sh
```

构建通过后，Finder 会选中 **MoriCam.app**。退出旧版，将新应用移到「应用程序」并替换旧版，只保留一份。

### 接入腾讯会议

1. **首次使用**请安装 [OBS Studio](https://obsproject.com/download)，在 OBS 中点「启动虚拟摄像头」。如系统提示，在「系统设置 → 通用 → 登录项与扩展 → 摄像头扩展」允许 OBS。旧版系统按弹窗指引操作。授权后停止 OBS 输出并退出 OBS。
2. 打开 MoriCam，保持 Safari 控制页可见。点「启动虚拟摄像头」。以后开会可直接从这一步开始。
3. 打开腾讯会议「设置 → 视频」，选 **OBS Virtual Camera**。看到待机动物就接通了。

<a id="windows"></a>
## Windows 11 安装与接入

适用于 **Windows 11 x64（Intel 或 AMD）**。无需安装 OBS。安装程序未做商业签名，请核对来源和 SHA-256。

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

待机无需开相机。Windows 版首次使用追踪和虚拟背景时，会分别从 Google 下载模型并校验，缓存后可离线使用。画面在本机处理。**快速转头、遮挡或设备切换可能露出真人和房间，头套不能保证匿名。**

两端都已通过虚拟摄像头画面回读测试。真实摄像头接入腾讯会议的完整通话仍待验证。[排查问题](https://github.com/iur33/MoriCam/blob/main/docs/camera.md) · [反馈问题](https://github.com/iur33/MoriCam/issues) · [隐私说明](https://github.com/iur33/MoriCam/blob/main/SECURITY.md)

## 开源

首页只展示这份指南。源代码和开发文档在 [main 分支](https://github.com/iur33/MoriCam/tree/main)，请向 main 提交代码。自有代码和美术资源采用 [MIT 许可证](https://github.com/iur33/MoriCam/blob/main/LICENSE)。[第三方声明](https://github.com/iur33/MoriCam/blob/main/licenses/THIRD_PARTY.md)

```sh
git clone --branch main https://github.com/iur33/MoriCam.git
```
