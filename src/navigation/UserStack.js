// // src/navigation/UserStack.js
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import ReservaConfirmadaScreen from '../isUser/screens/ReservaConfirmadaScreen';

// // Tabs y pantallas de usuario
// import CheckoutScreen from '../isUser/screens/CheckoutScreen';
// import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';
// import NewsDetailScreen from '../isUser/screens/NewsDetailScreen';
// import TorneosScreen from '../isUser/screens/TorneosScreen';
// import UserTabs from './UserTabs';

// // 👇 Nueva pantalla: Mis reservas (isUser)
// import MyBookingsScreen from '../isUser/screens/MyBookingsScreen';

// // 👇 Owner (ya existen en tu repo)
// import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';
// import OwnerStudioScreen from '../isOwner/OwnerStudioScreen';

// // 👇 NUEVA: Disponibilidad para un solo complejo
// import DisponibilidadComplejoScreen from '../isUser/screens/DisponibilidadComplejoScreen';

// // 👇 NUEVA: Detalle de reserva con PDF y recordatorio
// import BookingDetailScreen from '../isUser/screens/BookingDetailScreen';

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
//   name="ReservaConfirmada"
//   component={ReservaConfirmadaScreen}
//   options={{ title: 'Reserva confirmada' }}
// />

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
//         options={{ title: 'Torneos' }}
//       />

//       <Stack.Screen
//         name="NewsDetailScreen"
//         component={NewsDetailScreen}
//         options={{ title: 'Detalle' }}
//       />

//       <Stack.Screen
//         name="ComplejoDetalle"
//         component={ComplejoDetalleScreen}
//         options={{ title: 'Detalle del complejo' }}
//       />

//       {/* =================== Mis reservas (usuario) =================== */}
//       <Stack.Screen
//         name="MyBookings"
//         component={MyBookingsScreen}
//         options={{ title: 'Mis reservas' }}
//       />
//       {/* ============================================================= */}

//       {/* ========= Rutas del OWNER accesibles desde el menú ========= */}
//       <Stack.Screen
//         name="OwnerPanel"
//         component={OwnerPanelScreen}
//         options={{ title: 'Owner Panel' }}
//       />

//       <Stack.Screen
//         name="OwnerStudio"
//         component={OwnerStudioScreen}
//         options={{ title: 'Owner Studio' }}
//       />
//       {/* ============================================================ */}

//       {/* ========= NUEVA: Disponibilidad de un complejo específico === */}
//       <Stack.Screen
//         name="DisponibilidadComplejo"
//         component={DisponibilidadComplejoScreen}
//         options={{ title: 'Disponibilidad' }}
//       />
//       {/* ============================================================ */}

//       {/* ========= NUEVA: Detalle de reserva (PDF + recordatorio) ==== */}
//       <Stack.Screen
//         name="BookingDetail"
//         component={BookingDetailScreen}
//         options={{ title: 'Reserva' }}
//       />
//       {/* ============================================================ */}
//     </Stack.Navigator>
//   );
// }


// src/navigation/UserStack.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Tabs y pantallas de usuario
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';
import OwnerStudioScreen from '../isOwner/OwnerStudioScreen';
import CheckoutScreen from '../isUser/screens/CheckoutScreen';
import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';
import DisponibilidadComplejoScreen from '../isUser/screens/DisponibilidadComplejoScreen';
import MyBookingsScreen from '../isUser/screens/MyBookingsScreen';
import NewsDetailScreen from '../isUser/screens/NewsDetailScreen';
import ReservaConfirmadaScreen from '../isUser/screens/ReservaConfirmadaScreen';
import TorneosScreen from '../isUser/screens/TorneosScreen';
import UserTabs from './UserTabs';

// 🔹 NUEVAS SCREENS
import ContactanosScreen from '../isUser/screens/ContactanosScreen';
import PadelComingSoonScreen from '../isUser/screens/PadelComingSoonScreen';
import RecomendarScreen from '../isUser/screens/RecomendarScreen';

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
        options={{ title: 'Confirmar reserva', headerTitleAlign: 'center' }}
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

      <Stack.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ title: 'Mis reservas' }}
      />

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

      <Stack.Screen
        name="DisponibilidadComplejo"
        component={DisponibilidadComplejoScreen}
        options={{ title: 'Disponibilidad' }}
      />

      <Stack.Screen
        name="ReservaConfirmada"
        component={ReservaConfirmadaScreen}
        options={{ title: 'Reserva confirmada' }}
      />

      {/* 🔹 NUEVAS RUTAS */}
      <Stack.Screen
        name="Contactanos"
        component={ContactanosScreen}
        options={{ title: 'Contactanos' }}
      />
      <Stack.Screen
        name="Padel"
        component={PadelComingSoonScreen}
        options={{ title: 'Pádel' }}
      />
      <Stack.Screen
        name="Recomendar"
        component={RecomendarScreen}
        options={{ title: 'Recomendar' }}
      />
    </Stack.Navigator>
  );
}
