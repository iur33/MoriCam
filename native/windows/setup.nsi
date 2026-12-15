Unicode true
ManifestSupportedOS all
ManifestDPIAware true
Name "MoriCam 1.2.0"
OutFile "${OUT}"
SetCompressor zlib
!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"
!ifdef TEST_INSTALL
  RequestExecutionLevel user
  !define HIVE HKCU
  !define SOURCE "Software\MoriCamSetupCheck\InprocServer32"
  !define REMOVE "Software\MoriCamSetupCheck\Uninstall"
  !define ROOT "$LOCALAPPDATA\MoriCamSetupCheck"
!else
  RequestExecutionLevel admin
  !define HIVE HKLM
  !define SOURCE "Software\Classes\CLSID\{C0811882-8B1D-4F01-BDD0-2859E2E0DE16}\InprocServer32"
  !define REMOVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\MoriCam"
  !define ROOT "$PROGRAMFILES64\MoriCam"
!endif
!define DLL "MoriCamSource-${DLL_ID}.dll"
Page license
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
LoadLanguageFile "${NSISDIR}\Contrib\Language files\SimpChinese.nlf"
LicenseData "${PAYLOAD}/LICENSE"
LicenseText "请关闭旧版 MoriCam。将安装程序并注册 Windows 虚拟摄像头组件。首次使用人脸追踪和虚拟背景时从 Google 下载模型，画面在本机处理。" "安装"

Function .onInit
  ${IfNot} ${IsNativeAMD64}
  ${OrIfNot} ${AtLeastWin11}
    MessageBox MB_ICONSTOP "需要 Windows 11 x64。"
    Abort
  ${EndIf}
  SetRegView 64
  StrCpy $INSTDIR "${ROOT}"
  ReadRegStr $0 ${HIVE} "${SOURCE}" ""
  ${If} $0 != ""
  ${AndIf} $0 != "$INSTDIR\${DLL}"
    MessageBox MB_ICONSTOP "摄像头组件已被占用。请先卸载旧版 MoriCam。"
    Abort
  ${EndIf}
FunctionEnd

Section
  !ifndef TEST_INSTALL
    SetShellVarContext all
  !endif
  SetRegView 64
  SetOutPath "$INSTDIR\bin"
  File "${PAYLOAD}/bin/MoriCam.exe"
  File "${PAYLOAD}/bin/MoriCamOutput.exe"
  SetOutPath "$INSTDIR\Resources\idle"
  File "${PAYLOAD}/idle/*.jpg"
  SetOutPath "$INSTDIR\licenses"
  File "${PAYLOAD}/licenses/*.txt"
  File "${PAYLOAD}/licenses/THIRD_PARTY.md"
  SetOutPath "$INSTDIR"
  File "${PAYLOAD}/LICENSE"
  File "${PAYLOAD}/Guide.txt"
  File "/oname=${DLL}" "${PAYLOAD}/MoriCamSource.dll"
  ClearErrors
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr ${HIVE} "${SOURCE}" "ThreadingModel" "Both"
  WriteRegStr ${HIVE} "${SOURCE}" "" "$INSTDIR\${DLL}"
  WriteRegStr ${HIVE} "${REMOVE}" "DisplayName" "MoriCam"
  WriteRegStr ${HIVE} "${REMOVE}" "DisplayVersion" "1.2.0"
  WriteRegStr ${HIVE} "${REMOVE}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr ${HIVE} "${REMOVE}" "DisplayIcon" "$INSTDIR\bin\MoriCam.exe"
  !ifndef TEST_INSTALL
    CreateShortcut "$SMPROGRAMS\MoriCam.lnk" "$INSTDIR\bin\MoriCam.exe"
  !endif
  IfErrors 0 +3
    MessageBox MB_ICONSTOP "注册未完成。请运行安装目录中的 Uninstall.exe 后重试。"
    Abort
SectionEnd

Section "Uninstall"
  SetRegView 64
  !ifndef TEST_INSTALL
    SetShellVarContext all
  !endif
  StrCpy $INSTDIR "${ROOT}"
  ReadRegStr $0 ${HIVE} "${SOURCE}" ""
  ${If} $0 == "$INSTDIR\${DLL}"
    DeleteRegKey ${HIVE} "${SOURCE}"
    !ifndef TEST_INSTALL
      DeleteRegKey /ifempty HKLM "Software\Classes\CLSID\{C0811882-8B1D-4F01-BDD0-2859E2E0DE16}"
    !endif
  ${EndIf}
  DeleteRegKey ${HIVE} "${REMOVE}"
  !ifdef TEST_INSTALL
    DeleteRegKey /ifempty HKCU "Software\MoriCamSetupCheck"
  !else
    Delete "$SMPROGRAMS\MoriCam.lnk"
  !endif
  Delete "$INSTDIR\bin\MoriCam.exe"
  Delete "$INSTDIR\bin\MoriCamOutput.exe"
  Delete /REBOOTOK "$INSTDIR\${DLL}"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\Guide.txt"
  !include "${PAYLOAD}/remove-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR\licenses"
  RMDir "$INSTDIR\bin"
  RMDir "$INSTDIR\Resources\idle"
  RMDir "$INSTDIR\Resources"
  RMDir "$INSTDIR"
SectionEnd
