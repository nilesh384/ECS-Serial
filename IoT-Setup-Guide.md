# IoT Device Canvas Integration

This project integrates IoT device movement data with a React Native canvas app for real-time drawing.

## Architecture

```
IoT Device → Serial Port → Node.js Bridge → WebSocket → React Native → Canvas
```

## Setup Instructions

### 1. Install Serial Bridge Dependencies

```bash
cd serial-bridge
npm install
```

### 2. Start the Serial Bridge Service

```bash
cd serial-bridge
npm start
```

The bridge will:
- Automatically detect available serial ports
- Connect to the first available port
- Start a WebSocket server on `ws://localhost:8080`
- Parse incoming coordinate data and broadcast it to connected clients

### 3. Configure Your IoT Device

Your IoT device should send data in one of these formats via serial:

**Basic Format:**
```
x,y
```

**Extended Format (recommended):**
```
x,y,action
```

Where:
- `x`, `y` are numeric coordinates
- `action` can be `start`, `move`, or `end`

**Examples:**
```
100,200,start    # Start a new stroke at (100, 200)
150,250,move     # Continue stroke to (150, 250)
160,260,end      # End stroke at (160, 260)
```

### 4. Run the React Native App

```bash
cd Frontend
npm install
npm start
```

## Files Created

### Backend Services
- `serial-bridge/package.json` - Dependencies for serial communication
- `serial-bridge/server.js` - Main bridge service

### Frontend Components
- `src/services/serialBridge.ts` - WebSocket client for connecting to bridge
- `src/components/IoTCanvasPad.tsx` - Enhanced canvas with IoT support
- `src/components/IoTControls.tsx` - UI controls for IoT connection status

### Usage Screens
- `app/canvas/iot-canvas.tsx` - Complete IoT-enabled canvas screen

## Key Features

### IoT Canvas Features
- **Real-time Drawing**: Receive coordinates from IoT device and draw in real-time
- **Coordinate Scaling**: Automatically scale IoT coordinates to fit canvas
- **Mixed Input**: Support both touch and IoT input (configurable)
- **Stroke Management**: Complete stroke detection with start/move/end actions
- **Connection Status**: Visual indicators for bridge and serial connection status

### Bridge Service Features
- **Auto-detection**: Automatically find and connect to serial ports
- **Hot Reload**: Reconnect when devices are plugged/unplugged
- **Error Handling**: Graceful handling of connection errors
- **Multiple Clients**: Support multiple React Native clients simultaneously

## Configuration

### Coordinate Scaling
In `IoTCanvasPad.tsx`, you can adjust the scaling factors:

```typescript
// Assuming IoT device sends coordinates in range 0-1000
setScaleX(layoutWidth / 1000);
setScaleY(layoutHeight / 1000);
```

### Serial Port Settings
In `serial-bridge/server.js`, you can modify:

```javascript
const baudRate = 9600; // Adjust based on your device
```

### IoT Drawing Appearance
In the canvas screen, you can customize:

```typescript
const [iotColor, setIoTColor] = useState('#FF6B6B'); // IoT stroke color
const [iotStrokeWidth, setIoTStrokeWidth] = useState(3); // IoT stroke width
```

## Testing Without IoT Device

For testing purposes, you can simulate IoT data by:

1. **Using a serial port emulator**
2. **Modifying the bridge to accept HTTP requests**
3. **Adding a test mode that generates random coordinates**

### Test Mode Example

Add this to `serial-bridge/server.js`:

```javascript
// Test mode - generates random coordinates
const startTestMode = () => {
  setInterval(() => {
    const x = Math.random() * 1000;
    const y = Math.random() * 1000;
    const action = Math.random() > 0.8 ? 'end' : 'move';
    
    if (action === 'end') {
      // Start new stroke
      setTimeout(() => {
        broadcastToClients({
          type: 'coordinate',
          data: { x: Math.random() * 1000, y: Math.random() * 1000, action: 'start', timestamp: Date.now() }
        });
      }, 500);
    }
    
    broadcastToClients({
      type: 'coordinate',
      data: { x, y, action, timestamp: Date.now() }
    });
  }, 100);
};

// Uncomment to enable test mode
// startTestMode();
```

## Troubleshooting

### Serial Port Issues
- Ensure your device is properly connected
- Check that no other applications are using the serial port
- Verify the correct baud rate
- On Windows, check Device Manager for COM port details

### WebSocket Connection Issues
- Ensure the bridge service is running
- Check that port 8080 is not blocked by firewall
- Verify the WebSocket URL in the React Native app

### Drawing Issues
- Check coordinate scaling factors
- Verify data format from IoT device
- Monitor console logs for parsing errors

## Production Deployment

For production use:

1. **Security**: Add authentication to WebSocket connections
2. **SSL**: Use WSS (WebSocket Secure) for encrypted connections
3. **Port Configuration**: Make ports configurable via environment variables
4. **Error Recovery**: Implement robust reconnection strategies
5. **Performance**: Add coordinate smoothing and throttling for high-frequency data

## Next Steps

1. **Save IoT Drawings**: Integrate with the existing backend to save IoT-generated drawings
2. **Multiple Devices**: Support multiple IoT devices simultaneously
3. **Device Management**: Add UI for selecting specific serial ports
4. **Calibration**: Add coordinate calibration tools
5. **Export Features**: Add SVG/PDF export for IoT drawings