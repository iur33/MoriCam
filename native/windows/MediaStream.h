// Adapted from smourier/VCamSample, MIT. See VCamSample-LICENSE.txt.
#pragma once

struct MediaStream
    : winrt::implements<MediaStream, CBaseAttributes<IMFAttributes>,
                        IMFMediaStream2, IKsControl> {
  // The 22000 SDK does not automatically expose base COM interfaces.
  int32_t query_interface_tearoff(winrt::guid const &id,
                                  void **object) const noexcept override {
    auto self = const_cast<MediaStream *>(this);
    if (id == winrt::guid_of<IMFMediaStream>()) {
      auto ptr = static_cast<IMFMediaStream *>(self);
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

  // IMFMediaStream
  STDMETHOD(GetMediaSource)(IMFMediaSource **ppMediaSource);
  STDMETHOD(GetStreamDescriptor)(IMFStreamDescriptor **ppStreamDescriptor);
  STDMETHOD(RequestSample)(IUnknown *pToken);

  // IMFMediaStream2
  STDMETHOD(SetStreamState)(MF_STREAM_STATE value);
  STDMETHOD(GetStreamState)(MF_STREAM_STATE *value);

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
  MediaStream()
      : _index(0), _state(MF_STREAM_STATE_STOPPED), _format(GUID_NULL) {}

  HRESULT Initialize(IMFMediaSource *source, int index);
  HRESULT SetAllocator(IUnknown *allocator);
  MFSampleAllocatorUsage GetAllocatorUsage();
  HRESULT SetD3DManager(IUnknown *manager);
  HRESULT Start(IMFMediaType *type);
  HRESULT Stop();
  void Shutdown();

private:
  winrt::slim_mutex _lock;
  MF_STREAM_STATE _state;
  Feed _feed;
  GUID _format;
  wil::com_ptr_nothrow<IMFStreamDescriptor> _descriptor;
  wil::com_ptr_nothrow<IMFMediaEventQueue> _queue;
  wil::com_ptr_nothrow<IMFMediaSource> _source;
  wil::com_ptr_nothrow<IMFVideoSampleAllocatorEx> _allocator;
  int _index;
};
