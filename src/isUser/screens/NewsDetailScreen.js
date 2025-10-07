// src/isUser/screens/NewsDetailScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../../services/firebase';

const { width } = Dimensions.get('window');
const PLACEHOLDER = 'https://placehold.co/960x480.png?text=Torneo';

export default function NewsDetailScreen({ route, navigation }) {
  const { id } = route.params || {};
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions?.({ title: 'Detalle' });
  }, [navigation]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'news', String(id)));
        if (isMounted) {
          setItem(snap.exists() ? { id: snap.id, ...snap.data() } : null);
        }
      } catch {
        if (isMounted) setItem(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const img = useMemo(() => {
    if (!item) return PLACEHOLDER;
    return typeof item.image === 'string' && item.image
      ? item.image
      : typeof item.photoUrl === 'string' && item.photoUrl
      ? item.photoUrl
      : PLACEHOLDER;
  }, [item]);

  const createdDate = useMemo(() => {
    if (!item?.createdAt) return null;
    return item.createdAt?.toDate?.()
      ? item.createdAt.toDate()
      : typeof item.createdAt === 'number' || typeof item.createdAt === 'string'
      ? new Date(item.createdAt)
      : null;
  }, [item]);

  const hasContact = !!(item?.whatsapp || item?.contactUrl);
  const hasExternal = !!(item?.url || item?.link);

  const openWhatsApp = () => {
    if (!item) return;
    const phone = item.whatsapp || item.contactPhone || null;
    const msg = encodeURIComponent(
      `Hola! Quiero más info sobre el torneo "${item.title || ''}".`
    );

    if (phone) {
      Linking.openURL(`https://wa.me/${phone}?text=${msg}`).catch(() =>
        alert('No se pudo abrir WhatsApp.')
      );
    } else if (item.contactUrl) {
      Linking.openURL(item.contactUrl).catch(() =>
        alert('No se pudo abrir el enlace de contacto.')
      );
    } else {
      alert('No hay datos de contacto disponibles.');
    }
  };

  const openExternalUrl = () => {
    const link = item?.url || item?.link;
    if (!link) {
      alert('Este torneo no tiene sitio web asociado.');
      return;
    }
    Linking.openURL(link).catch(() => alert('No se pudo abrir el sitio.'));
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  if (!item) {
    return (
      <View style={s.center}>
        <Text style={{ fontWeight: '800' }}>No encontrado</Text>
        <Text style={{ color: '#666', marginTop: 6 }}>El torneo no existe o fue eliminado.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn} activeOpacity={0.85}>
          <Ionicons name="arrow-back" size={16} color="#fff" />
          <Text style={s.backTxt}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f7f9fb' }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        bounces
        showsVerticalScrollIndicator={false}
      >
        {/* HERO con “glass” */}
        <View style={s.hero}>
          <Image source={{ uri: img }} style={s.heroImg} resizeMode="cover" />
          {/* “Fade” superior e inferior para mejorar lectura */}
          <View style={s.heroShadeTop} />
          <View style={s.heroShadeBottom} />

          {/* Tarjeta flotante */}
          <View style={s.heroCard}>
            {!!createdDate && (
              <View style={s.heroPill}>
                <Ionicons name="calendar-outline" size={12} color="#fff" />
                <Text style={s.heroPillTxt}>
                  {createdDate.toLocaleDateString('es-AR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            )}

            <Text style={s.heroTitle} numberOfLines={3}>
              {item.title || 'Torneo'}
            </Text>

            {/* Chips opcionales */}
            <View style={s.chipsRow}>
              {!!item.category && (
                <Chip icon="pricetag-outline" label={String(item.category)} />
              )}
              {!!item.city && <Chip icon="location-outline" label={String(item.city)} />}
              {!!item.level && <Chip icon="star-outline" label={`Nivel ${item.level}`} />}
            </View>
          </View>
        </View>

        {/* CUERPO */}
        <View style={s.body}>
          {!!item.summary && (
            <View style={[s.card, s.cardTight]}>
              <Text style={s.summary}>{item.summary}</Text>
            </View>
          )}

          {!!item.content && (
            <View style={s.card}>
              <Text style={s.content}>{item.content}</Text>
            </View>
          )}

          {/* Info mini si existe */}
          {(item.venue || item.address || item.date) && (
            <View style={[s.card, s.infoCard]}>
              {!!item.venue && (
                <InfoRow icon="business-outline" label="Sede" value={item.venue} />
              )}
              {!!item.address && (
                <InfoRow icon="pin-outline" label="Dirección" value={item.address} />
              )}
              {!!item.date && <InfoRow icon="time-outline" label="Fecha" value={item.date} />}
            </View>
          )}
        </View>
      </ScrollView>

      {/* BARRA DE ACCIONES FIJA */}
      <View style={s.actionBar}>
        {hasContact && (
          <TouchableOpacity
            style={[s.ctaBtn, s.ctaPrimary]}
            onPress={openWhatsApp}
            activeOpacity={0.9}
          >
            <Ionicons name="logo-whatsapp" size={18} color="#fff" />
            <Text style={s.ctaTxt}>Inscribirme</Text>
          </TouchableOpacity>
        )}

        {hasExternal && (
          <TouchableOpacity
            style={[s.ctaBtn, s.ctaGhost]}
            onPress={openExternalUrl}
            activeOpacity={0.9}
          >
            <Ionicons name="link-outline" size={18} color="#0a7" />
            <Text style={[s.ctaTxt, { color: '#0a7' }]}>Visitar sitio</Text>
          </TouchableOpacity>
        )}

        
      </View>
    </View>
  );
}

/* ============== Subcomponentes de estilo ============== */

function Chip({ icon, label }) {
  return (
    <View style={chipS.wrap}>
      <Ionicons name={icon} size={12} color="#0a7" />
      <Text style={chipS.txt} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={infoS.row}>
      <View style={infoS.iconBox}>
        <Ionicons name={icon} size={16} color="#0a7" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={infoS.label}>{label}</Text>
        <Text style={infoS.value} numberOfLines={2}>{value}</Text>
      </View>
    </View>
  );
}

/* ==================== STYLES ==================== */

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  backBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0a7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  backTxt: { color: '#fff', fontWeight: '800' },

  hero: {
    height: 280,
    width,
    backgroundColor: '#eef2f5',
  },
  heroImg: {
    ...StyleSheet.absoluteFillObject,
  },
  heroShadeTop: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: 120,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  heroShadeBottom: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0, height: 140,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  heroCard: {
    position: 'absolute',
    bottom: -28,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(234,234,234,0.95)',
    // glassy shadow
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(10,167,140,0.95)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  heroPillTxt: { color: '#fff', fontWeight: '900', fontSize: 12, textTransform: 'capitalize' },
  heroTitle: {
    color: '#0d1b2a',
    fontSize: 20,
    fontWeight: '900',
  },

  body: { marginTop: 40, paddingHorizontal: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eef1f4',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 12,
  },
  cardTight: { paddingVertical: 12 },
  summary: {
    fontSize: 15,
    color: '#0b2533',
    fontWeight: '700',
    lineHeight: 22,
  },
  content: {
    fontSize: 15,
    color: '#243B53',
    lineHeight: 24,
  },

  infoCard: {
    gap: 12,
  },

  actionBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: Platform.select({ ios: 24, android: 18 }),
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e8eef2',
    padding: 8,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ctaBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 25,
  },
  ctaPrimary: { backgroundColor: '#0a7' },
  ctaGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#0a7' },
  ctaTxt: { color: '#fff', fontWeight: '900' },
  ctaIconBtn: {
    width: 44, height: 44, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#e6eaee', backgroundColor: '#fff',
  },
});

const chipS = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#c7f0e3',
    backgroundColor: '#e8fbf4',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 6,
  },
  txt: { color: '#0a7', fontWeight: '800', fontSize: 12, textTransform: 'capitalize' },
});

const infoS = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 34, height: 34, borderRadius: 10,
    borderWidth: 1, borderColor: '#c7f0e3',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#e8fbf4',
  },
  label: { fontSize: 12, color: '#335', fontWeight: '900', textTransform: 'uppercase' },
  value: { marginTop: 2, color: '#122', fontWeight: '600' },
});
