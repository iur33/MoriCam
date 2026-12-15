#pragma once
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
// clang-format off
#include <windows.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfvirtualcamera.h>
#include <mferror.h>
#include <propvarutil.h>
#include <initguid.h>
#include <ks.h>
#include <ksproxy.h>
#include <ksmedia.h>
#include <string>
#include <cassert>
#include <vector>
#include <wil/result.h>
#include <wil/com.h>
#include <wil/resource.h>
// clang-format on

inline constexpr GUID MoriSource = {
    0xc0811882,
    0x8b1d,
    0x4f01,
    {0xbd, 0xd0, 0x28, 0x59, 0xe2, 0xe0, 0xde, 0x16}};
inline constexpr wchar_t MoriCLSID[] =
    L"{C0811882-8B1D-4F01-BDD0-2859E2E0DE16}";
inline constexpr wchar_t pipeName[] = LR"(\\.\pipe\MoriCam-C0811882-v1)";
constexpr DWORD width = 1280, height = 720, frameSize = width * height * 3 / 2;
