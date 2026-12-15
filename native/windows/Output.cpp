#include "Camera.h"
#include <cstdio>
#include <fcntl.h>
#include <io.h>
#include <sddl.h>
#include <wincodec.h>

struct Decoder {
  wil::com_ptr_nothrow<IWICImagingFactory> factory;
  std::vector<BYTE> rgb = std::vector<BYTE>(width * height * 3);
  HRESULT convert(std::vector<BYTE> &jpg, BYTE *dst) {
    wil::com_ptr_nothrow<IWICStream> stream;
    RETURN_IF_FAILED(factory->CreateStream(&stream));
    RETURN_IF_FAILED(
        stream->InitializeFromMemory(jpg.data(), (DWORD)jpg.size()));
    wil::com_ptr_nothrow<IWICBitmapDecoder> decoder;
    RETURN_IF_FAILED(factory->CreateDecoderFromStream(
        stream.get(), nullptr, WICDecodeMetadataCacheOnDemand, &decoder));
    wil::com_ptr_nothrow<IWICBitmapFrameDecode> frame;
    RETURN_IF_FAILED(decoder->GetFrame(0, &frame));
    UINT w = 0, h = 0;
    RETURN_IF_FAILED(frame->GetSize(&w, &h));
    RETURN_HR_IF(E_INVALIDARG, w != width || h != height);
    wil::com_ptr_nothrow<IWICBitmapSource> pixels;
    RETURN_IF_FAILED(WICConvertBitmapSource(GUID_WICPixelFormat24bppBGR,
                                            frame.get(), &pixels));
    RETURN_IF_FAILED(
        pixels->CopyPixels(nullptr, width * 3, (UINT)rgb.size(), rgb.data()));
    // BT.601 limited-range NV12 with 2x2 chroma subsampling.
    BYTE *uv = dst + width * height;
    for (unsigned y = 0; y < height; y += 2)
      for (unsigned x = 0; x < width; x += 2) {
        int sr = 0, sg = 0, sb = 0;
        for (unsigned dy = 0; dy < 2; dy++)
          for (unsigned dx = 0; dx < 2; dx++) {
            unsigned i = (y + dy) * width + x + dx;
            int b = rgb[3 * i], g = rgb[3 * i + 1], r = rgb[3 * i + 2];
            sr += r;
            sg += g;
            sb += b;
            dst[i] = (BYTE)(16 + ((66 * r + 129 * g + 25 * b + 128) >> 8));
          }
        *uv++ = (BYTE)(128 + ((-38 * sr - 74 * sg + 112 * sb + 512) >> 10));
        *uv++ = (BYTE)(128 + ((112 * sr - 94 * sg - 18 * sb + 512) >> 10));
      }
    return S_OK;
  }
};

HRESULT run(bool demo) {
  // Only the local frame service and system can read. No remote clients.
  PSECURITY_DESCRIPTOR sd = nullptr;
  RETURN_IF_WIN32_BOOL_FALSE(
      ConvertStringSecurityDescriptorToSecurityDescriptorW(
          L"D:P(A;;GR;;;LS)(A;;GR;;;SY)", SDDL_REVISION_1, &sd, nullptr));
  SECURITY_ATTRIBUTES sa{sizeof(sa), sd, FALSE};
  wil::unique_hfile pipe(CreateNamedPipeW(
      pipeName, PIPE_ACCESS_OUTBOUND | FILE_FLAG_FIRST_PIPE_INSTANCE,
      PIPE_TYPE_MESSAGE | PIPE_READMODE_BYTE | PIPE_NOWAIT |
          PIPE_REJECT_REMOTE_CLIENTS,
      1, frameSize, 0, 0, &sa));
  auto err = GetLastError();
  LocalFree(sd);
  RETURN_HR_IF(HRESULT_FROM_WIN32(err), !pipe);
  Decoder decoder;
  RETURN_IF_FAILED(CoCreateInstance(CLSID_WICImagingFactory, nullptr,
                                    CLSCTX_INPROC_SERVER,
                                    IID_PPV_ARGS(&decoder.factory)));
  wil::com_ptr_nothrow<IMFVirtualCamera> camera;
  RETURN_IF_FAILED(MFCreateVirtualCamera(
      MFVirtualCameraType_SoftwareCameraSource, MFVirtualCameraLifetime_Session,
      MFVirtualCameraAccess_CurrentUser, L"MoriCam", MoriCLSID, nullptr, 0,
      &camera));
  RETURN_IF_FAILED(camera->Start(nullptr));
  auto stop = wil::scope_exit([&] {
    camera->Stop();
    camera->Shutdown();
  });
  puts("READY");
  fflush(stdout);
  std::vector<BYTE> jpg, pixels(frameSize, 128);
  bool connected = false;
  DWORD delivered = 0;
  for (unsigned i = 0;; i++) {
    if (demo) {
      if (i >= 320)
        break;
      Sleep(33);
    } else {
      BYTE b[4];
      if (fread(b, 1, 4, stdin) != 4)
        break;
      DWORD n = ((DWORD)b[0] << 24) | ((DWORD)b[1] << 16) | (b[2] << 8) | b[3];
      RETURN_HR_IF(E_INVALIDARG, n < 4 || n > 3000000);
      jpg.resize(n);
      if (fread(jpg.data(), 1, n, stdin) != n)
        break;
    }
    if (!connected) {
      if (ConnectNamedPipe(pipe.get(), nullptr))
        continue;
      auto status = GetLastError();
      if (status == ERROR_NO_DATA)
        DisconnectNamedPipe(pipe.get());
      if (status != ERROR_PIPE_CONNECTED)
        continue;
      connected = true;
    }
    if (demo)
      memset(pixels.data(), 40 + i % 160, width * height);
    else if (FAILED(decoder.convert(jpg, pixels.data())))
      continue;
    DWORD bytes = 0;
    if (!WriteFile(pipe.get(), pixels.data(), frameSize, &bytes, nullptr)) {
      auto status = GetLastError();
      if (status == ERROR_NO_DATA || status == ERROR_BROKEN_PIPE ||
          status == ERROR_PIPE_NOT_CONNECTED) {
        DisconnectNamedPipe(pipe.get());
        connected = false;
      }
    } else if (bytes == frameSize)
      delivered++;
  }
  if (demo)
    printf("delivered=%lu\n", delivered);
  return S_OK;
}
int main(int argc, char **argv) {
  _setmode(_fileno(stdin), _O_BINARY);
  HRESULT hr = CoInitializeEx(nullptr, COINIT_MULTITHREADED);
  if (SUCCEEDED(hr)) {
    hr = MFStartup(MF_VERSION);
    if (SUCCEEDED(hr)) {
      hr = run(argc == 2 && strcmp(argv[1], "--pattern") == 0);
      MFShutdown();
    }
    CoUninitialize();
  }
  if (FAILED(hr))
    fprintf(stderr, "MoriCam camera error: 0x%08lx\n", hr);
  return FAILED(hr) ? 1 : 0;
}
