import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';

class SerialWebSocketBridge {
  constructor() {
    this.serialPort = null;
    this.parser = null;
    this.wss = null;
    this.clients = new Set();
    this.isRecording = false;
    this.currentStroke = [];
    
    this.init();
  }

  async init() {
    await this.setupWebSocketServer();
    await this.listSerialPorts();
  }

  async listSerialPorts() {
    try {
      const forcedPort = "COM13"; // Force connection to COM13
      const ports = await SerialPort.list();
      console.log('\n📡 Available Serial Ports:');
      ports.forEach((port, index) => {
        console.log(`${index + 1}. ${port.path} - ${port.manufacturer || 'Unknown'}`);
      });
      
      // Force connect to COM11 regardless of detection
      console.log(`\n🔄 Force-connecting to: ${forcedPort}`);
      this.connectToSerialPort(forcedPort);
      
    } catch (error) {
      console.error('❌ Error listing serial ports:', error.message);
      // Still try to connect to COM11 even if listing fails
      console.log(`\n🔄 Attempting fallback connection to: COM11`);
      this.connectToSerialPort("COM13");
    }
  }

  connectToSerialPort(portPath, baudRate = 115200) {
    try {
      this.serialPort = new SerialPort({
        path: portPath,
        baudRate: baudRate,
      });

      this.parser = this.serialPort.pipe(new ReadlineParser({ delimiter: '\n' }));

      this.serialPort.on('open', () => {
        console.log(`✅ Serial port opened: ${portPath}`);
        this.broadcastToClients({
          type: 'serial_status',
          status: 'connected',
          port: portPath
        });
      });

      this.serialPort.on('error', (err) => {
        console.error('❌ Serial port error:', err.message);
        this.broadcastToClients({
          type: 'serial_status',
          status: 'error',
          error: err.message
        });
      });

      this.parser.on('data', (data) => {
        this.handleSerialData(data.trim());
      });

    } catch (error) {
      console.error('❌ Failed to connect to serial port:', error.message);
    }
  }

  handleSerialData(data) {
    console.log('📥 Raw serial data:', data);
    
    try {
      let x, y, action = 'move';
      
      // Handle new IoT device format: "X:-57.86,Y:212.89,Z:103.12,VX:-32.1,VY:-33.2,VZ:-12.4,ZUPT:0"
      const newIotMatch = data.match(/X:(-?\d+(?:\.\d+)?),Y:(-?\d+(?:\.\d+)?)/i);
      if (newIotMatch) {
        x = parseFloat(newIotMatch[1]);
        y = parseFloat(newIotMatch[2]);
        console.log(`🎯 New IoT coordinates: X=${x}, Y=${y} (raw values)`);
      } 
      // Handle old IoT device format: "X = 54.3213,Y = -625.7324" (supports negative and decimal values)
      else if (data.match(/X\s*=\s*(-?\d+(?:\.\d+)?),?\s*Y\s*=\s*(-?\d+(?:\.\d+)?)/i)) {
        const iotMatch = data.match(/X\s*=\s*(-?\d+(?:\.\d+)?),?\s*Y\s*=\s*(-?\d+(?:\.\d+)?)/i);
        x = parseFloat(iotMatch[1]);
        y = parseFloat(iotMatch[2]);
        console.log(`🎯 Old IoT coordinates: X=${x}, Y=${y} (raw values)`);
      } else {
        // Fallback: Expected format: "x,y" or "x,y,action" where action can be "start", "move", "end"
        // Example: "100,200,start" or "150,250,move" or "160,260,end"
        const parts = data.split(',');
        
        if (parts.length >= 2) {
          x = parseFloat(parts[0]);
          y = parseFloat(parts[1]);
          action = parts[2] || 'move';
        }
      }
      
      if (!isNaN(x) && !isNaN(y)) {
        const point = { x, y, action, timestamp: Date.now() };
        
        console.log(`📍 Broadcasting point: x=${x}, y=${y}, action=${action}`);
        
        // Handle drawing state
        if (action === 'start') {
          this.isRecording = true;
          this.currentStroke = [point];
        } else if (action === 'move' && this.isRecording) {
            this.currentStroke.push(point);
          } else if (action === 'end') {
            this.currentStroke.push(point);
            this.isRecording = false;
            
            // Send complete stroke
            this.broadcastToClients({
              type: 'stroke_complete',
              stroke: [...this.currentStroke]
            });
            
            this.currentStroke = [];
          } else if (this.isRecording) {
            // Default to move if recording
            this.currentStroke.push({ ...point, action: 'move' });
          }
          
        // Always send real-time point for live preview
        this.broadcastToClients({
          type: 'coordinate',
          data: point
        });
      }
    } catch (error) {
      console.error('❌ Error parsing serial data:', error.message);
    }
  }

  setupWebSocketServer() {
    this.wss = new WebSocketServer({ 
      port: 8080,
      verifyClient: (info) => {
        console.log('🔍 WebSocket connection attempt from:', info.origin || 'unknown origin');
        console.log('🔍 Headers:', info.req.headers);
        // Allow CORS for development
        return true;
      }
    });

    this.wss.on('connection', (ws, req) => {
      console.log('🔗 New WebSocket client connected from:', req.socket.remoteAddress);
      console.log('🔗 User-Agent:', req.headers['user-agent'] || 'unknown');
      this.clients.add(ws);

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'welcome',
        message: 'Connected to Serial Bridge',
        timestamp: Date.now()
      }));

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleClientMessage(ws, data);
        } catch (error) {
          console.error('❌ Invalid client message:', error.message);
        }
      });

      ws.on('close', () => {
        console.log('🔌 WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error.message);
        this.clients.delete(ws);
      });
    });

    console.log('🚀 WebSocket server running on ws://localhost:8080');
  }

  handleClientMessage(ws, data) {
    switch (data.type) {
      case 'list_ports':
        this.listSerialPorts();
        break;
      case 'connect_port':
        if (data.port) {
          this.connectToSerialPort(data.port, data.baudRate || 115200);
        }
        break;
      case 'disconnect':
        if (this.serialPort && this.serialPort.isOpen) {
          this.serialPort.close();
        }
        break;
      default:
        console.log('❓ Unknown client message type:', data.type);
    }
  }

  broadcastToClients(data) {
    const message = JSON.stringify(data);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Test mode - generates random coordinates for testing without IoT device
  startTestMode() {
    console.log('🧪 Starting test mode - generating random coordinates...');
    
    setInterval(() => {
      const x = Math.random() * 1000;
      const y = Math.random() * 1000;
      const action = Math.random() > 0.8 ? 'end' : 'move';
      
      // Print the generated coordinates to terminal
      console.log(`📍 Generated: x=${x.toFixed(2)}, y=${y.toFixed(2)}, action=${action}`);
      
      if (action === 'end') {
        // Start new stroke after a brief pause
        setTimeout(() => {
          const newX = Math.random() * 1000;
          const newY = Math.random() * 1000;
          console.log(`📍 Generated: x=${newX.toFixed(2)}, y=${newY.toFixed(2)}, action=start`);
          this.broadcastToClients({
            type: 'coordinate',
            data: { x: newX, y: newY, action: 'start', timestamp: Date.now() }
          });
        }, 500);
      }
      
      this.broadcastToClients({
        type: 'coordinate',
        data: { x, y, action, timestamp: Date.now() }
      });
    }, 100);
  }
}

// Start the bridge
console.log('🌉 Starting Serial-WebSocket Bridge...');
const bridge = new SerialWebSocketBridge();

// 🧪 TESTING OPTIONS:
// Uncomment ONE of the following options to enable test mode:

// Option 1: Always use test mode (no real serial device needed)
// bridge.startTestMode();

// Option 2: Auto-start test mode if no serial ports found
setTimeout(() => {
  if (!bridge.serialPort || !bridge.serialPort.isOpen) {
    console.log('🧪 No serial device detected, starting test mode...');
    bridge.startTestMode();
  }
}, 3000);

// Option 3: Start test mode via HTTP endpoint
// curl http://localhost:8081/start-test to enable
const testServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  if (req.url === '/start-test' && req.method === 'GET') {
    bridge.startTestMode();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'Test mode started' }));
  } else if (req.url === '/status' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      serialConnected: bridge.serialPort && bridge.serialPort.isOpen,
      clients: bridge.clients.size
    }));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

testServer.listen(8081, () => {
  console.log('🔧 Test control server running on http://localhost:8081');
  console.log('   GET /start-test - Start test mode');
  console.log('   GET /status - Check connection status');
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log('⚠️  Port 8081 already in use, trying port 8082...');
    testServer.listen(8082, () => {
      console.log('🔧 Test control server running on http://localhost:8082');
      console.log('   GET /start-test - Start test mode');
      console.log('   GET /status - Check connection status');
    }).on('error', (err2) => {
      console.log('❌ Could not start test control server:', err2.message);
    });
  } else {
    console.log('❌ Test control server error:', err.message);
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  if (bridge.serialPort && bridge.serialPort.isOpen) {
    bridge.serialPort.close();
  }
  if (bridge.wss) {
    bridge.wss.close();
  }
  process.exit(0);
});