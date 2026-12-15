// Adapted from smourier/VCamSample, MIT. See VCamSample-LICENSE.txt.
#pragma once

struct MediaStream;

struct MediaSource
    : winrt::implements<MediaSource, CBaseAttributes<IMFAttributes>,
                        IMFMediaSourceEx, IMFGetService, IKsControl,
                        IMFSampleAllocatorControl> {
  // The 22000 SDK does not automatically expose base COM interfaces.
  int32_t query_interface_tearoff(winrt::guid const &id,
                                  void **object) const noexcept override {
    auto self = const_cast<MediaSource *>(this);
    if (id == winrt::guid_of<IMFMediaSource>()) {
      auto ptr = static_cast<IMFMediaSource *>(self);
      ptr->AddRef();
      *object = ptr;
      return S_OK;
    }
    if (id == winrt::guid_of<IMFMediaEventGenerator>()) {
      auto ptr = static_cast<IMFMediaEventGenerator *>(self);
      ptr->AddRef();
      *object = ptr;
      return S_OK;
    }
    return E_NOINTERFACE;
  }

public:
  // IMFMediaEventGenerator
  STDMETHOD(BeginGetEvent)(IMFAsyncCallback *pCallback, IUnknown *punkState);
  STDMETHOD(EndGetEvent)(IMFAsyncResult *pResult, IMFMediaEvent **ppEvent);
  STDMETHOD(GetEvent)(DWORD dwFlags, IMFMediaEvent **ppEvent);
  STDMETHOD(QueueEvent)(MediaEventType met, REFGUID guidExtendedType,
                        HRESULT hrStatus, const PROPVARIANT *pvValue);

  // IMFMediaSource
  STDMETHOD(CreatePresentationDescriptor)(
      IMFPresentationDescriptor **ppPresentationDescriptor);
  STDMETHOD(GetCharacteristics)(DWORD *pdwCharacteristics);
  STDMETHOD(Pause)();
  STDMETHOD(Shutdown)();
  STDMETHOD(Start)(IMFPresentationDescriptor *pPresentationDescriptor,
                   const GUID *pguidTimeFormat,
                   const PROPVARIANT *pvarStartPosition);
  STDMETHOD(Stop)();

  // IMFMediaSourceEx
  STDMETHOD(GetSourceAttributes)(IMFAttributes **ppAttributes);
  STDMETHOD(GetStreamAttributes)(DWORD dwStreamIdentifier,
                                 IMFAttributes **ppAttributes);
  STDMETHOD(SetD3DManager)(IUnknown *pManager);

  // IMFMediaSource2 : we don't currently use it, change IMFMediaSourceEx to
  // IMFMediaSource2 to enable it
  STDMETHOD(SetMediaType)(DWORD dwStreamID, IMFMediaType *pMediaType);

  // IMFGetService
  STDMETHOD(GetService)(REFGUID guidService, REFIID riid, LPVOID *ppvObject);

  // IMFSampleAllocatorControl
  STDMETHOD(SetDefaultAllocator)(DWORD dwOutputStreamID, IUnknown *pAllocator);
  STDMETHOD(GetAllocatorUsage)(DWORD dwOutputStreamID, DWORD *pdwInputStreamID,
                               MFSampleAllocatorUsage *peUsage);

  // IKsControl
  STDMETHOD_(NTSTATUS, KsProperty)(PKSPROPERTY Property, ULONG PropertyLength,
                                   LPVOID PropertyData, ULONG DataLength,
                                   ULONG *BytesReturned);
  STDMETHOD_(NTSTATUS, KsMethod)(PKSMETHOD Method, ULONG MethodLength,
                                 LPVOID MethodData, ULONG DataLength,
                                 ULONG *BytesReturned);
  STDMETHOD_(NTSTATUS, KsEvent)(PKSEVENT Event, ULONG EventLength,
                                LPVOID EventData, ULONG DataLength,
                                ULONG *BytesReturned);

public:
  MediaSource() : _streams(_numStreams) {
    for (auto i = 0; i < _numStreams; i++) {
      auto stream = winrt::make_self<MediaStream>();
      THROW_IF_FAILED(stream->Initialize(this, i));
      _streams[i].attach(
          stream.detach()); // this is needed because of wil+winrt mumbo-jumbo,
                            // as "_streams[i] = stream.detach()" just cause one
                            // extra AddRef
    }
  }

  HRESULT Initialize(IMFAttributes *attributes);

private:
  int GetStreamIndexById(DWORD id);

private:
  const int _numStreams = 1; // 1 stream for now
  winrt::slim_mutex _lock;
  winrt::com_array<wil::com_ptr_nothrow<MediaStream>> _streams;
  wil::com_ptr_nothrow<IMFMediaEventQueue> _queue;
  wil::com_ptr_nothrow<IMFPresentationDescriptor> _descriptor;
};
