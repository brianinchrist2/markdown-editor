@echo off
if "%1"=="h" goto begin
mshta vbscript:CreateObject("WScript.Shell").Run("cmd /c ""%~fn0"" h",0)(window.close)&&exit
:begin
npm start