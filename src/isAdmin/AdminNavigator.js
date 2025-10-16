// src/isAdmin/AdminNavigator.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminMenu from './components/AdminMenu';
import AdminComplejoScreen from './screens/AdminComplejoScreen';
import AdminHomeScreen from './screens/AdminHomeScreen';
import AdminReservasListaScreen from './screens/AdminReservasListaScreen';
import AdminReservasScreen from './screens/AdminReservasScreen';

// 🔹 NUEVAS SCREENS (LIQUIDACIONES ADMIN)
import AdminLiquidacionDetailScreen from './screens/AdminLiquidacionDetailScreen';
import AdminLiquidacionesByDayScreen from './screens/AdminLiquidacionesByDayScreen';

const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="AdminHome"
      screenOptions={{
        headerRight: () => <AdminMenu />, // 🍔 menú en la esquina superior derecha
      }}
    >
      <Stack.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{
          title: 'Panel admin',
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="AdminReservas"
        component={AdminReservasScreen}
        options={{ title: 'Reservas' }}
      />
      <Stack.Screen
        name="AdminReservasLista"
        component={AdminReservasListaScreen}
        options={{ title: 'Registro del día' }}
      />
      <Stack.Screen
        name="AdminComplejo"
        component={AdminComplejoScreen}
        options={{ title: 'Mi complejo' }}
      />

      {/* ✅ NUEVAS: LIQUIDACIONES ADMIN */}
      <Stack.Screen
        name="AdminLiquidacionesByDay"
        component={AdminLiquidacionesByDayScreen}
        options={{ title: 'Liquidaciones (Admin)' }}
      />
      <Stack.Screen
        name="AdminLiquidacionDetail"
        component={AdminLiquidacionDetailScreen}
        options={{ title: 'Detalle del día' }}
      />
    </Stack.Navigator>
  );
}
