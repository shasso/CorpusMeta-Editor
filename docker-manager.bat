@echo off
setlocal EnableDelayedExpansion
REM ============================================================
REM  Metadata Editor - Docker Management Script for Windows
REM  Uses the modern Docker Compose CLI: docker compose
REM ============================================================

REM Switch console to UTF-8 so emoji output renders correctly
chcp 65001 >nul

REM Always run from the directory containing this script (where docker-compose.yml lives)
cd /d "%~dp0"

REM Ensure the Docker Compose plugin is available
docker compose version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Compose is not available. Install Docker Desktop and try again.
    exit /b 1
)

if "%~1"==""        goto :usage
if /i "%~1"=="start"    goto :start
if /i "%~1"=="stop"      goto :stop
if /i "%~1"=="restart"   goto :restart
if /i "%~1"=="logs"      goto :logs
if /i "%~1"=="status"    goto :status
if /i "%~1"=="build"     goto :build
if /i "%~1"=="clean"     goto :clean
goto :usage

:start
echo 🚀 Starting Metadata Editor full stack...
docker compose up -d
if errorlevel 1 goto :fail
echo ✅ Services started successfully!
echo 📊 Frontend: http://localhost:3000
echo 🔌 Backend API: http://localhost:5000
echo 🗄️  MongoDB: localhost:27017
goto :end

:stop
echo 🛑 Stopping Metadata Editor services...
docker compose down
if errorlevel 1 goto :fail
echo ✅ Services stopped successfully!
goto :end

:restart
echo 🔄 Restarting Metadata Editor services...
docker compose down
if errorlevel 1 goto :fail
docker compose up -d
if errorlevel 1 goto :fail
echo ✅ Services restarted successfully!
goto :end

:logs
echo 📋 Showing logs for all services...
docker compose logs -f
goto :end

:status
echo 📈 Service status:
docker compose ps
goto :end

:build
if "%~2"=="" (
    echo 🔨 Building all services...
    docker compose build
) else (
    echo 🔨 Building service: %~2 ...
    docker compose build %~2
)
if errorlevel 1 goto :fail
echo ✅ Build completed!
goto :end

:clean
echo.
echo ⚠️  WARNING: "clean" is a DESTRUCTIVE action.
echo     It removes containers, named volumes ^(MongoDB data will be LOST^),
echo     and orphan containers, then rebuilds all images with --no-cache.
echo.
set "CONFIRM="
set /p CONFIRM=    Type CLEAN to proceed, or press Enter to cancel: 
if /i not "!CONFIRM!"=="CLEAN" (
    echo 🚫 Cleanup cancelled. No changes were made.
    goto :end
)
echo 🧹 Cleaning up containers and images...
docker compose down -v --remove-orphans
if errorlevel 1 goto :fail
docker compose build --no-cache
if errorlevel 1 goto :fail
echo ✅ Cleanup completed!
goto :end

:usage
echo 🔧 Metadata Editor Docker Management
echo.
echo Usage: %~nx0 {start^|stop^|restart^|logs^|status^|build [service]^|clean}
echo.
echo Services: mongodb, backend, frontend ^(from docker-compose.yml^)
echo.
echo Commands:
echo   start   - Start all services
echo   stop    - Stop all services
echo   restart - Restart all services
echo   logs    - Show logs from all services
echo   status  - Show service status
echo   build   - Build all services, or one service if a name is given ^(e.g. build backend^)
echo   clean   - DESTRUCTIVE: remove containers, volumes, and rebuild with --no-cache
echo             (requires typed confirmation)
echo.
goto :end

:fail
echo.
echo ❌ Command failed. Review the Docker output above for details.
exit /b 1

:end
endlocal
