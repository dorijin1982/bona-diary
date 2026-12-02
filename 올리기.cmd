@echo off
chcp 65001 >nul
setlocal
rem BONA DIARY 를 GitHub Pages 에 올리기 - app 폴더 안 파일만 올린다
rem 처음 한 번은 GitHub 로그인 창이 뜬다 (로그인은 직접, 정보는 Windows 자격 증명 관리자에 암호화 저장)
rem "올리기.cmd test" 로 실행하면 올리기 직전까지만 하고 멈춘다

cd /d "%~dp0"
set "REPO=https://github.com/dorijin1982/bona-diary.git"
set "WORK=%~dp0.deploy"
set "TEST="
if /i "%~1"=="test" set "TEST=1"

where git >nul 2>nul || (echo git 이 설치돼 있지 않아요. & goto :fail)
if not exist "%~dp0app\index.html" (echo app 폴더에 index.html 이 없어요. & goto :fail)

if not exist "%WORK%\.git" (
  echo [1/4] 처음이라 GitHub 저장소를 받아 오는 중...
  git -c credential.helper= -c credential.helper=manager clone -q "%REPO%" "%WORK%" || goto :fail
  git -C "%WORK%" config --local credential.helper ""
  git -C "%WORK%" config --local --add credential.helper manager
  git -C "%WORK%" config --local user.name "dorijin1982"
  git -C "%WORK%" config --local user.email "dorijin1982@users.noreply.github.com"
) else (
  echo [1/4] GitHub 저장소를 최신으로 맞추는 중...
  rem 핸드폰 등 다른 곳에서 올린 것이 있어도 멈추지 않게: GitHub 최신으로 맞춘 뒤 app 파일을 덮어씀
  git -C "%WORK%" fetch -q origin || goto :fail
  git -C "%WORK%" reset -q --hard origin/main || goto :fail
)

echo [2/4] app 폴더 파일을 옮기는 중...
robocopy "%~dp0app" "%WORK%" /E /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto :fail

echo [3/4] 바뀐 것 확인...
git -C "%WORK%" add -A
git -C "%WORK%" diff --cached --quiet
if errorlevel 1 (
  git -C "%WORK%" commit -q -m "BONA DIARY 업데이트" || goto :fail
  git -C "%WORK%" diff --stat HEAD~1 HEAD
) else (
  echo     새로 바뀐 파일은 없어요.
)

if defined TEST (
  echo [시험] 여기까지만 하고 올리지는 않았어요.
  exit /b 0
)

echo [4/4] GitHub 에 올리는 중... ^(처음 한 번은 로그인 창이 떠요^)
git -C "%WORK%" push -q || goto :fail
echo.
echo 다 올렸어요! 1~2분 뒤 앱을 닫았다가 다시 열고,
echo 설정 맨 아래 판 번호가 바뀌었는지 확인해 주세요.
echo.
pause
exit /b 0

:fail
echo.
echo 문제가 생겼어요. 이 창을 사진 찍어서 보여 주세요.
if not defined TEST pause
exit /b 1
