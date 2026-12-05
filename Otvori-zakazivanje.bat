@echo off
cd /d "%~dp0zakazivanje"
start "" http://localhost:3780/
echo Prezentacioni sajt + zakazivanje na http://localhost:3780/
node server.js