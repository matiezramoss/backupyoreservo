// // src/navigation/UserStack.js
// import React from 'react';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import UserTabs from './UserTabs';
// import CheckoutScreen from '../isUser/screens/CheckoutScreen';
// import TorneosScreen from '../isUser/screens/TorneosScreen'; // <-- NUEVO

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
    </Stack.Navigator>
  );
}
