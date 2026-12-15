#include "Camera.h"
#include <cstdio>
#include <mfreadwrite.h>
HRESULT probe() {
  wil::com_ptr_nothrow<IMFAttributes> a;
  RETURN_IF_FAILED(MFCreateAttributes(&a, 1));
  RETURN_IF_FAILED(a->SetGUID(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE,
                              MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID));
  IMFActivate **devs = nullptr;
  UINT32 count = 0;
  RETURN_IF_FAILED(MFEnumDeviceSources(a.get(), &devs, &count));
  auto cleanup = wil::scope_exit([&] {
    for (UINT i = 0; i < count; i++)
      devs[i]->Release();
    CoTaskMemFree(devs);
  });
  for (UINT32 i = 0; i < count; i++) {
    WCHAR name[256] = {};
    if (FAILED(devs[i]->GetString(MF_DEVSOURCE_ATTRIBUTE_FRIENDLY_NAME, name,
                                  256, nullptr)))
      continue;
    if (wcsncmp(name, L"MoriCam", 7))
      continue;
    char label[1024] = {};
    WideCharToMultiByte(CP_UTF8, 0, name, -1, label, sizeof(label), nullptr,
                        nullptr);
    printf("found %s\n", label);
    fflush(stdout);
    wil::com_ptr_nothrow<IMFMediaSource> src;
    RETURN_IF_FAILED(devs[i]->ActivateObject(IID_PPV_ARGS(&src)));
    auto shutdown = wil::scope_exit([&] {
      src->Shutdown();
      devs[i]->ShutdownObject();
    });
    wil::com_ptr_nothrow<IMFSourceReader> reader;
    RETURN_IF_FAILED(
        MFCreateSourceReaderFromMediaSource(src.get(), nullptr, &reader));
    wil::com_ptr_nothrow<IMFMediaType> mt;
    RETURN_IF_FAILED(
        reader->GetCurrentMediaType(MF_SOURCE_READER_FIRST_VIDEO_STREAM, &mt));
    UINT32 w = 0, h = 0;
    RETURN_IF_FAILED(MFGetAttributeSize(mt.get(), MF_MT_FRAME_SIZE, &w, &h));
    printf("size %ux%u\n", w, h);
    fflush(stdout);
    RETURN_HR_IF(E_FAIL, w != width || h != height);
    auto start = GetTickCount64();
    unsigned frames = 0, changes = 0, last = 0;
    for (int j = 0; j < 140 && frames < 120; j++) {
      DWORD flags = 0;
      wil::com_ptr_nothrow<IMFSample> sample;
      RETURN_IF_FAILED(reader->ReadSample(MF_SOURCE_READER_FIRST_VIDEO_STREAM,
                                          0, nullptr, &flags, nullptr,
                                          &sample));
      RETURN_HR_IF(E_FAIL, (flags & (MF_SOURCE_READERF_ERROR |
                                     MF_SOURCE_READERF_ENDOFSTREAM)) != 0);
      if (!sample)
        continue;
      wil::com_ptr_nothrow<IMFMediaBuffer> buffer;
      RETURN_IF_FAILED(sample->ConvertToContiguousBuffer(&buffer));
      BYTE *data = nullptr;
      DWORD used = 0;
      RETURN_IF_FAILED(buffer->Lock(&data, nullptr, &used));
      unsigned hash = 0;
      for (DWORD k = 0; k < used; k += 313)
        hash = hash * 31 + data[k];
      if (frames > 0 && last != hash)
        changes++;
      if (frames % 30 == 0)
        printf("frame %u bytes %lu luma %d\n", frames, used,
               used ? data[0] : 0);
      buffer->Unlock();
      last = hash;
      frames++;
    }
    printf("frames %u changes %u fps %.1f\n", frames, changes,
           frames * 1000.0 / (GetTickCount64() - start + 1));
    return changes > 10 ? S_OK : E_FAIL;
  }
  return HRESULT_FROM_WIN32(ERROR_NOT_FOUND);
}
int main() {
  CoInitializeEx(nullptr, COINIT_MULTITHREADED);
  MFStartup(MF_VERSION);
  auto hr = probe();
  MFShutdown();
  CoUninitialize();
  if (FAILED(hr))
    fprintf(stderr, "Probe error 0x%08lx\n", hr);
  return FAILED(hr) ? 1 : 0;
}
