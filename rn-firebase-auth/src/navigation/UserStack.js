// // src/navigation/UserStack.js
// import React from 'react';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';

// import UserTabs from './UserTabs';
// import CheckoutScreen from '../isUser/screens/CheckoutScreen';
// import TorneosScreen from '../isUser/screens/TorneosScreen';
// import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';

// // 👇 Asegurate que este path coincida con tu archivo real
// import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';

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
//         }}
//       />

//       <Stack.Screen
//         name="Torneos"
//         component={TorneosScreen}
//         options={{ title: 'Torneos y noticias' }}
//       />

//       <Stack.Screen
//         name="ComplejoDetalle"
//         component={ComplejoDetalleScreen}
//         options={{ title: 'Complejo' }}
//       />

//       {/* 👇 Nueva ruta disponible para el botón del menú */}
//       <Stack.Screen
//         name="OwnerPanel"
//         component={OwnerPanelScreen}
//         options={{ title: 'Owner Panel' }}
//       />
//     </Stack.Navigator>
//   );
// }



// src/navigation/UserStack.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import UserTabs from './UserTabs';
import CheckoutScreen from '../isUser/screens/CheckoutScreen';
import TorneosScreen from '../isUser/screens/TorneosScreen';
import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';

// 👇 Import único del Owner Panel (no lo repitas en otro lugar)
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';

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
        options={{ title: 'Torneos y noticias' }}
      />

      <Stack.Screen
        name="ComplejoDetalle"
        component={ComplejoDetalleScreen}
        options={{ title: 'Complejo' }}
      />

      {/* 👇 Pantalla Owner (visible si navegás desde el menú y tu user tiene isOwner:true) */}
      <Stack.Screen
        name="OwnerPanel"
        component={OwnerPanelScreen}
        options={{ title: 'Owner Panel' }}
      />
    </Stack.Navigator>
  );
}
