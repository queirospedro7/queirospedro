@echo off
setlocal
title Pedro Queiros - Portfolio
pushd "%~dp0" || goto erro

where node.exe >nul 2>&1 || goto falta_node
where npm.cmd >nul 2>&1 || goto falta_node

set "SITE=http://127.0.0.1:3000/"
node -e "fetch(process.env.SITE,{redirect:'error',signal:AbortSignal.timeout(2000)}).then(r=>r.text()).then(s=>process.exitCode=(s.includes('Pedro Queir') && s.includes('id=\"inicio\"') ? 0 : 1)).catch(()=>process.exitCode=1)"
if not errorlevel 1 (
    echo Portfolio ja disponivel em %SITE%
    if /i not "%BROWSER%"=="none" start "" "%SITE%"
    popd
    exit /b 0
)

if not exist "node_modules\.bin\vite.cmd" (
    echo A instalar as dependencias do projeto...
    call npm.cmd ci --include=dev
    if errorlevel 1 goto erro
)

echo A iniciar o portfolio. Para parar, usa Ctrl+C ou fecha esta janela.
call npm.cmd run dev -- --host 127.0.0.1 --port 3000 --open /
if errorlevel 1 goto erro
popd
exit /b 0

:falta_node
echo Instala o Node.js 24 com npm e volta a abrir este ficheiro.
pause
exit /b 1

:erro
echo Nao foi possivel iniciar o portfolio. Consulta o erro acima.
pause
exit /b 1
