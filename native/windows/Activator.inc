// Adapted from smourier/VCamSample, MIT. See VCamSample-LICENSE.txt.
HRESULT Activator::Initialize() {
  return SetGUID(MFT_TRANSFORM_CLSID_Attribute, MoriSource);
}

STDMETHODIMP Activator::ActivateObject(REFIID riid, void **ppv) try {
  RETURN_HR_IF_NULL(E_POINTER, ppv);
  *ppv = nullptr;
  if (!_source) {
    auto source = winrt::make_self<MediaSource>();
    HRESULT hr = source->Initialize(this);
    if (FAILED(hr)) {
      source->Shutdown();
      return hr;
    }
    _source = source;
  }
  return _source->QueryInterface(riid, ppv);
}
CATCH_RETURN()

STDMETHODIMP Activator::ShutdownObject() {
  if (_source)
    _source->Shutdown();
  _source = nullptr;
  return S_OK;
}
STDMETHODIMP Activator::DetachObject() {
  _source = nullptr;
  return S_OK;
}
