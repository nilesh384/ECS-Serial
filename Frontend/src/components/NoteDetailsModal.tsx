import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Define a simple type for the note data this component expects
type NoteData = {
  title?: string;
  description?: string;
  createdAt?: string;
  lastUpdated?: string;
  size?: number;
};

// Define the component's props
type NoteDetailsModalProps = {
  visible: boolean;
  onClose: () => void;
  note: NoteData | null;
};

// A helper function to format file sizes
const formatBytes = (bytes: number | null | undefined, decimals = 2): string => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};


// A small sub-component for consistent row styling
const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);


export const NoteDetailsModal = ({ visible, onClose, note }: NoteDetailsModalProps) => {
  if (!note) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <StatusBar style="light" />
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill}>
        {/* Allows tapping the background to close the modal */}
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.modalCenter}>
            {/* Prevents the modal from closing when the content itself is tapped */}
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Ionicons name="information-circle-outline" size={24} color="#333" />
                  <Text style={styles.modalTitle}>Note Details</Text>
                </View>

                <DetailRow label="Title" value={note.title || 'Untitled'} />
                {note.description ? <DetailRow label="Description" value={note.description} /> : null}
                <DetailRow label="Created" value={note.createdAt ? new Date(note.createdAt).toLocaleString() : '—'} />
                <DetailRow label="Updated" value={note.lastUpdated ? new Date(note.lastUpdated).toLocaleString() : '—'} />
                <DetailRow label="Size" value={formatBytes(note.size)} />
                
                <View style={styles.modalActions}>
                  <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                    <Text style={styles.closeButtonText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
    paddingBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginLeft: 10,
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
  },

  modalActions: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  closeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});