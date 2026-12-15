#pragma once
// The service receives fixed-size NV12 pixels only. Never decode compressed
// input, open the real camera, or wait on a producer in the frame server.
class Feed {
  wil::unique_hfile reader;
  std::vector<BYTE> pixels;
  ULONGLONG last = 0;
  LONGLONG next = 0;
  wil::unique_handle timer{CreateWaitableTimerExW(
      nullptr, nullptr, CREATE_WAITABLE_TIMER_HIGH_RESOLUTION,
      TIMER_MODIFY_STATE | SYNCHRONIZE)};

public:
  Feed() : pixels(frameSize) { blank(); }
  void blank() {
    memset(pixels.data(), 16, width * height);
    memset(pixels.data() + width * height, 128, width * height / 2);
    last = 0;
  }
  void reset() {
    reader.reset();
    blank();
    next = 0;
  }
  HRESULT fill(IMFSample *sample) {
    auto clock = MFGetSystemTime();
    if (next > clock && next - clock <= 333334) {
      LARGE_INTEGER delay{};
      delay.QuadPart = clock - next;
      if (timer &&
          SetWaitableTimer(timer.get(), &delay, 0, nullptr, nullptr, FALSE))
        WaitForSingleObject(timer.get(), 45);
      else
        Sleep((DWORD)((next - clock) / 10000));
    }
    if (next == 0 || clock - next > 333333 || next - clock > 333334)
      next = clock;
    next += 333333;
    auto now = GetTickCount64();
    if (!reader)
      reader.reset(
          CreateFileW(pipeName, GENERIC_READ, 0, nullptr, OPEN_EXISTING,
                      SECURITY_SQOS_PRESENT | SECURITY_ANONYMOUS, nullptr));
    if (reader) {
      DWORD available = 0, got = 0;
      if (!PeekNamedPipe(reader.get(), nullptr, 0, nullptr, &available,
                         nullptr))
        reset();
      else if (available >= frameSize) {
        if (ReadFile(reader.get(), pixels.data(), frameSize, &got, nullptr) &&
            got == frameSize)
          last = now;
        else
          reset();
      }
    }
    if (last && now - last > 650)
      blank();
    wil::com_ptr_nothrow<IMFMediaBuffer> buffer;
    RETURN_IF_FAILED(sample->GetBufferByIndex(0, &buffer));
    wil::com_ptr_nothrow<IMF2DBuffer> image;
    if (SUCCEEDED(buffer.query_to(&image))) {
      RETURN_IF_FAILED(image->ContiguousCopyFrom(pixels.data(), frameSize));
    } else {
      BYTE *dst = nullptr;
      DWORD size = 0;
      RETURN_IF_FAILED(buffer->Lock(&dst, &size, nullptr));
      if (size >= frameSize)
        memcpy(dst, pixels.data(), frameSize);
      RETURN_IF_FAILED(buffer->Unlock());
      RETURN_HR_IF(MF_E_BUFFERTOOSMALL, size < frameSize);
    }
    RETURN_IF_FAILED(buffer->SetCurrentLength(frameSize));
    RETURN_IF_FAILED(sample->SetSampleTime(MFGetSystemTime()));
    return sample->SetSampleDuration(333333);
  }
};
