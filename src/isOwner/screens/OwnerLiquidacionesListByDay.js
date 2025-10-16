// src/isOwner/screens/OwnerLiquidacionesListByDay.js
import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, StyleSheet, Text, View } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { db } from '../../services/firebase';

const screenWidth = Dimensions.get('window').width;

export default function OwnerLiquidacionesListByDay({ route }) {
  const { complexId } = route.params || {};
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const ref = collection(db, 'liquidaciones', complexId, 'days');
        const snap = await getDocs(ref);
        const arr = [];
        snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));

        // Ordenar por fecha ascendente (ej: 2025-10-14)
        arr.sort((a, b) => a.id.localeCompare(b.id));

        setData(arr);
      } catch (err) {
        console.error('Error cargando liquidaciones:', err);
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [complexId]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#0a7" />
        <Text style={s.muted}>Cargando liquidaciones…</Text>
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <View style={s.empty}>
        <Text style={s.icon}>📊</Text>
        <Text style={s.msg}>Todavía no hay liquidaciones registradas</Text>
        <Text style={s.submsg}>Cuando lleguen tus primeras reservas, verás tus ingresos acá.</Text>
      </View>
    );
  }

  // Construimos los datos del gráfico
  const chartData = {
    labels: data.map((d) => d.id.slice(5)), // muestra solo MM-DD
    datasets: [
      {
        data: data.map((d) => d.total_transferir || 0),
        color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`, // verde YoReservo
      },
    ],
  };

  const totalMes = data.reduce((acc, d) => acc + (d.total_transferir || 0), 0);
  const totalComision = data.reduce((acc, d) => acc + (d.total_comision || 0), 0);

  return (
    <View style={s.container}>
      <Text style={s.h1}>Resumen de liquidaciones</Text>

      <View style={s.totals}>
        <View style={s.box}>
          <Text style={s.label}>Total a transferir</Text>
          <Text style={s.value}>${totalMes.toLocaleString('es-AR')}</Text>
        </View>
        <View style={s.box}>
          <Text style={s.label}>Comisiones</Text>
          <Text style={s.value}>${totalComision.toLocaleString('es-AR')}</Text>
        </View>
      </View>

      <Text style={s.h2}>Ingresos diarios</Text>

      <BarChart
        data={chartData}
        width={screenWidth - 32}
        height={250}
        fromZero
        showValuesOnTopOfBars
        chartConfig={{
          backgroundColor: '#fff',
          backgroundGradientFrom: '#fff',
          backgroundGradientTo: '#fff',
          decimalPlaces: 0,
          color: (opacity = 1) => `rgba(13, 148, 136, ${opacity})`, // azul-verdoso
          labelColor: () => '#333',
          propsForBackgroundLines: { strokeWidth: 0 },
          barPercentage: 0.6,
        }}
        style={s.chart}
      />

      <Text style={s.note}>💡 Tip: tocá un día para ver el detalle completo de sus reservas.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f9f9f9' },
  h1: { fontSize: 22, fontWeight: '900', color: '#111', marginBottom: 12 },
  h2: { fontSize: 18, fontWeight: '700', color: '#0a7', marginVertical: 12 },
  totals: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  box: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    elevation: 2,
  },
  label: { color: '#666', fontSize: 13 },
  value: { color: '#111', fontSize: 18, fontWeight: 'bold' },
  chart: { borderRadius: 16 },
  note: { marginTop: 8, textAlign: 'center', color: '#555', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  icon: { fontSize: 50, marginBottom: 12 },
  msg: { fontSize: 16, fontWeight: '700', color: '#333', textAlign: 'center' },
  submsg: { fontSize: 14, color: '#777', textAlign: 'center', marginTop: 4 },
});
