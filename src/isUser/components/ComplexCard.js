// src/isUser/components/ComplexCard.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Formatea ARS con miles en punto y 0 decimales.
// Soporta números y strings tipo "36.891", "36891", "36,891" o "36,89".
function formatPriceARS(raw) {
  if (raw == null) return '';
  let n;

  if (typeof raw === 'number') {
    n = raw;
  } else {
    let s = String(raw).trim();

    // Caso "36.891" (puntos de miles): quitar puntos
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      n = Number(s.replace(/\./g, ''));
    } else {
      // Quitar separadores de miles y normalizar coma a punto
      s = s.replace(/\./g, '').replace(',', '.');
      n = Number(s);
    }
  }

  if (!Number.isFinite(n)) return String(raw);
  // Mostrar sin decimales (punto de miles)
  return '$' + n.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function normalizeServicios(servicios) {
  if (!servicios) return [];
  if (Array.isArray(servicios)) return servicios.map(String).filter(Boolean).slice(0, 4);
  if (typeof servicios === 'string') {
    return servicios.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);
  }
  return [];
}

export default function ComplexCard({ item }) {
  const navigation = useNavigation();

  const photo = item?.photo || item?.photoUrl || null;
  const title = item?.name || 'Sin nombre';
  const address = item?.address || '—';

  // Tomamos el primer campo de precio disponible
  const priceRaw = item?.price ?? item?.precio ?? item?.costo ?? item?.priceNum ?? null;
  const priceLabel = useMemo(() => formatPriceARS(priceRaw), [priceRaw]);

  const servicios = useMemo(() => normalizeServicios(item?.servicios), [item?.servicios]);

  const onPressDetail = () => {
    navigation.navigate('ComplejoDetalle', { complejoId: item?.id });
  };

  const onPressReservar = () => {
    navigation.navigate('DisponibilidadComplejo', {
      complejoId: item?.id,
      complejoName: item?.name || 'Complejo',
    });
  };

  return (
    <View style={s.cardWrap}>
      <TouchableOpacity
        activeOpacity={0.9}
        style={s.card}
        onPress={onPressDetail}
      >
        {/* Banner */}
        <View style={s.banner}>
          {photo ? (
            <Image source={{ uri: photo }} style={s.bannerImg} resizeMode="cover" />
          ) : (
            <View style={[s.bannerImg, s.bannerPlaceholder]}>
              <Ionicons name="image-outline" size={28} color="#bdbdbd" />
            </View>
          )}
          {/* Overlay para contraste del título */}
          <View style={s.bannerOverlay} />
          {/* Título */}
          <View style={s.bannerTitleRow}>
            <Text style={s.title} numberOfLines={1}>{title}</Text>
            <Ionicons name="chevron-forward" size={18} color="#fff" />
          </View>

          {/* Pill de precio si existe */}
          {!!priceLabel && (
            <View style={s.pricePill}>
              <Text style={s.pricePillTxt}>{priceLabel}</Text>
            </View>
          )}
        </View>

        {/* Contenido */}
        <View style={s.body}>
          <View style={s.addrRow}>
            <Ionicons name="location-outline" size={16} color="#5f6a6a" />
            <Text style={s.addr} numberOfLines={1}>{address}</Text>
          </View>

          {/* Chips de servicios (máx 4) */}
          {!!servicios.length && (
            <View style={s.chipsRow}>
              {servicios.map((sv, i) => (
                <Text key={`${sv}-${i}`} style={s.chip}>{sv}</Text>
              ))}
            </View>
          )}

          {/* CTA row */}
          <View style={s.ctaRow}>
            <TouchableOpacity onPress={onPressDetail} activeOpacity={0.9} style={[s.btn, s.btnGhost]}>
              <Ionicons name="information-circle-outline" size={16} color="#0a7" />
              <Text style={[s.btnTxt, { color: '#0a7' }]}>Ver detalle</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={onPressReservar} activeOpacity={0.9} style={[s.btn, s.btnPrimary]}>
              <Ionicons name="calendar-outline" size={16} color="#fff" />
              <Text style={[s.btnTxt, { color: '#fff' }]}>Reservar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  cardWrap: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#eee',
    // sombra suave
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  banner: {
    height: 140,
    position: 'relative',
    backgroundColor: '#f2f2f2',
  },
  bannerImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  bannerPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  bannerTitleRow: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  pricePill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#0a7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pricePillTxt: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },

  body: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addr: {
    flex: 1,
    color: '#5f6a6a',
  },

  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#f3faf7',
    borderWidth: 1,
    borderColor: '#d8f1e8',
    color: '#0f5132',
    fontWeight: '700',
    fontSize: 12,
  },

  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  btn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  btnGhost: {
    backgroundColor: '#fff',
    borderColor: '#0a7',
  },
  btnPrimary: {
    backgroundColor: '#0a7',
    borderColor: '#0a7',
  },
  btnTxt: {
    fontWeight: '800',
  },
});
