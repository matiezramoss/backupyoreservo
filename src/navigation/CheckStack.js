// src/navigation/CheckStack.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CheckDetailScreen from '../isCheck/screens/CheckDetailScreen';
import ChecksInboxScreen from '../isCheck/screens/ChecksInboxScreen';

const Stack = createNativeStackNavigator();

export default function CheckStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ChecksInbox"
        component={ChecksInboxScreen}
        options={{ title: 'Verificaciones (isCheck)' }}
      />
      <Stack.Screen
        name="CheckDetail"
        component={CheckDetailScreen}
        options={{ title: 'Detalle de verificación' }}
      />
    </Stack.Navigator>
  );
}
