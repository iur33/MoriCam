# MoriCam 1.2

**Camera on, face off? Open MoriCam and put on a 3D animal mask.**\
Join Tencent Meeting with a virtual camera. Blink or turn your head and your tabby follows along. Keep your room visible or switch to a virtual background. Step away and the tabby gently bobs its head in standby mode.

[简体中文](README.md) · [Camera setup](docs/camera.md) · [Contributing](CONTRIBUTING.md)

**[Download & install ↓](docs/install.md#download)　[Mac · Apple silicon · source only](docs/install.md#macos)　[Windows · x64](docs/install.md#windows)**

**Mac Direct** · [Build the Mac app from source](docs/install.md#macos) with `sh scripts/build-mac.sh` to use Safari and send frames directly to the OBS camera extension. Install OBS and approve its camera extension once. OBS Studio can stay closed afterwards. Unpackaged builds use an OBS browser source.

**Windows 11 x64** · Extract the [release](https://github.com/iur33/MoriCam/releases/latest), run MoriCam-Setup.exe as administrator, and open MoriCam from Start. Click **启动虚拟摄像头**, then select **MoriCam** in the meeting preview. No OBS required.

Mac builds fetch the models at build time. The [Windows installer](https://github.com/iur33/MoriCam/releases/latest) provides an app that fetches each model from Google on first use. Verified models are cached for offline use. Try the animated preview with your camera off. The controls are in Simplified Chinese.

| 1 · Tabby | 2 · Shiba Inu |
| :---: | :---: |
| [![Tabby turning and blinking](docs/animals/tabby.webp)](docs/animals/tabby.webp) | [![Shiba Inu tilting its head](docs/animals/shiba.webp)](docs/animals/shiba.webp) |
| **3 · Panda** | **4 · Capybara** |
| [![Panda blinking](docs/animals/panda.webp)](docs/animals/panda.webp) | [![Capybara balancing a mandarin](docs/animals/capybara.webp)](docs/animals/capybara.webp) |

These loops show standby mode. Select a preview to enlarge it. Press **1–4** in MoriCam to switch animals.

## Run from source

Install [Go 1.23 or newer](https://go.dev/dl/) and use a WebGL 2 browser. Mac opens Safari by default and Windows prefers Edge. In Terminal or PowerShell, run these commands from the extracted project root.

```sh
go run ./cmd/assets
go run .
```

The first command fetches pinned releases from npm and Google and verifies their SHA-256 hashes. Reruns reuse valid files in the ignored `public/vendor/` directory. Run `go run ./cmd/assets -check` to verify the files offline.

![MoriCam with a live preview on the left and animal, scale and position controls on the right](docs/preview.png)

Select the physical camera and click **开启摄像头**. Mirroring affects only your local live preview. The output is 1280 × 720.

- **Virtual background.** Select 薄荷 (mint) or 暮蓝 (blue) for local person segmentation. 关闭 (off, the default) shows your room. Turn off background effects in your meeting app and check the edges in preview.
- **Safari.** Allow camera access when prompted. Keep the controller visible to avoid background throttling. See [browser options](docs/install.md#macos).
- **Step away.** If the camera stalls or the tracker detects zero or multiple faces, the animal switches to animated standby. Three consecutive valid frames restore the live view.
- **Release the camera.** Press Esc in the control window. The animation continues. Re-enable the camera manually to go live again, including after a physical disconnection.
- **Stop sending video.** Turn off video in your meeting app or stop the OBS virtual camera. A loaded viewer can keep animating even after the controller closes.

## Use it in a call

**Webcam → MoriCam → system virtual camera → meeting app**

**Packaged Mac app** · Quit OBS Studio, click **启动虚拟摄像头** and preview **OBS Virtual Camera** in your meeting app. Click **停止虚拟摄像头** before switching to the browser-source workflow.

**Browser-source compatibility mode** · Open [OBS Studio](https://obsproject.com/download) after MoriCam. Create an empty scene and drag the green link under **接入腾讯会议** (**接入说明** on Mac) into the preview. Start the [virtual camera](https://obsproject.com/kb/virtual-camera-guide), select **OBS Virtual Camera** in your meeting app and keep your usual microphone.

**Can I also use a virtual background in Tencent Meeting?** Try it in preview first. Background removal can clip ears or whiskers, or erase the whole animal during standby. Turn your head and press Esc to check both modes. Disable background replacement or blur if either view looks wrong. [Setup and compatibility](docs/camera.md)

## Historical performance

These Chrome measurements predate Safari, Mac Direct and built-in virtual backgrounds.

We tested MoriCam 1.1 on a Mac with Apple silicon using simulated camera input. Each mode ran twice for 10 seconds. Frame rates count images drawn by the output page.

| Mode | Output | Total CPU capacity used | Memory |
| --- | ---: | ---: | ---: |
| Eco · 节能 | 14.8 fps | 7.5–7.8% | 1.20–1.38 GiB |
| Smooth · 流畅 | 27.6–28.3 fps | 11.8% | 1.30–1.48 GiB |

Includes the browser, inference, rendering, relay and test harness. OBS and the meeting app were outside the measurement. [Method and individual runs](docs/performance.md)

## Privacy and status

MoriCam processes video locally. The viewer receives only the composite. The app listens on `127.0.0.1:17643` and does not record video or ask for microphone access. Treat control and viewer links as private.

**The mask cannot guarantee anonymity.** Movement, occlusion, a missed second face or device switching can reveal people or the room. See [privacy and reporting](SECURITY.md).

The browser flow was tested on Apple silicon with simulated camera input. Windows 11 native camera output was read back using simulated input. Physical cameras, OBS and meeting clients, including virtual backgrounds, still need end-to-end testing.

## Credits and license

Developed with AI assistance using OpenAI Codex. The animal meshes are generated in [animals.js](public/animals.js). Google MediaPipe supplies the tracking model and Three.js renders the characters. OBS is an external application.

MoriCam's own code and artwork are available under the [MIT License](LICENSE). [Third-party notices](licenses/THIRD_PARTY.md) apply separately. Local builds embed the downloaded files. Review redistribution terms before sharing binaries.
