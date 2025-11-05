import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';

export default function App() {
  const router = useRouter();

  // Auto-redirect to IoT test page for testing
  useEffect(() => {
    // Add a small delay to ensure router is ready
    const timer = setTimeout(() => {
      router.replace('/test-iot');
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Show loading screen while redirecting
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#007AFF" />
      <Text style={styles.loadingText}>Loading IoT Canvas Test...</Text>
      <Text style={styles.subText}>Redirecting to test page...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  subText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
});