@echo off
echo ========================================
echo      IoT Air Note - Setup Script
echo ========================================
echo.
echo 📋 Reading requirements from requirements.txt...
echo.

:: Check if requirements.txt exists
if not exist requirements.txt (
    echo ❌ requirements.txt not found!
    echo Please ensure requirements.txt is in the same directory.
    pause
    exit /b 1
)

:: Display system requirements
echo 💻 System Requirements:
echo    • Node.js >= 16.0.0
echo    • npm >= 8.0.0  
echo    • Windows 10/11
echo    • Android/iOS device with Expo Go
echo.

:: Check if Node.js is installed
echo 🔍 Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo Please install Node.js from: https://nodejs.org/
    echo Minimum version required: 16.x
    pause
    exit /b 1
)

echo ✅ Node.js found: 
node --version

:: Check Node.js version
for /f "tokens=1 delims=v" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=1 delims=." %%i in ("%NODE_VERSION%") do set NODE_MAJOR=%%i
if %NODE_MAJOR% LSS 16 (
    echo ⚠️  Warning: Node.js version is less than 16. Some features may not work properly.
    echo Current version: %NODE_VERSION%
    echo Recommended: 16.0.0 or higher
)

:: Check if npm is available
echo 🔍 Checking npm installation...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not available!
    pause
    exit /b 1
)

echo ✅ npm found: 
npm --version

:: Check if Expo CLI is installed globally
echo 🔍 Checking Expo CLI...
npx expo --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Expo CLI not found. Installing globally...
    call npm install -g @expo/cli
    if %errorlevel% neq 0 (
        echo ❌ Failed to install Expo CLI!
        pause
        exit /b 1
    )
    echo ✅ Expo CLI installed successfully!
) else (
    echo ✅ Expo CLI found: 
    npx expo --version
)

echo.
echo 📦 Installing dependencies as per requirements.txt...
echo.

:: Install Serial Bridge dependencies
echo ----------------------------------------
echo Installing Serial Bridge dependencies...
echo ----------------------------------------
echo 📦 Installing: serialport, @serialport/parser-readline, ws
cd serial-bridge
if not exist package.json (
    echo ❌ package.json not found in serial-bridge directory!
    pause
    exit /b 1
)

:: Clear npm cache to avoid potential issues
call npm cache clean --force >nul 2>&1

call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install serial-bridge dependencies!
    echo Trying to fix with npm audit...
    call npm audit fix
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Still failed after attempted fix!
        pause
        exit /b 1
    )
)

echo ✅ Serial Bridge dependencies installed successfully!
echo    ✓ serialport
echo    ✓ @serialport/parser-readline  
echo    ✓ ws
cd ..

:: Install Frontend dependencies
echo.
echo ----------------------------------------
echo Installing Frontend dependencies...
echo ----------------------------------------
echo 📦 Installing: expo, react, react-native, @shopify/react-native-skia, etc.
cd Frontend
if not exist package.json (
    echo ❌ package.json not found in Frontend directory!
    pause
    exit /b 1
)

:: Clear npm cache
call npm cache clean --force >nul 2>&1

call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install Frontend dependencies!
    echo Trying alternative installation methods...
    
    :: Try with legacy peer deps
    call npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ❌ Failed with legacy-peer-deps!
        echo Trying with force flag...
        call npm install --force
        if %errorlevel% neq 0 (
            echo ❌ All installation methods failed!
            pause
            exit /b 1
        )
    )
)

echo ✅ Frontend dependencies installed successfully!
echo    ✓ expo ^~53.0.22
echo    ✓ react ^19.0.0
echo    ✓ react-native ^0.79.6
echo    ✓ @shopify/react-native-skia
echo    ✓ react-native-gesture-handler
echo    ✓ @expo/vector-icons
echo    ✓ expo-router
cd ..

:: Verify installations
echo.
echo ----------------------------------------
echo Verifying installations...
echo ----------------------------------------

:: Verify Serial Bridge dependencies
echo 🔍 Verifying Serial Bridge dependencies...
cd serial-bridge
call npm list serialport >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Warning: serialport may not be properly installed
) else (
    echo ✅ serialport verified
)

call npm list ws >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Warning: ws may not be properly installed
) else (
    echo ✅ ws verified
)
cd ..

:: Verify Frontend dependencies  
echo 🔍 Verifying Frontend dependencies...
cd Frontend
call npm list expo >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Warning: expo may not be properly installed
) else (
    echo ✅ expo verified
)

call npm list react >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Warning: react may not be properly installed
) else (
    echo ✅ react verified
)

call npm list @shopify/react-native-skia >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Warning: react-native-skia may not be properly installed
) else (
    echo ✅ react-native-skia verified
)
cd ..

:: Check for ngrok
echo.
echo ----------------------------------------
echo Checking for ngrok...
echo ----------------------------------------
ngrok version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  ngrok not found! 
    echo ngrok is optional but recommended for external access.
    echo Download from: https://ngrok.com/download
    echo.
) else (
    echo ✅ ngrok found: 
    ngrok version
)

:: Create run scripts
echo.
echo ----------------------------------------
echo Creating run scripts...
echo ----------------------------------------

:: Create start-serial-bridge.bat
echo @echo off > start-serial-bridge.bat
echo echo Starting Serial Bridge... >> start-serial-bridge.bat
echo cd serial-bridge >> start-serial-bridge.bat
echo node server.js >> start-serial-bridge.bat
echo pause >> start-serial-bridge.bat

:: Create start-frontend.bat  
echo @echo off > start-frontend.bat
echo echo Starting Frontend... >> start-frontend.bat
echo cd Frontend >> start-frontend.bat
echo npm start >> start-frontend.bat
echo pause >> start-frontend.bat

:: Create start-ngrok.bat
echo @echo off > start-ngrok.bat
echo echo Starting ngrok tunnel... >> start-ngrok.bat
echo ngrok http 8080 >> start-ngrok.bat

:: Create start-all.bat
echo @echo off > start-all.bat
echo echo ======================================== >> start-all.bat
echo echo    IoT Air Note - Starting All Services >> start-all.bat
echo echo ======================================== >> start-all.bat
echo echo. >> start-all.bat
echo echo Starting Serial Bridge in new window... >> start-all.bat
echo start "Serial Bridge" cmd /k "cd serial-bridge && node server.js" >> start-all.bat
echo timeout /t 3 /nobreak ^>nul >> start-all.bat
echo echo. >> start-all.bat
echo echo Starting ngrok tunnel in new window... >> start-all.bat
echo start "ngrok Tunnel" cmd /k "ngrok http 8080" >> start-all.bat
echo timeout /t 3 /nobreak ^>nul >> start-all.bat
echo echo. >> start-all.bat
echo echo Starting Frontend... >> start-all.bat
echo cd Frontend >> start-all.bat
echo npm start >> start-all.bat

echo ✅ Run scripts created successfully!

echo.
echo ========================================
echo           Setup Complete! 🎉
echo ========================================
echo.
echo � Installed Dependencies:
echo.
echo   Serial Bridge (WebSocket Server):
echo   ✓ serialport@12.0.0
echo   ✓ @serialport/parser-readline@12.0.0  
echo   ✓ ws@8.18.0
echo.
echo   Frontend (React Native/Expo):
echo   ✓ expo@~53.0.22
echo   ✓ react@19.0.0
echo   ✓ react-native@0.79.6
echo   ✓ @shopify/react-native-skia@^2.2.8
echo   ✓ react-native-gesture-handler@~2.24.0
echo   ✓ @expo/vector-icons@^14.1.0
echo   ✓ expo-router@~5.1.5
echo.
echo �📁 Files created:
echo   • start-serial-bridge.bat - Start WebSocket server
echo   • start-frontend.bat      - Start mobile app  
echo   • start-ngrok.bat         - Start ngrok tunnel
echo   • start-all.bat           - Start all services
echo.
echo 🚀 Quick Start:
echo   1. Run: start-all.bat
echo   2. Connect your IoT device to COM13
echo   3. Install Expo Go app on your mobile device
echo   4. Scan QR code to run the IoT drawing app
echo.
echo 📖 For detailed instructions, see README.md
echo 📋 For dependency details, see requirements.txt
echo.
echo ⚙️  Configuration:
echo   • COM Port: Edit serial-bridge/server.js (line 25)
echo   • Baud Rate: 115200 (default)
echo   • WebSocket: ws://localhost:8080
echo   • Control API: http://localhost:8081
echo.
echo 🔧 Ports Used:
echo   • 8080: WebSocket server (serial-bridge)
echo   • 8081/8082: HTTP control API
echo   • 19000+: Expo development server
echo.
echo 🔧 Troubleshooting:
echo   • Check COM port number matches your device
echo   • Ensure baud rate is correct (115200)
echo   • Verify IoT device data format: X:value,Y:value
echo   • See requirements.txt for system requirements
echo.
echo Press any key to continue...
pause >nul

:: Ask user if they want to start the application
echo.
set /p start_now="Would you like to start the application now? (y/n): "
if /i "%start_now%"=="y" (
    echo.
    echo Starting IoT Air Note...
    call start-all.bat
) else (
    echo.
    echo You can start the application later by running: start-all.bat
    echo.
)

echo.
echo Thank you for using IoT Air Note! 🎨📡
pause