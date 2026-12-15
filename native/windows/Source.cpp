// Adapted from smourier/VCamSample, MIT. See VCamSample-LICENSE.txt.
// clang-format off
#include "Camera.h"
#include <winrt/base.h>
#include "Feed.h"
#include "MFTools.h"
#include "MediaStream.h"
#include "MediaSource.h"
#include "Activator.h"
#include "MediaStream.inc"
#include "MediaSource.inc"
#include "Activator.inc"
// clang-format on

struct ClassFactory : winrt::implements<ClassFactory, IClassFactory> {
  STDMETHODIMP CreateInstance(IUnknown *outer, GUID const &riid,
                              void **result) noexcept final try {
    RETURN_HR_IF_NULL(E_POINTER, result);
    *result = nullptr;
    if (outer)
      RETURN_HR(CLASS_E_NOAGGREGATION);

    auto vcam = winrt::make_self<Activator>();
    RETURN_IF_FAILED(vcam->Initialize());
    return vcam->QueryInterface(riid, result);
  }
  CATCH_RETURN()

  STDMETHODIMP LockServer(BOOL) noexcept final try { return S_OK; }
  CATCH_RETURN()
};

__control_entrypoint(DllExport) STDAPI DllCanUnloadNow() {
  if (winrt::get_module_lock()) {
    return S_FALSE;
  }

  return S_OK;
}

_Check_return_ STDAPI DllGetClassObject(_In_ REFCLSID rclsid, _In_ REFIID riid,
                                        _Outptr_ LPVOID FAR *ppv) try {
  RETURN_HR_IF_NULL(E_POINTER, ppv);
  *ppv = nullptr;

  if (rclsid == MoriSource)
    return winrt::make_self<ClassFactory>()->QueryInterface(riid, ppv);

  RETURN_HR(E_NOINTERFACE);
}
CATCH_RETURN()
