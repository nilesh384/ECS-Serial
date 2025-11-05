import React, { forwardRef, useImperativeHandle, useState, useCallback, useRef } from 'react';
import { View, Dimensions } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { PanGestureHandler, State } from 'react-native-gesture-handler';

const { width, height } = Dimensions.get('window');

export interface Stroke {
  points: { x: number; y: number }[]; // Store the original points instead of SkPath
  color: string;
  width: number;
}

export interface CanvasPadHandle {
  getStrokes: () => Stroke[];
  load: (strokes: Stroke[]) => void;
  exportSVG?: () => string;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  setColor: (color: string) => void;
  setWidth: (width: number) => void;
}

const CanvasPad = forwardRef<CanvasPadHandle>((props, ref) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [color, setColorState] = useState('#000000');
  const [width, setWidthState] = useState(2);
  const [history, setHistory] = useState<Stroke[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const viewRef = useRef<View>(null);
  const [viewPosition, setViewPosition] = useState({ x: 0, y: 0 });

  const onLayout = useCallback((event: any) => {
    const { x, y } = event.nativeEvent.layout;
    setViewPosition({ x, y });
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
    const { x, y, state } = event.nativeEvent;
    
    if (state === State.BEGAN) {
      setCurrentPoints([{ x, y }]);
    } else if (state === State.ACTIVE) {
      setCurrentPoints(prev => {
        const newPoints = [...prev, { x, y }];
        return newPoints;
      });
    } else if (state === State.END || state === State.CANCELLED || state === State.FAILED) {
      if (currentPoints.length > 1) {
        const newStroke: Stroke = {
          points: [...currentPoints],
          color,
          width,
        };
        const newStrokes = [...strokes, newStroke];
        setStrokes(newStrokes);
        setHistory(prev => [...prev.slice(0, historyIndex + 1), newStrokes]);
        setHistoryIndex(prev => prev + 1);
        setCurrentPoints([]);
      } else {
        setCurrentPoints([]); // Clear current points even if not enough
      }
    }
  }, [currentPoints, color, width, historyIndex, strokes]);

  useImperativeHandle(ref, () => ({
    getStrokes: () => {
      // If there are current points being drawn, include them as a final stroke
      let finalStrokes = [...strokes];
      if (currentPoints.length > 1) {
        const currentStroke: Stroke = {
          points: [...currentPoints],
          color,
          width,
        };
        finalStrokes = [...strokes, currentStroke];
      }
      
      return finalStrokes;
    },
    load: (loadedStrokes: Stroke[]) => {
      setStrokes(loadedStrokes);
      setHistory([loadedStrokes]);
      setHistoryIndex(0);
    },
    exportSVG: () => {
      // Implement SVG export if needed
      return '';
    },
    clear: () => {
      setStrokes([]);
      setCurrentPoints([]);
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
  }));

  return (
    <PanGestureHandler onGestureEvent={onGestureEvent}>
      <View ref={viewRef} style={{ flex: 1, backgroundColor: 'white' }} onLayout={onLayout}>
        <Canvas style={{ flex: 1 }}>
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
        </Canvas>
      </View>
    </PanGestureHandler>
  );
});

export default CanvasPad;