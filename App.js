// App.js
import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import 'react-native-gesture-handler';

// Tus imports existentes (default):
import AuthProvider from './src/context/AuthProvider';
import AppNavigator from './src/navigation/AppNavigator';

// Nuevo: pantalla de splash animado (usa src/screens/logo.png internamente)
import SplashScreen from './src/screens/SplashScreen';

export default function App() {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    // Mostramos el splash ~1.8s; ajustá el tiempo si querés
    const t = setTimeout(() => setBooting(false), 3000);
    return () => clearTimeout(t);
  }, []);

  return (
    <AuthProvider>
      <NavigationContainer>
        {booting ? <SplashScreen /> : <AppNavigator />}
      </NavigationContainer>
    </AuthProvider>
  );
}
