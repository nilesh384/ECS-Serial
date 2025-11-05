import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Dimensions,
  StatusBar
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Canvas, Path, Skia, useCanvasRef } from '@shopify/react-native-skia';
import { PanGestureHandler, PinchGestureHandler, State } from 'react-native-gesture-handler';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function SimpleIoTTest() {
  const router = useRouter();
  const [connected, setConnected] = useState(false);
  const [backendRunning, setBackendRunning] = useState(false);
  const [dataFlowing, setDataFlowing] = useState(false);
  const [lastMessage, setLastMessage] = useState('Detecting backend...');
  const [coordinateCount, setCoordinateCount] = useState(0);
  const [lastDataTime, setLastDataTime] = useState<number | null>(null);
  const pathRef = useRef<any>(null);
  const dataTimeoutRef = useRef<number | null>(null);
  
  // Infinite canvas state
  const [canvasTransform, setCanvasTransform] = useState({
    translateX: 0,
    translateY: 0,
    scale: 1
  });
  const [allPaths, setAllPaths] = useState<any[]>([]);
  const panRef = useRef<any>(null);
  const pinchRef = useRef<any>(null);
  
  // Point optimization state
  const lastPointRef = useRef<{x: number, y: number, time: number} | null>(null);
  const pointBufferRef = useRef<{x: number, y: number}[]>([]);
  const smoothingIntervalRef = useRef<number | null>(null);
  
  // Color selection state
  const [selectedColor, setSelectedColor] = useState('#FF0000'); // Default red
  const [showColorDropdown, setShowColorDropdown] = useState(false);

  // Initialize path
  useEffect(() => {
    pathRef.current = Skia.Path.Make();
  }, []);

  useEffect(() => {
    let websocket: WebSocket | null = null;
    const urls = [
      'ws://localhost:8080',
      'wss://melba-ahistorical-alexa.ngrok-free.dev'
    ];
    let currentUrlIndex = 0;
    
    const connectWebSocket = () => {
      if (currentUrlIndex >= urls.length) {
        setLastMessage('All connections failed');
        return;
      }

      const currentUrl = urls[currentUrlIndex];
      
      try {
        console.log(`🔗 Connecting to ${currentUrl}...`);
        websocket = new WebSocket(currentUrl);
        
        const timeout = setTimeout(() => {
          if (websocket && websocket.readyState === WebSocket.CONNECTING) {
            websocket.close();
            currentUrlIndex++;
            connectWebSocket();
          }
        }, 3000);
        
        websocket.onopen = () => {
          clearTimeout(timeout);
          console.log('✅ Connected!');
          setConnected(true);
          setBackendRunning(true);
          setLastMessage('Backend detected - waiting for IoT data...');
          currentUrlIndex = 0;
        };

        websocket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            
            if (message.type === 'coordinate' && message.data && pathRef.current) {
              const { x, y, action } = message.data;
              
              // Data is flowing!
              setDataFlowing(true);
              setLastDataTime(Date.now());
              
              // Reset data flow timeout
              if (dataTimeoutRef.current) {
                clearTimeout(dataTimeoutRef.current);
              }
              dataTimeoutRef.current = setTimeout(() => {
                setDataFlowing(false);
                setLastMessage('Backend connected - no IoT data received');
              }, 5000); // No data for 5 seconds = not flowing
              
              // Use optimized coordinate processing
              processCoordinate(x, y, action);
              
              setCoordinateCount(prev => prev + 1);
            } else if (message.type === 'welcome') {
              setLastMessage('Backend connected - waiting for IoT device...');
            }
          } catch (error) {
            console.error('Message error:', error);
          }
        };

        websocket.onclose = () => {
          clearTimeout(timeout);
          setConnected(false);
          setBackendRunning(false);
          setDataFlowing(false);
          setLastMessage('Backend disconnected - retrying...');
          
          if (dataTimeoutRef.current) {
            clearTimeout(dataTimeoutRef.current);
            dataTimeoutRef.current = null;
          }
          
          setTimeout(connectWebSocket, 2000);
        };

        websocket.onerror = () => {
          clearTimeout(timeout);
          setConnected(false);
          setBackendRunning(false);
          setDataFlowing(false);
          setLastMessage('Connection failed - trying next URL...');
          currentUrlIndex++;
          setTimeout(connectWebSocket, 1000);
        };

      } catch (error) {
        setLastMessage('Connection error');
        currentUrlIndex++;
        setTimeout(connectWebSocket, 2000);
      }
    };

    connectWebSocket();

    return () => {
      if (websocket) websocket.close();
      if (dataTimeoutRef.current) {
        clearTimeout(dataTimeoutRef.current);
      }
    };
  }, []);

  const clearCanvas = () => {
    if (pathRef.current) {
      pathRef.current.reset();
      setCoordinateCount(0);
      setLastMessage('Canvas cleared');
    }
  };

  // Pan gesture handler with much reduced sensitivity
  const onPanGestureEvent = (event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      // Much lower sensitivity - only 10% of original movement for precise control
      const dampingFactor = 0.1;
      setCanvasTransform(prev => ({
        ...prev,
        translateX: prev.translateX + (event.nativeEvent.translationX * dampingFactor),
        translateY: prev.translateY + (event.nativeEvent.translationY * dampingFactor)
      }));
    }
  };

  // Pinch gesture handler for zoom with much smoother scaling
  const onPinchGestureEvent = (event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      // Very gradual zoom - only 20% of the original zoom speed for precise control
      const scaleDelta = (event.nativeEvent.scale - 1) * 0.2;
      const newScale = Math.max(0.1, Math.min(5, canvasTransform.scale * (1 + scaleDelta)));
      setCanvasTransform(prev => ({
        ...prev,
        scale: newScale
      }));
    }
  };

  // Reset canvas view
  const resetView = () => {
    setCanvasTransform({ translateX: 0, translateY: 0, scale: 1 });
  };

  // Raw coordinate processing - no scaling or centering
  const processCoordinate = (x: number, y: number, action: string) => {
    const now = Date.now();
    
    // Use raw coordinates directly
    const canvasX = x;
    const canvasY = y;
    
    // Skip if point hasn't moved much (noise filtering)
    if (lastPointRef.current) {
      const deltaX = Math.abs(canvasX - lastPointRef.current.x);
      const deltaY = Math.abs(canvasY - lastPointRef.current.y);
      const timeDelta = now - lastPointRef.current.time;
      
      // Skip if movement is too small (< 0.5 units) or too recent (< 16ms = ~60fps)
      if ((deltaX < 0.5 && deltaY < 0.5) || timeDelta < 16) {
        return;
      }
    }
    
    // Update last point
    lastPointRef.current = { x: canvasX, y: canvasY, time: now };
    
    // Add to path
    if (action === 'start' || !pathRef.current) {
      pathRef.current?.moveTo(canvasX, canvasY);
      setLastMessage(`IoT Active - Started at (${Math.round(x)}, ${Math.round(y)})`);
    } else if (action === 'move') {
      pathRef.current?.lineTo(canvasX, canvasY);
      setLastMessage(`IoT Active - Moving to (${Math.round(x)}, ${Math.round(y)})`);
    }
    
    // Log at reduced frequency
    if (Math.random() < 0.1) { // Only log 10% of points
      console.log(`📐 IoT Raw: (${x.toFixed(1)}, ${y.toFixed(1)})`);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>IoT Drawing Canvas</Text>
        <View style={styles.statusIndicator}>
          <View style={styles.statusDots}>
            <Text style={[styles.statusDot, { color: backendRunning ? '#4CAF50' : '#FF5252' }]}>
              ●
            </Text>
            <Text style={[styles.statusDot, { color: dataFlowing ? '#2196F3' : '#666' }]}>
              ●
            </Text>
          </View>
        </View>
      </View>

      {/* Status */}
      <View style={styles.statusBar}>
        <View style={styles.statusInfo}>
          <Text style={styles.statusText}>{lastMessage}</Text>
          <View style={styles.statusLabels}>
            <Text style={styles.statusLabel}>
              Backend: <Text style={{ color: backendRunning ? '#4CAF50' : '#FF5252' }}>
                {backendRunning ? 'Running' : 'Offline'}
              </Text>
            </Text>
            <Text style={styles.statusLabel}>
              IoT Data: <Text style={{ color: dataFlowing ? '#2196F3' : '#666' }}>
                {dataFlowing ? 'Flowing' : 'No Signal'}
              </Text>
            </Text>
          </View>
        </View>
        <Text style={styles.countText}>Points: {coordinateCount}</Text>
      </View>

      {/* Infinite Canvas with Gesture Support */}
      <PinchGestureHandler
        ref={pinchRef}
        onGestureEvent={onPinchGestureEvent}
        simultaneousHandlers={panRef}
      >
        <PanGestureHandler
          ref={panRef}
          onGestureEvent={onPanGestureEvent}
          simultaneousHandlers={pinchRef}
          minPointers={2}
        >
          <View style={styles.canvasContainer}>
            <Canvas style={styles.canvas}>
              {pathRef.current && (
                <Path
                  path={pathRef.current}
                  style="stroke"
                  strokeWidth={4 / canvasTransform.scale} // Adjust stroke width based on zoom
                  color={selectedColor}
                  strokeCap="round"
                  strokeJoin="round"
                  transform={[
                    { scale: canvasTransform.scale },
                    { translateX: canvasTransform.translateX },
                    { translateY: canvasTransform.translateY }
                  ]}
                />
              )}
            </Canvas>
          </View>
        </PanGestureHandler>
      </PinchGestureHandler>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.button} onPress={clearCanvas}>
          <Ionicons name="refresh" size={20} color="#fff" />
          <Text style={styles.buttonText}>Clear Canvas</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={resetView}>
          <Ionicons name="locate" size={20} color="#fff" />
          <Text style={styles.buttonText}>Reset View</Text>
        </TouchableOpacity>
        
        {/* Color Chooser */}
        <View style={styles.colorChooserContainer}>
          <TouchableOpacity 
            style={[styles.colorButton, { backgroundColor: selectedColor }]} 
            onPress={() => setShowColorDropdown(!showColorDropdown)}
          >
            <Ionicons name="color-palette" size={20} color="#fff" />
          </TouchableOpacity>
          
          {showColorDropdown && (
            <View style={styles.colorDropdown}>
              {['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#000000', '#FFFFFF'].map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[styles.colorOption, { backgroundColor: color }]}
                  onPress={() => {
                    setSelectedColor(color);
                    setShowColorDropdown(false);
                  }}
                >
                  {selectedColor === color && (
                    <Ionicons name="checkmark" size={16} color={color === '#FFFFFF' ? '#000' : '#fff'} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        
        <View style={styles.zoomInfo}>
          <Text style={styles.zoomText}>
            Zoom: {(canvasTransform.scale * 100).toFixed(0)}%
          </Text>
        </View>
      </View>

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>
          🚀 Serial Bridge: cd serial-bridge && node server.js
        </Text>
        <Text style={styles.instructionText}>
          ✋ Two-finger pan to scroll • Pinch to zoom • Raw IoT coordinates used (no scaling)
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#1a1a1a',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginRight: 40, // Balance the back button
  },
  statusIndicator: {
    width: 40,
    alignItems: 'center',
  },
  statusDots: {
    flexDirection: 'row',
    gap: 4,
  },
  statusDot: {
    fontSize: 20,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  statusInfo: {
    flex: 1,
  },
  statusText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  statusLabels: {
    flexDirection: 'row',
    gap: 16,
  },
  statusLabel: {
    fontSize: 12,
    color: '#666',
  },
  countText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  canvasContainer: {
    flex: 1,
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  canvas: {
    flex: 1,
    borderRadius: 12,
  },
  controls: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flex: 0.45,
  },
  zoomInfo: {
    flex: 0.1,
    alignItems: 'center',
  },
  zoomText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  colorChooserContainer: {
    position: 'relative',
    flex: 0.15,
  },
  colorButton: {
    width: 50,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
  },
  colorDropdown: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  colorOption: {
    width: 35,
    height: 35,
    borderRadius: 18,
    margin: 4,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instructions: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  instructionText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
