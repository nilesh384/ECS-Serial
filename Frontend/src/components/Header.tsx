import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
// We MUST use this hook to get the status bar height without blocking the screen
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Define the types for the component's props
type HeaderProps = {
  title: string;
  canGoBack?: boolean;
  onBackPress?: () => void;
  leftComponent?: React.ReactNode;
  rightComponent?: React.ReactNode;
  headerStyle?: ViewStyle;
};

const Header = ({ title, canGoBack = true, onBackPress, leftComponent, rightComponent, headerStyle }: HeaderProps) => {
  const router = useRouter();
  // This hook gets the actual height of the status bar/notch area
  const insets = useSafeAreaInsets();

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress(); // Use the custom handler if provided
    } else if (router.canGoBack()) {
      router.back(); // Otherwise, use the default router back action
    }
  };

  // This logic to decide what to render on the left is kept exactly the same
  const renderLeftComponent = () => {
    if (leftComponent) {
      return leftComponent;
    }
    if (canGoBack && router.canGoBack()) {
      return (
        <TouchableOpacity onPress={handleBackPress} style={styles.button}>
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
      );
    }
    return null; // Return an empty view if nothing should be there
  };

  return (
    // We use a regular View and apply the top inset as padding.
    // This makes the header taller to avoid the notch, but allows the modal to draw over it.
    <View style={[styles.container, headerStyle, { paddingTop: insets.top }]}>
      {/* Left Section */}
      <View style={styles.sideContainerBack}>
        {renderLeftComponent()}
      </View>

      {/* Center Section: Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
      </View>

      {/* Right Section: Custom Component */}
      <View style={styles.sideContainerDots}>
        {rightComponent}
      </View>
    </View>
  );
};

// The styles are updated to work with the new View structure
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f4f4f8', // Match the background of your app screen
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60, // Use minHeight to accommodate padding
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#A7A7A7',
  },
  sideContainerBack: {
    width: 60,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sideContainerDots: {
    width: 60,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  button: {
    padding: 8,
  },
});

export default Header;