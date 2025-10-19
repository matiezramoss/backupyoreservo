// src/navigation/UserStack.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Tabs y pantallas de usuario
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';
import OwnerStudioScreen from '../isOwner/OwnerStudioScreen';
import OwnerLiquidacionesListByDay from '../isOwner/screens/OwnerLiquidacionesListByDay';
import OwnerLiquidacionesSelectScreen from '../isOwner/screens/OwnerLiquidacionesSelectScreen';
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

// 🔹 NUEVAS (PAGO)
import PagoEstadoScreen from '../isUser/screens/PagoEstadoScreen';
import PagoNoCompletadoScreen from '../isUser/screens/PagoNoCompletadoScreen';
import PagoRechazadoScreen from '../isUser/screens/PagoRechazadoScreen';

// 🔹 NUEVA (OWNER) — Liquidaciones
import OwnerLiquidacionDetailScreen from '../isOwner/screens/OwnerLiquidacionDetailScreen';
import OwnerLiquidacionesScreen from '../isOwner/screens/OwnerLiquidacionesScreen';

// 🔹 NUEVAS (ADMIN) — Liquidaciones
import AdminLiquidacionDetailScreen from '../isAdmin/screens/AdminLiquidacionDetailScreen';
import AdminLiquidacionesByDayScreen from '../isAdmin/screens/AdminLiquidacionesByDayScreen.js';

// 🔹 OWNER: Actividad en tiempo real
import OwnerActividadScreen from '../isOwner/screens/OwnerActividadScreen';

// (opcional) Si ya creaste la pantalla de transferencia sin MP, dejá la import.
// Si todavía no la tenés, podés comentar esta línea y la Screen de abajo.
import TransferenciaScreen from '../isUser/screens/TransferenciaScreen';

const Stack = createNativeStackNavigator();

export default function UserStack() {
  return (
    <>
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

        {/* Si usás el flujo de transferencia manual, esta screen debe existir */}
        <Stack.Screen
          name="Transferencia"
          component={TransferenciaScreen}
          options={{ title: 'Transferencia' }}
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

        {/* 🔹 NUEVAS (PAGO) */}
        <Stack.Screen
          name="PagoEstado"
          component={PagoEstadoScreen}
          options={{ title: 'Pago en proceso' }}
        />
        <Stack.Screen
          name="PagoRechazado"
          component={PagoRechazadoScreen}
          options={{ title: 'Pago rechazado' }}
        />
        <Stack.Screen
          name="PagoNoCompletado"
          component={PagoNoCompletadoScreen}
          options={{ title: 'Pago no completado' }}
        />

        {/* 🔹 OWNER: Liquidaciones */}
        <Stack.Screen
          name="OwnerLiquidaciones"
          component={OwnerLiquidacionesScreen}
          options={{ title: 'Liquidaciones' }}
        />
        <Stack.Screen
          name="OwnerLiquidacionesSelect"
          component={OwnerLiquidacionesSelectScreen}
          options={{ title: 'Liquidaciones' }}
        />
        <Stack.Screen
          name="OwnerLiquidacionesListByDay"
          component={OwnerLiquidacionesListByDay}
          options={{ title: 'Liquidaciones diarias' }}
        />
        <Stack.Screen
          name="OwnerLiquidacionDetail"
          component={OwnerLiquidacionDetailScreen}
          options={{ title: 'Detalle del día' }}
        />

        {/* 🔹 ADMIN: Liquidaciones */}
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

        {/* 🔹 OWNER: Actividad en tiempo real */}
        <Stack.Screen
          name="OwnerActividad"
          component={OwnerActividadScreen}
          options={{ title: 'Actividad' }}
        />
      </Stack.Navigator>
    </>
  );
}
