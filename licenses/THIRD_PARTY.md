# Third-party software and model provenance

The [MIT license](../LICENSE) applies to MoriCam's own code and artwork. The upstream files downloaded by the build keep their own terms. The [manifest](../internal/assets/manifest.go) records exact URLs, archive members and SHA-256 digests. The source tree excludes the downloaded JavaScript, WebAssembly and model files. No external avatar model is needed.

| Component | Role and source | Terms and notices |
| --- | --- | --- |
| Three.js r174 | [Three.js](https://github.com/mrdoob/three.js/tree/r174), two minified ESM files from the official npm release | [MIT](three-LICENSE.txt), © 2010–2025 three.js authors |
| MediaPipe Tasks Vision 0.10.22-rc.20250304 | [Web runtime](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), JavaScript bundle and SIMD/non-SIMD WASM loaders and modules | [Apache-2.0](mediapipe-LICENSE.txt), [upstream repository](https://github.com/google-ai-edge/mediapipe) |
| Face Landmarker float16 v1 | [Google model bundle](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), used for face geometry and expressions | [Task documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker), [FaceMesh V2](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Face%20Mesh%20V2.pdf) and [Blendshape V2](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Blendshape%20V2.pdf) model cards |
| Selfie Segmenter (landscape) float16 v1 | [Google model](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite), optional local background replacement | [Model and task documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter). |
| Go standard library | [Go](https://go.dev/), built into the local executable | [Go license](Go-LICENSE.txt) |
| OBS Studio | [Browser source](https://obsproject.com/kb/browser-source) and [virtual camera](https://obsproject.com/kb/virtual-camera-guide), installed independently | [OBS license](https://github.com/obsproject/obs-studio/blob/master/COPYING). No OBS binary or plugin is packaged here. |

## Release builds

Public packages use the Go build tag `release` and exclude both model files. The first request for each feature downloads its unchanged model directly from Google and verifies its SHA-256 digest. The JavaScript and WebAssembly runtimes are distributed unmodified with the licenses above. Ordinary local builds embed the models and are for local use.

The Windows camera adapts COM activation, attribute helpers and stream handling from [VCamSample](https://github.com/smourier/VCamSample/tree/58b6d4b0e0c2c97fdffd66d23e7c8da6b89f570d) by Simon Mourier, with a single NV12 stream and local pipe. See [the MIT license](../native/windows/VCamSample-LICENSE.txt). It uses Microsoft WIL 1.0.250325.1 ([license](../native/windows/WIL-LICENSE.txt), [notices](../native/windows/WIL-NOTICES.txt)). The installer uses [NSIS](https://nsis.sourceforge.io/) and zlib. The Windows package includes these notices in its licenses directory.

## References and tooling

- [bonsai/face-mesh](https://github.com/bonsai/face-mesh) for the browser landmark tracking approach and [Three.js facial animation example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_morphtargets_face.html) for rendering concepts.
- [OBS drag-and-drop parameters](https://obsproject.com/tools/browser-drag-and-drop) for configuring a browser source.
- [Playwright](https://github.com/microsoft/playwright), Chromium and [Sharp](https://github.com/lovell/sharp) are optional test and authoring tools. No browser binaries or test portraits are distributed.
- The four standby sheets are generated from the procedural meshes with [the renderer](../scripts/render-standby.cjs). The animated README previews use the same meshes and [idle poses](../public/standby.js). The screenshot shows the app's camera-free demo. OpenAI Codex assisted with code, documentation and testing.
