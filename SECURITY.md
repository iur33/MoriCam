# Privacy and security

MoriCam is designed for one trusted local desktop user. It binds to IPv4 loopback on port 17643. Do not expose that port through a tunnel, reverse proxy or shared host. Local software running with access to your account may be able to read configuration files, browser data or launch arguments.

## Data flow

- Public builds download two models on first use from storage.googleapis.com over HTTPS, one per feature. Google receives the connection metadata including the IP address. Requests contain no camera frames or local access keys. Verified models are cached under MoriCam/Models in the user cache directory.
- The Windows installer registers a Media Foundation source under Program Files. Only installation and removal require elevation. The helper creates a current-user session camera and sends composite NV12 frames to the local Windows camera service. Stop meeting video before stopping the virtual camera because applications may switch inputs.

- A user gesture starts the camera. The browser handles source frames and local tracking. The app does not request a microphone or save recordings. The relay temporarily keeps the latest composited JPEG in memory. New viewers cannot retrieve an expired frame.
- In the packaged Mac app, the controller can start a signed local helper. It receives composite frames over a pipe and writes to OBS Virtual Camera. Other local apps with camera access may receive that video. Stop output before leaving the app.
- The controller link changes on startup. The viewer link includes a separate persistent viewing key so OBS can reuse it. Both links are private. Avoid sharing browser history, scene exports, diagnostic dumps or screenshots of URLs.
- To revoke a leaked viewer link, exit MoriCam, remove only its **view.key** file from the MoriCam user configuration folder and restart. On macOS that folder is under **Library/Application Support** in your home folder. On Windows it is under **%AppData%**. Replace the link in OBS and close old viewer tabs.
- Camera access, browser profile data and OBS settings are managed by those applications. Safari uses its normal website data and permissions. Optional person segmentation runs locally and can miss parts of the room. The dedicated Chromium launcher profile lives in the user's cache directory under **MoriCam/Browser**. The fallback launcher may use the default browser profile.
- Tracking can miss a face, cover the wrong person or show hair, clothing and identifiable surroundings. A camera outage can leave the last picture visible briefly before standby. Use the physical camera switch or disable meeting video if disclosure would matter.

## Reporting

Use private vulnerability reporting on the project host if enabled, or a private maintainer contact listed there. Describe the affected version, operating system and impact with synthetic data. Keep live URLs, keys, face images, meeting details and working exploits out of public reports.
