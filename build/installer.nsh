; Registra o Orbita como navegador no Windows (para aparecer em Configurações > Aplicativos padrão).
; Instalação por usuário: tudo em HKCU.
!macro customInstall
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita" "" "Orbita"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\DefaultIcon" "" "$INSTDIR\Orbita.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\shell\open\command" "" '"$INSTDIR\Orbita.exe"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities" "ApplicationName" "Orbita"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities" "ApplicationDescription" "Navegador pessoal leve"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities" "ApplicationIcon" "$INSTDIR\Orbita.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities\URLAssociations" "http" "OrbitaURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities\URLAssociations" "https" "OrbitaURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Orbita\Capabilities\StartMenu" "StartMenuInternet" "Orbita"
  WriteRegStr HKCU "Software\Classes\OrbitaURL" "" "Endereço da web (Orbita)"
  WriteRegStr HKCU "Software\Classes\OrbitaURL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\OrbitaURL\DefaultIcon" "" "$INSTDIR\Orbita.exe,0"
  WriteRegStr HKCU "Software\Classes\OrbitaURL\shell\open\command" "" '"$INSTDIR\Orbita.exe" "%1"'
  WriteRegStr HKCU "Software\RegisteredApplications" "Orbita" "Software\Clients\StartMenuInternet\Orbita\Capabilities"
!macroend

!macro customUnInstall
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\Orbita"
  DeleteRegKey HKCU "Software\Classes\OrbitaURL"
  DeleteRegValue HKCU "Software\RegisteredApplications" "Orbita"
!macroend
