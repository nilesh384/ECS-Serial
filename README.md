# IoT Air Note - Real-time Drawing Application

A real-time drawing application that captures coordinates from IoT devices and displays them on an infinite canvas with pan/zoom capabilities.

## 🌟 Features

- **Real-time IoT Drawing**: Capture drawing coordinates from IoT devices via serial communication
- **Infinite Canvas**: Pan and zoom with smooth gesture controls
- **Color Selection**: Choose from 8 different colors for drawing
- **Performance Optimized**: Smart throttling and noise filtering for smooth performance
- **Cross-platform**: Works on mobile devices via Expo/React Native
- **WebSocket Bridge**: Real-time communication between IoT device and frontend

## 📁 Project Structure

```
├── Frontend/               # React Native/Expo mobile app
├── serial-bridge/          # WebSocket bridge for IoT communication
├── IoT-Setup-Guide.md     # IoT device setup instructions
├── README.md              # This file
└── setup.bat              # Windows setup script
```

## 🚀 Quick Start

### Windows Users
Run the automated setup script:
```bash
setup.bat
```

### Manual Setup

#### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- ngrok (for external access)

#### 1. Serial Bridge Setup
```bash
cd serial-bridge
npm install
node server.js
```

#### 2. Frontend Setup
```bash
cd Frontend
npm install
npm start
```

#### 3. ngrok Tunnel (Optional)
For external access:
```bash
ngrok http 8080
```

## 🔧 Configuration

### IoT Device Setup
1. Connect your IoT device to a COM port (default: COM13)
2. Configure baud rate: 115200
3. Data format: `X:value,Y:value,Z:value,...`

### Serial Bridge Configuration
Edit `serial-bridge/server.js`:
- Change COM port: Line 25 `const forcedPort = "COM13";`
- Adjust baud rate: Line 43 `baudRate = 115200`

## 📱 Frontend Features

### Infinite Canvas
- **Two-finger pan**: Scroll around the canvas
- **Pinch zoom**: Zoom in/out (10% to 500%)
- **Reset View**: Return to center position

### Drawing Controls
- **Clear Canvas**: Remove all drawings
- **Color Picker**: Choose from 8 colors
- **Live Coordinates**: Real-time IoT data display

### Performance Features
- Smart coordinate filtering (reduces lag)
- 60 FPS throttling
- Noise reduction for IoT sensors

## 🌐 API Endpoints

### Serial Bridge (Port 8080)
- `ws://localhost:8080` - WebSocket connection for real-time data
- `http://localhost:8081/status` - Check connection status
- `http://localhost:8081/start-test` - Start test mode

## 🔌 IoT Data Format

The application supports multiple IoT data formats:

### New Format (Recommended)
```
X:-57.86,Y:212.89,Z:103.12,VX:-32.1,VY:-33.2,VZ:-12.4,ZUPT:0
```

### Legacy Format
```
X = 54.3213,Y = -625.7324
```

### Simple Format
```
100,200,move
150,250,start
160,260,end
```

## 🚀 Performance Optimization

### Coordinate Filtering
- Minimum movement: 0.5 units
- Maximum frequency: 60 FPS
- Noise reduction for stable drawing

### Memory Management
- Smart point buffering
- Automatic cleanup of old data
- Efficient rendering pipeline

## 🎨 Color Options

Available colors for drawing:
- 🔴 Red (default)
- 🟢 Green  
- 🔵 Blue
- 🟡 Yellow
- 🟣 Magenta
- 🔵 Cyan
- ⚫ Black
- ⚪ White

## 🔧 Troubleshooting

### Common Issues

#### IoT Device Not Connecting
1. Check COM port number in `serial-bridge/server.js`
2. Verify baud rate matches device settings
3. Ensure device is properly connected

#### Frontend Not Receiving Data
1. Restart serial bridge server
2. Check ngrok tunnel is running
3. Verify WebSocket connection in browser console

#### Performance Issues
1. Reduce IoT data frequency
2. Check for console error messages
3. Clear canvas and reset view

### Test Mode
If no IoT device is available, the system automatically starts test mode with random coordinates for demonstration.

## 📖 Logs and Debugging

### Serial Bridge Logs
- `📥 Raw serial data:` - Incoming IoT data
- `🎯 New IoT coordinates:` - Parsed coordinates
- `📍 Broadcasting point:` - Data sent to frontend
- `🔗 New WebSocket client connected` - Frontend connection

### Frontend Logs
- `📐 IoT Raw:` - Received coordinates
- `✅ Connected!` - WebSocket connection established
- `IoT Active - Moving to` - Real-time drawing status

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review console logs for error messages
3. Ensure all dependencies are installed
4. Verify IoT device configuration

## 🔄 Updates

### Version History
- v1.0.0 - Initial release with basic IoT drawing
- v1.1.0 - Added infinite canvas and gesture controls
- v1.2.0 - Performance optimization and color selection
- v1.3.0 - Enhanced coordinate filtering and error handling

---

**Happy Drawing with IoT! 🎨📡**