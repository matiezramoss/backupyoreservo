// // src/navigation/UserStack.js
// import React from 'react';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import MpSandboxScreen from '../isUser/screens/MpSandboxScreen';
// // Tabs y pantallas de usuario
// import UserTabs from './UserTabs';
// import CheckoutScreen from '../isUser/screens/CheckoutScreen';
// import TorneosScreen from '../isUser/screens/TorneosScreen';
// import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';
// import NewsDetailScreen from '../isUser/screens/NewsDetailScreen';

// // 👇 Nueva pantalla: Mis reservas (isUser)
// import MyBookingsScreen from '../isUser/screens/MyBookingsScreen';

// // 👇 Owner (ya existen en tu repo)
// import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';
// import OwnerStudioScreen from '../isOwner/OwnerStudioScreen';

// const Stack = createNativeStackNavigator();

// export default function UserStack() {
//   return (
//     <Stack.Navigator>
//       <Stack.Screen
//         name="UserTabs"
//         component={UserTabs}
//         options={{ headerShown: false }}
//       />

//       <Stack.Screen
//         name="Checkout"
//         component={CheckoutScreen}
//         options={{
//           title: 'Confirmar reserva',
//           headerTitleAlign: 'center',
//           headerBackTitle: 'Volver',
//         }}
//       />

//       <Stack.Screen
//         name="Torneos"
//         component={TorneosScreen}
//         options={{
//           title: 'Torneos',
//           headerBackTitle: 'Volver',
//         }}
//       />

//       <Stack.Screen
//         name="NewsDetailScreen"
//         component={NewsDetailScreen}
//         options={{
//           title: 'Detalle',
//           headerBackTitle: 'Volver',
//         }}
//       />

//       <Stack.Screen
//         name="ComplejoDetalle"
//         component={ComplejoDetalleScreen}
//         options={{
//           title: 'Detalle del complejo',
//           headerBackTitle: 'Volver',
//         }}
//       />

//       {/* =================== Mis reservas (usuario) =================== */}
//       <Stack.Screen
//         name="MyBookings"
//         component={MyBookingsScreen}
//         options={{
//           title: 'Mis reservas',
//           headerBackTitle: 'Volver',
//         }}
//       />
//       {/* ============================================================= */}

//       {/* ========= Rutas del OWNER accesibles desde el menú ========= */}
//       <Stack.Screen
//         name="OwnerPanel"
//         component={OwnerPanelScreen}
//         options={{
//           title: 'Owner Panel',
//           headerBackTitle: 'Volver',
//         }}
//       />

//       <Stack.Screen
//         name="OwnerStudio"
//         component={OwnerStudioScreen}
//         options={{
//           title: 'Owner Studio',
//           headerBackTitle: 'Volver',
//         }}
//       />
//       {/* ============================================================ */}
//       <Stack.Screen
//   name="MpSandbox"
//   component={MpSandboxScreen}
//   options={{ title: 'Pago de prueba' }}
// />
//     </Stack.Navigator>
//   );
// }


// src/navigation/UserStack.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Tabs y pantallas de usuario
import UserTabs from './UserTabs';
import CheckoutScreen from '../isUser/screens/CheckoutScreen';
import TorneosScreen from '../isUser/screens/TorneosScreen';
import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';
import NewsDetailScreen from '../isUser/screens/NewsDetailScreen';

// 👇 Nueva pantalla: Mis reservas (isUser)
import MyBookingsScreen from '../isUser/screens/MyBookingsScreen';

// 👇 Owner (ya existen en tu repo)
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';
import OwnerStudioScreen from '../isOwner/OwnerStudioScreen';

// 👇 NUEVA: Disponibilidad para un solo complejo
import DisponibilidadComplejoScreen from '../isUser/screens/DisponibilidadComplejoScreen';

const Stack = createNativeStackNavigator();

export default function UserStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="UserTabs"
        component={UserTabs}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          title: 'Confirmar reserva',
          headerTitleAlign: 'center',
        }}
      />

      <Stack.Screen
        name="Torneos"
        component={TorneosScreen}
        options={{ title: 'Torneos' }}
      />

      <Stack.Screen
        name="NewsDetailScreen"
        component={NewsDetailScreen}
        options={{ title: 'Detalle' }}
      />

      <Stack.Screen
        name="ComplejoDetalle"
        component={ComplejoDetalleScreen}
        options={{ title: 'Detalle del complejo' }}
      />

      {/* =================== Mis reservas (usuario) =================== */}
      <Stack.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ title: 'Mis reservas' }}
      />
      {/* ============================================================= */}

      {/* ========= Rutas del OWNER accesibles desde el menú ========= */}
      <Stack.Screen
        name="OwnerPanel"
        component={OwnerPanelScreen}
        options={{ title: 'Owner Panel' }}
      />

      <Stack.Screen
        name="OwnerStudio"
        component={OwnerStudioScreen}
        options={{ title: 'Owner Studio' }}
      />
      {/* ============================================================ */}

      {/* ========= NUEVA: Disponibilidad de un complejo específico === */}
      <Stack.Screen
        name="DisponibilidadComplejo"
        component={DisponibilidadComplejoScreen}
        options={{ title: 'Disponibilidad' }}
      />
      {/* ============================================================ */}
    </Stack.Navigator>
  );
}
