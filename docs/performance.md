# MoriCam 1.1 · 输出性能 / Output performance

[中文首页](../README.md) · [English overview](../README.en.md)

## 720p · Apple 芯片 Mac / Mac with Apple silicon

| 轮次 / Run | 模式 / Mode | FPS | CPU | 平均 / Mean MiB | 峰值 / Peak MiB |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 节能 / Eco | 14.8 | 7.8% | 1231 | 1257 |
| 2 | 流畅 / Smooth | 28.3 | 11.8% | 1330 | 1378 |
| 3 | 节能 / Eco | 14.8 | 7.5% | 1410 | 1434 |
| 4 | 流畅 / Smooth | 27.6 | 11.8% | 1517 | 1557 |

Chrome 159 · WebGL 2 / Metal

## 测量范围

- 用静态单人样图连续生成 1280 × 720 的模拟摄像头输入。启用追踪、3D 合成、Go 本机传输和独立输出页。
- 在同一浏览器会话中交替切换两种模式。每次切换后预热 2.5 秒，采样约 10 秒。只统计输出页实际绘制的合成帧。
- CPU 占比为测试进程树消耗的用户态和内核态 CPU 时间之和，除以采样时长与 CPU 核心数的乘积。内存为进程树每秒采样的 macOS 物理内存占用之和。统计包括 Go 测试进程、浏览器、自动化和采样工具。README 按 1024 MiB 换算为 1 GiB。
- 这几轮的内存占用随时间增加，样本不足以判断长时间开会的稳定占用。未计入真实摄像头、OBS、会议软件或虚拟背景。短时测试不代表实际通话帧率、功耗或延迟。

## Method

A static, single-face sample drove a simulated 1280 × 720 camera. The browser ran tracking, 3D compositing and the separate output viewer through the Go loopback relay. Each run used a 2.5-second warm-up followed by about 10 seconds of sampling in the same session. FPS counts composited frames actually drawn in the viewer.

CPU usage is total process-tree CPU time divided by the product of elapsed time and the CPU core count. Memory is the sum of macOS physical footprints sampled once per second, including the Go test process, automation, sampler and browser processes. Footprint grew over these short runs. Long-session memory use is unknown. These measurements exclude hardware capture, OBS, conferencing software and virtual backgrounds. They do not measure call quality, battery life or latency.
