; Version 1.0.0 was installed under the name "quick-translate". The name decides the install folder, the shortcuts and
; the entry in the list of installed apps, so without this both versions would stay installed next to each other.
!define OLD_NAME "quick-translate"
!define OLD_UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${OLD_NAME}"

Var OldDir
Var OldStartMenu
Var OldDesktop

!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $OldDir SHCTX "${OLD_UNINSTKEY}" "InstallLocation"
  ${If} $OldDir != ""
    ; The folder is stored in quotes.
    StrCpy $0 $OldDir 1
    ${If} $0 == '"'
      StrCpy $OldDir $OldDir -1 1
    ${EndIf}

    StrCpy $OldStartMenu 0
    StrCpy $OldDesktop 0
    ${If} ${FileExists} "$SMPROGRAMS\${OLD_NAME}.lnk"
      StrCpy $OldStartMenu 1
    ${EndIf}
    ${If} ${FileExists} "$DESKTOP\${OLD_NAME}.lnk"
      StrCpy $OldDesktop 1
    ${EndIf}

    ; /UPDATE keeps the settings and the autostart entry. With _?= the uninstaller runs in place and can be waited for,
    ; but cannot delete itself.
    ${If} ${FileExists} "$OldDir\uninstall.exe"
      ExecWait '"$OldDir\uninstall.exe" /S /UPDATE _?=$OldDir'
      Delete "$OldDir\uninstall.exe"
      RMDir "$OldDir"
    ${EndIf}
    ${IfNot} ${FileExists} "$OldDir\${OLD_NAME}.exe"
      DeleteRegKey SHCTX "${OLD_UNINSTKEY}"
      DeleteRegKey SHCTX "Software\${OLD_NAME}\${OLD_NAME}"
      DeleteRegKey /ifempty SHCTX "Software\${OLD_NAME}"
      Delete "$SMPROGRAMS\${OLD_NAME}.lnk"
      Delete "$DESKTOP\${OLD_NAME}.lnk"
    ${EndIf}
    ClearErrors
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; An update does not create shortcuts: replace the ones of the old name.
  ${If} $OldDir != ""
  ${AndIf} $UpdateMode = 1
    ${If} $OldStartMenu = 1
      CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    ${EndIf}
    ${If} $OldDesktop = 1
      CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ; The autostart entry still has the old name, see main.rs.
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${OLD_NAME}"
  ${EndIf}
!macroend
