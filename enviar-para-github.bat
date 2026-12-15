@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo === Enviar o stand para o GitHub (Marco1805/projeto-final) ===
echo.
where git >nul 2>nul
if errorlevel 1 (
  echo O Git nao esta instalado. Instala em https://git-scm.com e volta a abrir este ficheiro.
  pause
  exit /b 1
)
if not exist ".git" (
  echo A ligar esta pasta ao repositorio...
  git init -b main
  git remote add origin https://github.com/Marco1805/projeto-final.git
  git fetch origin
  git rev-parse --verify origin/main >nul 2>nul
  if not errorlevel 1 git reset origin/main
)
git add -A
git -c user.name="Marco1805" -c user.email="mamdmarco18@gmail.com" commit -m "Stand: usar o schema stand no Supabase e atualizar o projeto"
echo.
echo A enviar... (se abrir uma janela do browser, entra na conta Marco1805 do GitHub)
git push -u origin main
echo.
if errorlevel 1 (
  echo *** O envio falhou. Copia o texto acima e envia ao Claude. ***
) else (
  echo *** Enviado com sucesso: https://github.com/Marco1805/projeto-final ***
)
pause
