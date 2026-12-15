// Adapted from smourier/VCamSample, MIT. See VCamSample-LICENSE.txt.
#pragma once

struct Activator : winrt::implements<Activator, CBaseAttributes<IMFActivate>> {
  // The 22000 SDK does not automatically expose base COM interfaces.
  int32_t query_interface_tearoff(winrt::guid const &id,
                                  void **object) const noexcept override {
    auto self = const_cast<Activator *>(this);
    if (id == winrt::guid_of<IMFAttributes>()) {
      auto ptr = static_cast<IMFAttributes *>(self);
      ptr->AddRef();
      *object = ptr;
      return S_OK;
    }
    return E_NOINTERFACE;
  }

public:
  // IMFActivate
  STDMETHOD(ActivateObject(REFIID riid, void **ppv));
  STDMETHOD(ShutdownObject)();
  STDMETHOD(DetachObject)();

public:
  Activator() {}

  HRESULT Initialize();

private:
private:
  winrt::com_ptr<MediaSource> _source;
};
