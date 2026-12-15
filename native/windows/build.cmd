@echo off
setlocal
cd /d "%~dp0"
if not defined VSCMD_VER (
 for /f "usebackq tokens=*" %%v in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do call "%%v\VC\Auxiliary\Build\vcvars64.bat"
)
if not exist wil.zip curl.exe -fsSL https://api.nuget.org/v3-flatcontainer/microsoft.windows.implementationlibrary/1.0.250325.1/microsoft.windows.implementationlibrary.1.0.250325.1.nupkg -o wil.zip
powershell.exe -NoProfile -Command "if ((Get-FileHash -LiteralPath 'wil.zip').Hash -ne 'B3E3AC9077C4F5F96BD8F90785BCAE47BAC6BA9688D896CD04422C8972EC5B2B') { exit 1 }" || exit /b 1
tar xf wil.zip include || exit /b 1
set OPT=/nologo /experimental:deterministic /pathmap:"%CD%"=MoriCam /utf-8 /std:c++20 /EHsc /MT /O2 /DNDEBUG /DUNICODE /D_UNICODE /Iinclude /guard:cf
set LIBS=ole32.lib oleaut32.lib advapi32.lib propsys.lib windowsapp.lib mfuuid.lib mfplat.lib mf.lib mfsensorgroup.lib mfreadwrite.lib windowscodecs.lib ksuser.lib strmiids.lib
cl %OPT% /LD Source.cpp /Fe:MoriCamSource.dll /link /DEF:Camera.def %LIBS% /guard:cf || exit /b 1
if exist Output.cpp cl %OPT% Output.cpp /Fe:MoriCamOutput.exe /link %LIBS% /guard:cf || exit /b 1
if exist Probe.cpp cl %OPT% Probe.cpp /Fe:Probe.exe /link %LIBS% /guard:cf || exit /b 1
