import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ComicProvider } from './context/ComicContext';
import MainNavigator from './src/navigation/MainNavigator';
import { View } from "react-native";

export default function App() {
  return (
    <ComicProvider>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: '#450693' }}>
          <MainNavigator />
          <StatusBar style="light" backgroundColor="#FFC400" />
        </View>
      </SafeAreaProvider>
    </ComicProvider>
  );
}
