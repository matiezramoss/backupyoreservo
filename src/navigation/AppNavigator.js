// src/navigation/AppNavigator.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';

// Auth / público
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';

// App (isAdmin / isUser)
import AdminNavigator from '../isAdmin/AdminNavigator';
import UserStack from './UserStack';

// 💠 NUEVO: isCheck
import CheckNavigator from '../isCheck/CheckNavigator';

const Root = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, profile, initializing } = useAuth();

  if (initializing) return null;

  if (!user) {
    return (
      <Root.Navigator initialRouteName="Login">
        <Root.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerTitle: '' }}
        />
        <Root.Screen
          name="Register"
          component={RegisterScreen}
          options={{
            headerTitle: 'Registrate',
            headerBackVisible: false,
            headerLeft: () => null,
            gestureEnabled: false,
          }}
        />
        <Root.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
          options={{ headerTitle: 'Recuperar contraseña' }}
        />
        <Root.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
      </Root.Navigator>
    );
  }

  // 💠 Revisor humano primero
  if (profile?.isCheck === true) {
    return <CheckNavigator />;
  }

  // Admin
  if (profile?.isAdmin === true) {
    return <AdminNavigator />;
  }

  // Usuario final
  return <UserStack />;
}
