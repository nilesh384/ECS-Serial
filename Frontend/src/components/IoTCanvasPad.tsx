import React, { forwardRef, useImperativeHandle, useState, useCallback, useRef, useEffect } from 'react';
import { View, Dimensions } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { SerialBridgeClient, CoordinateData } from '../services/serialBridge';

const { width, height } = Dimensions.get('window');

export interface Stroke {
  points: { x: number; y: number }[]; // Store the original points instead of SkPath
  color: string;
  width: number;
  source: 'touch' | 'iot'; // Track the source of the stroke
}

export interface IoTCanvasPadHandle {
  getStrokes: () => Stroke[];
  load: (strokes: Stroke[]) => void;
  exportSVG?: () => string;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  setColor: (color: string) => void;
  setWidth: (width: number) => void;
  toggleIoTMode: () => void;
  connectToSerial: (port?: string) => void;
  isIoTConnected: () => boolean;
}

interface Props {
  onIoTStatusChange?: (connected: boolean, port?: string) => void;
  iotColor?: string;
  iotStrokeWidth?: number;
  externalCoordinates?: CoordinateData[]; // Add prop for external coordinate data
  useExternalData?: boolean; // Flag to use external data instead of internal WebSocket
}

const IoTCanvasPad = forwardRef<IoTCanvasPadHandle, Props>(({ 
  onIoTStatusChange, 
  iotColor = '#FF6B6B', 
  iotStrokeWidth = 3,
  externalCoordinates = [],
  useExternalData = false
}, ref) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [iotCurrentPoints, setIoTCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [color, setColorState] = useState('#000000');
  const [width, setWidthState] = useState(2);
  const [history, setHistory] = useState<Stroke[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [iotEnabled, setIoTEnabled] = useState(true);
  const [iotConnected, setIoTConnected] = useState(false);
  const [connectedPort, setConnectedPort] = useState<string>('');
  
  const viewRef = useRef<View>(null);
  const [viewPosition, setViewPosition] = useState({ x: 0, y: 0 });
  const serialClient = useRef<SerialBridgeClient | null>(null);
  
  // Use full screen dimensions for canvas
  const canvasWidth = width;
  const canvasHeight = height;

  // Scale factor for IoT coordinates (adjust based on your IoT device's coordinate system)
  const margin = 20; // Add margin to prevent edge clipping
  const [scaleX, setScaleX] = useState((canvasWidth - margin * 2) / 1000); // Scale with margin
  const [scaleY, setScaleY] = useState((canvasHeight - margin * 2) / 1000); // Scale with margin
  const [offsetX, setOffsetX] = useState(margin); // Offset by margin
  const [offsetY, setOffsetY] = useState(margin); // Offset by margin

  useEffect(() => {
    if (iotEnabled && !useExternalData) {
      initializeSerialConnection();
    }
    
    return () => {
      if (serialClient.current) {
        serialClient.current.close();
      }
    };
  }, [iotEnabled, useExternalData]);

  // Handle external coordinate data
  useEffect(() => {
    if (useExternalData && externalCoordinates.length > 0) {
      const latestCoordinate = externalCoordinates[externalCoordinates.length - 1];
      handleIoTCoordinate(latestCoordinate);
    }
  }, [externalCoordinates, useExternalData]);

  const initializeSerialConnection = () => {
    try {
      console.log('🚀 Creating new SerialBridgeClient with updated connection logic...');
      serialClient.current = new SerialBridgeClient();
      
      serialClient.current.on('connected', () => {
        console.log('✅ IoT Bridge connected');
        setIoTConnected(true);
        onIoTStatusChange?.(true);
      });

      serialClient.current.on('disconnected', () => {
        console.log('🔌 IoT Bridge disconnected');
        setIoTConnected(false);
        setConnectedPort('');
        onIoTStatusChange?.(false);
      });

      serialClient.current.on('serial_status', (status: any) => {
        if (status.status === 'connected') {
          setConnectedPort(status.port);
          onIoTStatusChange?.(true, status.port);
        }
      });

      serialClient.current.on('coordinate', (data: CoordinateData) => {
        handleIoTCoordinate(data);
      });

      serialClient.current.on('stroke_complete', (strokeData: CoordinateData[]) => {
        handleIoTStrokeComplete(strokeData);
      });

    } catch (error) {
      console.error('❌ Failed to initialize serial connection:', error);
    }
  };

  const scaleIoTCoordinate = (x: number, y: number) => {
    // Scale and translate IoT coordinates to canvas coordinates
    // You may need to adjust these values based on your IoT device's coordinate system
    const scaledX = (x * scaleX) + offsetX;
    const scaledY = (y * scaleY) + offsetY;
    
    // Ensure coordinates are within canvas bounds
    const clampedX = Math.max(0, Math.min(canvasWidth, scaledX));
    const clampedY = Math.max(0, Math.min(canvasHeight, scaledY));
    
    console.log(`🎨 Scaling: (${x},${y}) -> (${scaledX.toFixed(1)},${scaledY.toFixed(1)}) -> (${clampedX.toFixed(1)},${clampedY.toFixed(1)})`);
    
    return { x: clampedX, y: clampedY };
  };

  const handleIoTCoordinate = (data: CoordinateData) => {
    if (!iotEnabled) return;

    const scaledPoint = scaleIoTCoordinate(data.x, data.y);
    
    switch (data.action) {
      case 'start':
        setIoTCurrentPoints([scaledPoint]);
        break;
      case 'move':
        setIoTCurrentPoints(prev => [...prev, scaledPoint]);
        break;
      case 'end':
        setIoTCurrentPoints(prev => {
          const finalPoints = [...prev, scaledPoint];
          if (finalPoints.length > 1) {
            addIoTStroke(finalPoints);
          }
          return [];
        });
        break;
    }
  };

  const handleIoTStrokeComplete = (strokeData: CoordinateData[]) => {
    if (!iotEnabled) return;

    const scaledPoints = strokeData.map(point => scaleIoTCoordinate(point.x, point.y));
    if (scaledPoints.length > 1) {
      addIoTStroke(scaledPoints);
    }
    setIoTCurrentPoints([]);
  };

  const addIoTStroke = (points: { x: number; y: number }[]) => {
    const newStroke: Stroke = {
      points,
      color: iotColor,
      width: iotStrokeWidth,
      source: 'iot'
    };
    
    setStrokes(prev => {
      const newStrokes = [...prev, newStroke];
      setHistory(prevHistory => [...prevHistory.slice(0, historyIndex + 1), newStrokes]);
      setHistoryIndex(prevIndex => prevIndex + 1);
      return newStrokes;
    });
  };

  const onLayout = useCallback((event: any) => {
    const { x, y, width: layoutWidth, height: layoutHeight } = event.nativeEvent.layout;
    setViewPosition({ x, y });
    
    // Auto-calculate scale factors based on canvas size
    // Assuming IoT device sends coordinates in range 0-1000
    setScaleX(layoutWidth / 1000);
    setScaleY(layoutHeight / 1000);
  }, []);

  const createPath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return Skia.Path.Make();
    const path = Skia.Path.Make();
    path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      path.lineTo(points[i].x, points[i].y);
    }
    return path;
  };

  const onGestureEvent = useCallback((event: any) => {
    if (!iotEnabled) return; // Disable touch input when IoT mode is active

    const { x, y, state } = event.nativeEvent;
    
    if (state === State.BEGAN) {
      setCurrentPoints([{ x, y }]);
    } else if (state === State.ACTIVE) {
      setCurrentPoints(prev => [...prev, { x, y }]);
    } else if (state === State.END || state === State.CANCELLED || state === State.FAILED) {
      if (currentPoints.length > 1) {
        const newStroke: Stroke = {
          points: [...currentPoints],
          color,
          width,
          source: 'touch'
        };
        const newStrokes = [...strokes, newStroke];
        setStrokes(newStrokes);
        setHistory(prev => [...prev.slice(0, historyIndex + 1), newStrokes]);
        setHistoryIndex(prev => prev + 1);
        setCurrentPoints([]);
      } else {
        setCurrentPoints([]);
      }
    }
  }, [currentPoints, color, width, historyIndex, strokes, iotEnabled]);

  useImperativeHandle(ref, () => ({
    getStrokes: () => {
      let finalStrokes = [...strokes];
      
      // Include current touch stroke if any
      if (currentPoints.length > 1) {
        const currentStroke: Stroke = {
          points: [...currentPoints],
          color,
          width,
          source: 'touch'
        };
        finalStrokes = [...strokes, currentStroke];
      }
      
      // Include current IoT stroke if any
      if (iotCurrentPoints.length > 1) {
        const currentIoTStroke: Stroke = {
          points: [...iotCurrentPoints],
          color: iotColor,
          width: iotStrokeWidth,
          source: 'iot'
        };
        finalStrokes = [...finalStrokes, currentIoTStroke];
      }
      
      return finalStrokes;
    },
    load: (loadedStrokes: Stroke[]) => {
      setStrokes(loadedStrokes);
      setHistory([loadedStrokes]);
      setHistoryIndex(0);
    },
    exportSVG: () => {
      return '';
    },
    clear: () => {
      setStrokes([]);
      setCurrentPoints([]);
      setIoTCurrentPoints([]);
      setHistory([[]]);
      setHistoryIndex(0);
    },
    undo: () => {
      if (historyIndex > 0) {
        setHistoryIndex(historyIndex - 1);
        setStrokes(history[historyIndex - 1]);
      }
    },
    redo: () => {
      if (historyIndex < history.length - 1) {
        setHistoryIndex(historyIndex + 1);
        setStrokes(history[historyIndex + 1]);
      }
    },
    setColor: (newColor: string) => {
      setColorState(newColor);
    },
    setWidth: (newWidth: number) => {
      setWidthState(newWidth);
    },
    toggleIoTMode: () => {
      setIoTEnabled(prev => !prev);
    },
    connectToSerial: (port?: string) => {
      if (serialClient.current) {
        if (port) {
          serialClient.current.connectToPort(port);
        } else {
          serialClient.current.listPorts();
        }
      }
    },
    isIoTConnected: () => iotConnected
  }));

  return (
    <PanGestureHandler onGestureEvent={onGestureEvent} enabled={!iotEnabled}>
      <View ref={viewRef} style={{ flex: 1, backgroundColor: 'white' }} onLayout={onLayout}>
        <Canvas style={{ flex: 1 }}>
          {/* Render completed strokes */}
          {strokes.map((stroke, index) => (
            <Path
              key={index}
              path={createPath(stroke.points)}
              color={stroke.color}
              style="stroke"
              strokeWidth={stroke.width}
              strokeCap="round"
              strokeJoin="round"
            />
          ))}
          
          {/* Render current touch stroke */}
          {currentPoints.length > 1 && (
            <Path
              path={createPath(currentPoints)}
              color={color}
              style="stroke"
              strokeWidth={width}
              strokeCap="round"
              strokeJoin="round"
            />
          )}
          
          {/* Render current IoT stroke */}
          {iotCurrentPoints.length > 1 && (
            <Path
              path={createPath(iotCurrentPoints)}
              color={iotColor}
              style="stroke"
              strokeWidth={iotStrokeWidth}
              strokeCap="round"
              strokeJoin="round"
            />
          )}
        </Canvas>
      </View>
    </PanGestureHandler>
  );
});

export default IoTCanvasPad;