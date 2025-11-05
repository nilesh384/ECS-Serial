import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  TextInput, 
  Alert, 
  TouchableWithoutFeedback,
  Platform,
  ActivityIndicator,
  LogBox
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import CanvasPad, { CanvasPadHandle } from '../../src/components/CanvasPad';
import ColorSelector from '../../src/components/ColorSelector';
import BrushSizeSelector from '../../src/components/BrushSizeSelector';
import { getNote, updateNote } from '../../src/services/api';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../src/components/Header';
// import * as Print from 'expo-print';
// import * as FileSystem from 'expo-file-system';
// import * as Sharing from 'expo-sharing';
// import * as MediaLibrary from 'expo-media-library';

LogBox.ignoreLogs([
  /It looks like you might be using shared value's \.value inside reanimated inline style/,
]);
// Define the type for a menu option to keep the code clean
type MenuOption = {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  action: () => void;
};

export default function CanvasScreen() {
  const params = useLocalSearchParams();
  const id = params.id as string;
  const padRef = useRef<CanvasPadHandle | null>(null);
  const menuIconRef = useRef<View>(null);
  const router = useRouter();

  const [note, setNote] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tempTitle, setTempTitle] = useState('');
  const [tempDescription, setTempDescription] = useState('');
  
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [colorSelectorVisible, setColorSelectorVisible] = useState(false);
  const [brushSelectorVisible, setBrushSelectorVisible] = useState(false);

  const [color, setColor] = useState('#000000');
  const [brushWidth, setBrushWidth] = useState(2);

  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const n = await getNote(id);
        setNote(n);
        setTitle(n.title || '');
        setDescription(n.description || '');
        setTempTitle(n.title || '');
        setTempDescription(n.description || '');
        setTimeout(() => padRef.current?.load(n.strokes || []), 100);
      } catch (e) {
        Alert.alert('Error', 'Failed to load the note.');
      }
    })();
  }, [id]);

  const handleColorChange = (newColor: string) => {
    setColor(newColor);
    padRef.current?.setColor(newColor);
  };

  const handleBrushSizeChange = (newWidth: number) => {
    setBrushWidth(newWidth);
    padRef.current?.setWidth(newWidth); // ✅ FIXED HERE
  };

  const onSave = async () => {
    setIsSaving(true);
    try {
      const strokes = padRef.current?.getStrokes() || [];
      await updateNote(id, { strokes, title, description });
    } catch (e) {
      console.warn(e);
      Alert.alert('Error', 'Failed to save the note.');
    } finally {
      setIsSaving(false);
    }
  };

  // Autosave when navigating back from the canvas screen
  const handleBack = async () => {
    setIsSaving(true);
    try {
      const strokes = padRef.current?.getStrokes() || [];
      await updateNote(id, { strokes, title, description });
    } catch (e) {
      console.warn('Autosave failed', e);
      Alert.alert('Warning', 'Failed to autosave changes.');
    } finally {
      setIsSaving(false);
      router.back();
    }
  };

  const onDownload = () => {
    Alert.alert('Download', 'PDF export feature will be implemented once the development build is ready.');
  };

  // Toolbar action functions
  const handleUndo = () => {
    padRef.current?.undo();
  };

  const handleRedo = () => {
    padRef.current?.redo();
  };

  const showColorPicker = () => {
    setColorSelectorVisible(true);
  };

  const showBrushSizePicker = () => {
    setBrushSelectorVisible(true);
  };

  const handleUpdateNote = async () => {
    try {
      setTitle(tempTitle);
      setDescription(tempDescription);
      const strokes = padRef.current?.getStrokes() || [];
      await updateNote(id, { strokes, title: tempTitle, description: tempDescription });
      setDetailsVisible(false);
    } catch (error) {
      console.error('Failed to update note:', error);
      Alert.alert('Error', 'Failed to update note details.');
    }
  };
  
  // This function measures the icon's position and opens the menu
  const toggleMenu = () => {
    menuIconRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setMenuPosition({
        top: pageY + height + 5, // Position below the icon
        right: Platform.OS === 'android' ? 10 : 20, // Adjust for screen edge difference
      });
      setMenuVisible(true);
    });
  };

  const menuOptions: MenuOption[] = [
    { 
      icon: 'information-circle-outline',
      text: 'Info',
      action: () => {
        setMenuVisible(false);
        // ensure latest note data
        (async () => {
          try {
            const n = await getNote(id);
            setNote(n);
            setTempTitle(title);
            setTempDescription(description);
            setDetailsVisible(true);
          } catch (e) {
            Alert.alert('Error', 'Failed to load details');
          }
        })();
      }
    },
    { 
      icon: 'create-outline', 
      text: 'Edit Details', 
      action: () => {
        setMenuVisible(false);
        setEditModalVisible(true);
      } 
    },
    { 
      icon: 'save-outline', 
      text: 'Save', 
      action: () => {
        setMenuVisible(false);
        onSave();
      }
    },
    { 
      icon: 'download-outline', 
      text: 'Download', 
      action: () => {
        setMenuVisible(false);
        onDownload();
      } 
    },
  ];

  return (
    <View style={styles.container}>
      <Header
        title={title || "DigiNote"}
        onBackPress={handleBack}
        rightComponent={
          <TouchableOpacity ref={menuIconRef} onPress={toggleMenu}>
            <Ionicons name="ellipsis-vertical" size={24} color="#000" />
          </TouchableOpacity>
        }
      />
      
      {/* Drawing Tools Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.toolGroup}>
          <TouchableOpacity style={styles.toolButton} onPress={handleUndo}>
            <Ionicons name="arrow-undo" size={22} color="#333" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.toolButton} onPress={handleRedo}>
            <Ionicons name="arrow-redo" size={22} color="#333" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.toolGroup}>
          <TouchableOpacity style={styles.colorButton} onPress={showColorPicker}>
            <View style={[styles.colorIndicator, { backgroundColor: color }]} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.brushButton} onPress={showBrushSizePicker}>
            <Ionicons name="brush" size={20} color="#333" />
            <Text style={styles.brushSizeText}>{brushWidth}</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.toolGroup}>
          <TouchableOpacity style={styles.saveButton} onPress={onSave}>
            <Ionicons name="save-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.canvasContainer}>
        <CanvasPad ref={padRef} />
      </View>

      {/* Dropdown Menu Modal */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
          <View style={styles.overlay}>
            <View style={[styles.menuContainer, { top: menuPosition.top, right: menuPosition.right }]}>
              {menuOptions.map((option, index) => (
                <TouchableOpacity key={index} style={styles.menuItem} onPress={option.action}>
                  <Ionicons name={option.icon} size={22} color="#333" />
                  <Text style={styles.menuText}>{option.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Edit Details Modal */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalCenter}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Details</Text>
            <TextInput
              placeholder="Title"
              value={title}
              onChangeText={setTitle}
              style={styles.input}
            />
            <TextInput
              placeholder="Description"
              value={description}
              onChangeText={setDescription}
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Text style={{ color: '#666' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditModalVisible(false); }}>
                <Text style={{ color: '#007AFF', fontWeight: '700' }}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Note Details Modal */}
      <Modal visible={detailsVisible} transparent animationType="slide">
        <View style={styles.modalCenter}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Note Details</Text>
            <TextInput
              style={styles.input}
              placeholder="Title"
              value={tempTitle}
              onChangeText={setTempTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Description"
              value={tempDescription}
              onChangeText={setTempDescription}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setDetailsVisible(false)}>
                <Text style={{ color: '#666', fontSize: 16 }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleUpdateNote}>
                <Text style={{ color: '#007AFF', fontSize: 16, fontWeight: '600' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Color Selector Modal */}
      <ColorSelector
        visible={colorSelectorVisible}
        onClose={() => setColorSelectorVisible(false)}
        onColorSelect={handleColorChange}
      />

      {/* Brush Size Selector Modal */}
      <BrushSizeSelector
        visible={brushSelectorVisible}
        onClose={() => setBrushSelectorVisible(false)}
        currentSize={brushWidth}
        onSizeSelect={handleBrushSizeChange}
      />

      {/* Saving Overlay */}
      <Modal visible={isSaving} transparent animationType="fade">
        <View style={styles.savingOverlay}>
          <View style={styles.savingBox}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.savingText}>Saving...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toolGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolButton: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  colorButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  brushButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  saveButton: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  brushSizeText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600',
  },
  canvasContainer: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  menuContainer: {
    position: 'absolute',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 5,
    width: 200,
    // iOS shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    // Android shadow
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  menuText: {
    fontSize: 16,
    marginLeft: 15,
  },
  modalCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
  },
  modalTitle: {
    fontWeight: '700',
    fontSize: 18,
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    borderRadius: 6,
    marginBottom: 12,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    gap: 20,
  },
  savingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingBox: {
    padding: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
  },
});