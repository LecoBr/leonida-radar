@echo off
rem Abre o Radar no Chrome; se nao houver, no Edge. So eles acompanham a pasta de saves ao vivo.
set "PAGINA=%~dp0index.html"
for %%N in (chrome.exe msedge.exe) do (
  for /f "tokens=2,*" %%A in ('reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\%%N" /ve 2^>nul ^| find "REG_SZ"') do (
    start "" "%%B" "%PAGINA%"
    exit /b
  )
)
start "" "%PAGINA%"
