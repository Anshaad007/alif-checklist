@echo off
echo ========================================
echo    ALIF Online Moral School
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies...
    call npm install
    echo.
)

REM Check if .env exists
if not exist ".env" (
    echo Creating .env file...
    copy .env.example .env
    echo.
    echo IMPORTANT: Please edit .env file with your MongoDB connection details!
    echo Press any key to open .env file...
    pause > nul
    notepad .env
    echo.
)

echo Starting ALIF server...
echo.
echo Server will be available at: http://localhost:5000
echo Press Ctrl+C to stop the server
echo.

npm start
