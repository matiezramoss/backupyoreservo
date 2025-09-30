// // src/isAdmin/AdminNavigator.js
// import React from 'react';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';

// import AdminHomeScreen from '../isAdmin/screens/AdminHomeScreen';
// import AdminReservasListaScreen from '../isAdmin/screens/AdminReservasListaScreen';
// import AdminReservasScreen from '../isAdmin/screens/AdminReservasScreen';
// import AdminComplejoScreen from '../isAdmin/screens/AdminComplejoScreen';

// const Stack = createNativeStackNavigator();

// export default function AdminNavigator() {
//   return (
//     <Stack.Navigator initialRouteName="AdminHome">
//       {/* Pantalla principal del admin */}
//       <Stack.Screen
//         name="AdminHome"
//         component={AdminHomeScreen}
//         options={{
//           title: 'Panel admin',
//           headerBackVisible: false,
//           gestureEnabled: false,
//         }}
//       />

//       {/* Pantalla de reservas (vista general con tabs/slots) */}
//       <Stack.Screen
//         name="AdminReservas"
//         component={AdminReservasScreen}
//         options={{ title: 'Reservas' }}
//       />

//       {/* Listado de reservas HOY / SIGUIENTES según params.scope */}
//       <Stack.Screen
//         name="AdminReservasLista"
//         component={AdminReservasListaScreen}
//         options={({ route }) => ({
//           // Cambiamos el título dinámicamente según scope
//           title:
//             route.params?.scope === 'future'
//               ? 'Reservas siguientes'
//               : 'Reservas de hoy',
//         })}
//       />

//       {/* Perfil del complejo */}
//       <Stack.Screen
//         name="AdminComplejo"
//         component={AdminComplejoScreen}
//         options={{ title: 'Mi complejo' }}
//       />
//     </Stack.Navigator>
//   );
// }

// src/isAdmin/AdminNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminHomeScreen from './screens/AdminHomeScreen';
import AdminReservasListaScreen from './screens/AdminReservasListaScreen';
import AdminReservasScreen from './screens/AdminReservasScreen';
import AdminComplejoScreen from './screens/AdminComplejoScreen';
import AdminMenu from './components/AdminMenu';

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
    </Stack.Navigator>
  );
}
