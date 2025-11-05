export interface CoordinateData {
  x: number;
  y: number;
  action: 'start' | 'move' | 'end';
  timestamp: number;
}

export interface StrokeData {
  type: 'stroke_complete';
  stroke: CoordinateData[];
}

export interface SerialBridgeMessage {
  type: 'welcome' | 'coordinate' | 'stroke_complete' | 'serial_status';
  data?: CoordinateData;
  stroke?: CoordinateData[];
  status?: string;
  port?: string;
  error?: string;
  message?: string;
  timestamp?: number;
}

export class SerialBridgeClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private listeners: Map<string, Function[]> = new Map();
  private urls: string[] = [
    'ws://localhost:8080',  // Try localhost first for development
    'wss://melba-ahistorical-alexa.ngrok-free.dev',  // ngrok with secure WebSocket
    'ws://192.168.1.100:8080' // Add your computer's IP if needed
  ];
  private currentUrlIndex = 0;

  constructor() {
    this.connect();
  }

  private connect() {
    if (this.currentUrlIndex >= this.urls.length) {
      console.error('❌ All connection attempts failed');
      this.currentUrlIndex = 0; // Reset for next reconnect attempt
      return;
    }

    const currentUrl = this.urls[this.currentUrlIndex];
    
    try {
      console.log(`🔗 Attempting connection ${this.currentUrlIndex + 1}/${this.urls.length}:`, currentUrl);
      this.ws = new WebSocket(currentUrl);

      // Set a connection timeout
      const connectionTimeout = setTimeout(() => {
        if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
          console.log(`⏰ Connection timeout for ${currentUrl}, trying next...`);
          this.ws.close();
          this.currentUrlIndex++;
          this.connect();
        }
      }, 5000);

      this.ws.onopen = () => {
        clearTimeout(connectionTimeout);
        console.log('✅ Connected to Serial Bridge at:', currentUrl);
        this.reconnectAttempts = 0;
        this.currentUrlIndex = 0; // Reset for next time
        this.emit('connected', null);
      };

      this.ws.onmessage = (event) => {
        try {
          const message: SerialBridgeMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('❌ Failed to parse message:', error);
        }
      };

      this.ws.onclose = () => {
        clearTimeout(connectionTimeout);
        console.log('🔌 Disconnected from Serial Bridge');
        this.emit('disconnected', null);
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        clearTimeout(connectionTimeout);
        console.error(`❌ WebSocket error for ${currentUrl}:`, error);
        this.emit('error', error);
        // Try next URL on error
        this.currentUrlIndex++;
        setTimeout(() => this.connect(), 1000);
      };

    } catch (error) {
      console.error('❌ Failed to connect:', error);
      this.currentUrlIndex++;
      this.attemptReconnect();
    }
  }

  private handleMessage(message: SerialBridgeMessage) {
    console.log('📥 Received message:', message.type);
    
    switch (message.type) {
      case 'welcome':
        this.emit('welcome', message);
        break;
      case 'coordinate':
        if (message.data) {
          this.emit('coordinate', message.data);
        }
        break;
      case 'stroke_complete':
        if (message.stroke) {
          this.emit('stroke_complete', message.stroke);
        }
        break;
      case 'serial_status':
        this.emit('serial_status', {
          status: message.status,
          port: message.port,
          error: message.error
        });
        break;
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Reconnecting... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect();
      }, this.reconnectDelay);
    } else {
      console.log('❌ Max reconnection attempts reached');
      this.emit('max_reconnect_reached', null);
    }
  }

  public on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  public off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  public send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('⚠️ WebSocket not connected, cannot send data');
    }
  }

  public listPorts() {
    this.send({ type: 'list_ports' });
  }

  public connectToPort(port: string, baudRate: number = 9600) {
    this.send({ type: 'connect_port', port, baudRate });
  }

  public disconnect() {
    this.send({ type: 'disconnect' });
  }

  public close() {
    if (this.ws) {
      this.ws.close();
    }
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}