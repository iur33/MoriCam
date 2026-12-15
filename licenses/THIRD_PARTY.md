# Third-party software and model provenance

The [MIT license](../LICENSE) applies to MoriCam's own code and artwork. The upstream files downloaded by the build keep their own terms. The [manifest](../internal/assets/manifest.go) records exact URLs, archive members and SHA-256 digests. The source tree excludes the downloaded JavaScript, WebAssembly and model files. No external avatar model is needed.

| Component | Role and source | Terms and notices |
| --- | --- | --- |
| Three.js r174 | [Three.js](https://github.com/mrdoob/three.js/tree/r174), two minified ESM files from the official npm release | [MIT](three-LICENSE.txt), © 2010–2025 three.js authors |
| MediaPipe Tasks Vision 0.10.22-rc.20250304 | [Web runtime](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), JavaScript bundle and SIMD/non-SIMD WASM loaders and modules | [Apache-2.0](mediapipe-LICENSE.txt), [upstream repository](https://github.com/google-ai-edge/mediapipe) |
| Face Landmarker float16 v1 | [Google model bundle](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), used for face geometry and expressions | [Task documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker), [FaceMesh V2](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Face%20Mesh%20V2.pdf) and [Blendshape V2](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Blendshape%20V2.pdf) model cards |
| Selfie Segmenter (landscape) float16 v1 | [Google model](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite), optional local background replacement | [Model and task documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter). Confirm redistribution terms before publishing binaries. |
| Go standard library | [Go](https://go.dev/), built into the local executable | [Go license](Go-LICENSE.txt) |
| OBS Studio | [Browser source](https://obsproject.com/kb/browser-source) and [virtual camera](https://obsproject.com/kb/virtual-camera-guide), installed independently | [OBS license](https://github.com/obsproject/obs-studio/blob/master/COPYING). No OBS binary or plugin is packaged here. |

## Before distributing binaries

The two linked model cards state Apache-2.0. They do not by themselves establish the terms for every item in the combined task archive. This repository does not assign a new license to that archive. Local builds embed the downloaded model, metadata, runtime, and Go library. Confirm applicable redistribution rights, notices and attribution for the entire bundle and runtime before attaching executables to a public release. Include the relevant licenses, upstream notices and any required change statements. The build workflow only verifies builds and publishes no artifacts.

## References and tooling

- [bonsai/face-mesh](https://github.com/bonsai/face-mesh) for the browser landmark tracking approach and [Three.js facial animation example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_morphtargets_face.html) for rendering concepts.
- [OBS drag-and-drop parameters](https://obsproject.com/tools/browser-drag-and-drop) for configuring a browser source.
- [Playwright](https://github.com/microsoft/playwright), Chromium and [Sharp](https://github.com/lovell/sharp) are optional test and authoring tools. No browser binaries or test portraits are distributed.
- The four standby sheets are generated from the procedural meshes with [the renderer](../scripts/render-standby.cjs). The animated README previews use the same meshes and [idle poses](../public/standby.js). The screenshot shows the app's camera-free demo. OpenAI Codex assisted with code, documentation and testing.
