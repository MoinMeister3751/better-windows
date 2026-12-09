; Better Windows – NSIS-Installer (wird von scripts/build-installer.sh aus dist/win-unpacked gebaut)
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"

!ifndef VERSION
  !define VERSION "0.1.0"
!endif
!define APPNAME "Better Windows"
!define EXE "Better Windows.exe"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\BetterWindows"

Name "${APPNAME}"
OutFile "..\..\dist\BetterWindows-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Better Windows"
InstallDirRegKey HKCU "Software\BetterWindows" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "Better Windows ${VERSION} · moinmeister3751.de"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "${APPNAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "MoinMeister3751"
VIAddVersionKey "LegalCopyright" "MIT License"

!define MUI_ICON "..\icon.ico"
!define MUI_UNICON "..\icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "..\installerSidebar.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "..\installerSidebar.bmp"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Willkommen bei Better Windows"
!define MUI_WELCOMEPAGE_TEXT "Statusleiste, System-Mods und Live-Wallpaper in einer App.$\r$\n$\r$\nDer Installer richtet Better Windows für deinen Benutzer ein – Adminrechte sind nicht nötig.$\r$\n$\r$\nKlicke auf Weiter, um fortzufahren."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Better Windows jetzt starten"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "..\..\LICENSE"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

Function .onInit
  ; laufende Instanz beenden (Update)
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
FunctionEnd

Section "Better Windows (erforderlich)" SecMain
  SectionIn RO
  SetOutPath "$INSTDIR"
  File /r "..\..\dist\win-unpacked\*.*"
  File "..\icon.ico"
  WriteRegStr HKCU "Software\BetterWindows" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Better Windows"
  CreateShortCut "$SMPROGRAMS\Better Windows\Better Windows.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\Better Windows\Better Windows deinstallieren.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\icon.ico" 0
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "MoinMeister3751"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "URLInfoAbout" "https://moinmeister3751.de"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UNINST_KEY}" "EstimatedSize" $0
SectionEnd

Section "Desktop-Verknüpfung" SecDesktop
  CreateShortCut "$DESKTOP\Better Windows.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico" 0
SectionEnd

Section "Mit Windows starten" SecAutostart
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "BetterWindows" '"$INSTDIR\${EXE}" --hidden'
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "Die App mit Statusleiste, Mods, Wallpaper-Engine und Editor."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "Verknüpfung auf dem Desktop anlegen."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecAutostart} "Better Windows beim Anmelden automatisch im Hintergrund starten."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Sleep 800
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\Better Windows.lnk"
  RMDir /r "$SMPROGRAMS\Better Windows"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "BetterWindows"
  DeleteRegKey HKCU "${UNINST_KEY}"
  DeleteRegKey HKCU "Software\BetterWindows"
  ; Eigene Inhalte (%APPDATA%\Better Windows) bleiben erhalten
SectionEnd
