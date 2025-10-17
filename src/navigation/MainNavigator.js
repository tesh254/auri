import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Icon, ActivityIndicator } from 'react-native-paper';
import { useComicContext } from '../../context/ComicContext';

import HomeScreen from '../screens/HomeScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ComicReader from '../screens/ComicReader';
import CustomTabBar from './CustomTabBar';
import ProgressModal from '../components/ProgressModal';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Import document picker for adding comics
import * as DocumentPicker from 'expo-document-picker';
import { Alert } from 'react-native';
import { processComicFile } from '../services/ComicService';

const MainNavigator = () => {
  const { addComic } = useComicContext();
  const navigationRef = useNavigationContainerRef();
  const [currentRoute, setCurrentRoute] = useState('Tabs');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  const handleAddComic = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/x-rar-compressed', 'application/x-cbr', 'application/x-cbz'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        setIsModalVisible(true);
        setModalMessage('Unzipping comic...');
        const uri = result.assets[0].uri;
        const fileName = result.assets[0].name;
        console.log('Selected file:', uri);
        
        // Simulate some delay for unzipping
        await new Promise(resolve => setTimeout(resolve, 1500));

        setModalMessage('Almost there...');
        // Process the comic file (extract and get metadata)
        const processedComic = await processComicFile(uri, fileName);
        
        // Add the comic to the library
        const addedComic = await addComic(processedComic);
        if (addedComic) {
          Alert.alert('Comic Added', `Successfully added: ${fileName}`);
        } else {
          Alert.alert('Error', 'Failed to add comic to library');
        }
      } else {
        console.log('Document picker was cancelled');
      }
    } catch (error) {
      console.error('Error picking or processing document:', error);
      Alert.alert('Error', 'Failed to select or process comic file');
    } finally {
      setIsModalVisible(false);
      setModalMessage('');
    }
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        setCurrentRoute(navigationRef.getCurrentRoute().name);
      }}
      onStateChange={async () => {
        const currentRouteName = navigationRef.getCurrentRoute().name;
        setCurrentRoute(currentRouteName);
      }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen 
          name="Tabs" 
          options={{ headerShown: false }}
          component={() => (
            <Tab.Navigator
              screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                  display: 'none', // Hide default tab bar since we're using custom one
                },
              }}>
              <Tab.Screen 
                name="Home" 
                component={HomeScreen} 
                options={{ 
                  tabBarLabel: 'Home',
                }} 
              />
              <Tab.Screen 
                name="Library" 
                component={LibraryScreen} 
                options={{ 
                  tabBarLabel: 'Library',
                }} 
              />
            </Tab.Navigator>
          )}
        />
        <Stack.Screen name="ComicReader" component={ComicReader} />
      </Stack.Navigator>

      <ProgressModal visible={isModalVisible} message={modalMessage} />

      {/* Plus Button - Positioned above the tab bar */}
      {currentRoute !== 'ComicReader' && (
        <TouchableOpacity
          style={styles.plusButton}
          onPress={handleAddComic}
          activeOpacity={0.8}
          disabled={isModalVisible}
        >
          <Icon source="plus" size={30} color="#450693" />
        </TouchableOpacity>
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  plusButton: {
    position: 'absolute',
    bottom: 60, // Position it above the tab bar
    left: '50%',
    marginLeft: -35,
    width: 70,
    height: 70,
    borderRadius: 20, // Squircle shape (less rounded than full circle)
    backgroundColor: '#FFC400',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 10, // Ensure it's above other elements
  },
});

export default MainNavigator;