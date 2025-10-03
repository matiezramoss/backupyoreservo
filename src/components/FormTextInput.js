import React from 'react';
import { TextInput, View, Text } from 'react-native';


export default function FormTextInput({ label, value, onChangeText, secureTextEntry, keyboardType, autoCapitalize = 'none' }) {
return (
<View style={{ marginBottom: 12 }}>
{label ? <Text style={{ marginBottom: 6, fontWeight: '600' }}>{label}</Text> : null}
<TextInput
value={value}
onChangeText={onChangeText}
secureTextEntry={secureTextEntry}
keyboardType={keyboardType}
autoCapitalize={autoCapitalize}
style={{
borderWidth: 1,
borderColor: '#ddd',
padding: 12,
borderRadius: 10,
}}
/>
</View>
);
}