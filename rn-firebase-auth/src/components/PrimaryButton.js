import React from 'react';
import { TouchableOpacity, Text } from 'react-native';


export default function PrimaryButton({ title, onPress, disabled }) {
return (
<TouchableOpacity
onPress={onPress}
disabled={disabled}
style={{
backgroundColor: disabled ? '#aaa' : '#0ea5e9',
padding: 14,
borderRadius: 10,
alignItems: 'center',
marginTop: 4,
}}
>
<Text style={{ color: 'white', fontWeight: '700' }}>{title}</Text>
</TouchableOpacity>
);
}