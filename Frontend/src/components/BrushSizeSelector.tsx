// BrushSizeSelector.tsx
import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface BrushSizeSelectorProps {
  visible: boolean;
  onClose: () => void;
  onSizeSelect: (size: number) => void;
  currentSize: number;
}

const BrushSizeSelector: React.FC<BrushSizeSelectorProps> = ({ 
  visible, 
  onClose, 
  onSizeSelect, 
  currentSize 
}) => {
  const brushSizes = [
    { name: "Extra Thin", value: 1 },
    { name: "Thin", value: 2 },
    { name: "Normal", value: 4 },
    { name: "Medium", value: 6 },
    { name: "Thick", value: 8 },
    { name: "Extra Thick", value: 12 },
  ];

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Select Brush Size</Text>
          
          {brushSizes.map((brush) => (
            <TouchableOpacity
              key={brush.value}
              onPress={() => {
                onSizeSelect(brush.value);
                onClose();
              }}
              style={[
                styles.sizeOption,
                currentSize === brush.value && styles.selectedOption
              ]}
            >
              <View style={styles.sizePreview}>
                <View 
                  style={[
                    styles.sizeDot, 
                    { 
                      width: Math.max(brush.value * 2, 8), 
                      height: Math.max(brush.value * 2, 8),
                      borderRadius: Math.max(brush.value, 4)
                    }
                  ]} 
                />
              </View>
              <Text style={styles.sizeName}>{brush.name}</Text>
              <Text style={styles.sizeValue}>{brush.value}px</Text>
              {currentSize === brush.value && (
                <Ionicons name="checkmark" size={20} color="#007AFF" />
              )}
            </TouchableOpacity>
          ))}

          <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    width: 280,
    maxWidth: '90%',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  sizeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedOption: {
    backgroundColor: '#f0f8ff',
  },
  sizePreview: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeDot: {
    backgroundColor: '#333',
  },
  sizeName: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
  sizeValue: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  cancelText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BrushSizeSelector;
