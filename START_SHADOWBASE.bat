
@echo off
title ShadowBase One-Click Launcher
color 0A

cd /d "%~dp0"

echo.
echo ==========================================
echo       SHADOWBASE - ONE CLICK START
echo ==========================================
echo.

echo [1/3] Starting PostgreSQL, Kafka, Debezium and Kafka UI...
docker compose up -d --wait

if errorlevel 1 (
    echo ERROR: Docker services failed to start.
    pause
    exit /b 1
)

echo.
echo [2/3] Starting Java CDC Consumer and Dashboard...

start "ShadowBase Java Consumer" cmd /k "cd /d "%~dp0kafka-consumer" && docker run --rm -it -p 8091:8091 --network shadowbase_default -v "%~dp0kafka-consumer:/app" -w /app maven:3.9-eclipse-temurin-21 mvn exec:java -Dexec.mainClass=com.shadowbase.KafkaConsumerApp -Dexec.cleanupDaemonThreads=false"

echo.
echo Waiting for dashboard to become ready...

set "READY=0"

for /l %%i in (1,1,90) do (
    curl -fsS http://localhost:8091/health >nul 2>&1
    if not errorlevel 1 (
        set "READY=1"
        goto :dashboard_ready
    )
    timeout /t 2 /nobreak >nul
)

:dashboard_ready
if "%READY%"=="1" (
    echo.
    echo [3/3] ShadowBase is ready!
    start "" http://localhost:8091
    echo Dashboard opened in browser.
) else (
    echo.
    echo Dashboard did not become ready in time.
    echo Check the Java Consumer window for errors.
)

echo.
echo Keep the Java Consumer window open while using the dashboard.
echo.
pause
