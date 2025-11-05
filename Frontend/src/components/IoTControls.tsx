import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';

interface IoTControlsProps {
  isConnected: boolean;
  connectedPort?: string;
  onToggleIoT: () => void;
  onConnectSerial: () => void;
  iotEnabled: boolean;
}

const IoTControls: React.FC<IoTControlsProps> = ({
  isConnected,
  connectedPort,
  onToggleIoT,
  onConnectSerial,
  iotEnabled
}) => {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return '#4CAF50';
      case 'connecting':
        return '#FF9800';
      default:
        return '#F44336';
    }
  };

  const getStatusText = () => {
    if (isConnected && connectedPort) {
      return `Connected: ${connectedPort}`;
    }
    return isConnected ? 'Bridge Connected' : 'Not Connected';
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusContainer}>
        <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
      
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, iotEnabled ? styles.buttonActive : styles.buttonInactive]}
          onPress={onToggleIoT}
        >
          <Text style={[styles.buttonText, iotEnabled ? styles.buttonTextActive : styles.buttonTextInactive]}>
            {iotEnabled ? 'IoT Mode: ON' : 'IoT Mode: OFF'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.connectButton]}
          onPress={onConnectSerial}
          disabled={!iotEnabled}
        >
          <Text style={styles.buttonText}>
            {isConnected ? 'Reconnect' : 'Connect Serial'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  buttonActive: {
    backgroundColor: '#4CAF50',
  },
  buttonInactive: {
    backgroundColor: '#9E9E9E',
  },
  connectButton: {
    backgroundColor: '#2196F3',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  buttonTextActive: {
    color: 'white',
  },
  buttonTextInactive: {
    color: 'white',
  },
});