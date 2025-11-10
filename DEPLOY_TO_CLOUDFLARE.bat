@echo off
REM Quick Cloudflare Deployment Script for ALIF Checklist
REM This script guides you through the deployment process

echo ========================================
echo ALIF Checklist - Cloudflare Deployment
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo [Step 1] Checking Node.js version...
node --version
echo.

REM Check if Wrangler is installed
echo [Step 2] Checking if Wrangler CLI is installed...
where wrangler >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Wrangler is not installed. Installing globally...
    npm install -g wrangler
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: Failed to install Wrangler!
        pause
        exit /b 1
    )
) else (
    echo Wrangler is already installed!
    wrangler --version
)
echo.

REM Check if Git is installed
echo [Step 3] Checking if Git is installed...
where git >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Git is not installed!
    echo Git is required for Cloudflare Pages deployment.
    echo Please install Git from https://git-scm.com
    pause
    exit /b 1
) else (
    echo Git is installed!
    git --version
)
echo.

echo [Step 4] Installing Worker dependencies...
cd worker
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install worker dependencies!
    cd ..
    pause
    exit /b 1
)
cd ..
echo Worker dependencies installed successfully!
echo.

echo ========================================
echo Setup Complete! Ready to Deploy
echo ========================================
echo.
echo Next Steps:
echo.
echo 1. LOGIN TO CLOUDFLARE
echo    Run: wrangler login
echo.
echo 2. SET SECRETS
echo    Run: wrangler secret put JWT_SECRET
echo    Run: wrangler secret put MONGODB_URI
echo.
echo 3. DEPLOY WORKER (Backend)
echo    Run: wrangler deploy
echo.
echo 4. UPDATE _redirects FILE
echo    Replace YOUR_WORKER_NAME with your actual worker URL
echo.
echo 5. DEPLOY FRONTEND (Pages) - DIRECT UPLOAD
echo    Run: npx wrangler pages deploy . --project-name=alif-checklist
echo.
echo For detailed instructions, see:
echo CLOUDFLARE_COMPLETE_DEPLOYMENT.md
echo.
pause
