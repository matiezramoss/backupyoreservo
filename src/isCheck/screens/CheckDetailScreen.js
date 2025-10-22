// src/isCheck/screens/CheckDetailScreen.js
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

// --- helpers visuales/format ---
const normalizeHour = (h) => {
  if (!h) return h;
  const m = String(h).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return h;
  const hh = String(m[1]).padStart(2, '0');
  const mm = String(m[2]).padStart(2, '0');
  return `${hh}:${mm}`;
};
const hourVariants = (h) => {
  const hhmm = normalizeHour(h);
  return Array.from(new Set([hhmm, `${hhmm}:00`].filter(Boolean)));
};
const slugify = (s) => {
  if (s == null) return null;
  const out = String(s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return out || null;
};
const money = (n) => {
  const x = Number(n || 0);
  try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
  catch { return `$${x}`; }
};

const openWhatsAppMessage = ({ phone, text }) => {
  if (!phone) {
    Alert.alert('Sin WhatsApp', 'El usuario no tiene un teléfono cargado.');
    return;
  }
  const to = String(phone).replace(/[^\d+]/g, '');
  const encoded = encodeURIComponent(text || '');
  const url = `https://wa.me/${to}?text=${encoded}`;
  // Linking importado en el Navigator; acá delegamos al sistema con un intento simple:
  try {
    // dynamic import para no romper si RN environment varía
    const { Linking } = require('react-native');
    Linking.openURL(url).catch(() => {
      Alert.alert('WhatsApp', 'No pudimos abrir WhatsApp en este dispositivo.');
    });
  } catch {
    Alert.alert('WhatsApp', 'No pudimos abrir WhatsApp en este dispositivo.');
  }
};

export default function CheckDetailScreen({ route, navigation }) {
  const { user } = useAuth();
  const { id } = route?.params || {};

  const [it, setIt] = useState(null);
  const [busy, setBusy] = useState(false);

  // ======== DISPONIBILIDAD EN VIVO ========
  const [canchasTotal, setCanchasTotal] = useState(1);
  const [ocupadas, setOcupadas] = useState(0);

  // ======== PERMISOS (banderas del usuario actual) ========
  const [myFlags, setMyFlags] = useState({ isOwner: false, isAdmin: false, isCheck: false, adminOf: [] });

  // ======== WHATSAPP ========
  const [waText, setWaText] = useState('');

  // --------- LOAD CHECK ---------
  useEffect(() => {
    if (!id) return;
    const ref = doc(db, 'checks', id);
    const unsub = onSnapshot(ref, (snap) => {
      const data = snap.exists() ? { id: snap.id, ...snap.data() } : null;
      setIt(data);
      // Inicializo plantilla si vacía
      if (data && !waText) {
        setWaText(buildWhatsMsg('confirm', data));
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // --------- LOAD MY FLAGS (para mensajes claros de permisos) ---------
  useEffect(() => {
    const load = async () => {
      try {
        if (!user?.uid) return;
        const snap = await getDoc(doc(db, 'users', user.uid));
        const d = snap.exists() ? snap.data() : {};
        setMyFlags({
          isOwner: !!d?.isOwner,
          isAdmin: !!d?.isAdmin,
          isCheck: !!d?.isCheck,
          adminOf: Array.isArray(d?.adminOf) ? d.adminOf : [],
        });
      } catch {
        // no op
      }
    };
    load();
  }, [user?.uid]);

  // --------- NORMALIZACIONES ---------
  const tipoNum = useMemo(() => {
    const raw = it?.tipo;
    if (raw == null) return null;
    if (typeof raw === 'number') return raw;
    const m = String(raw).match(/^\s*(?:f)?(\d{1,2})\s*$/i);
    return m ? Number(m[1]) : null;
  }, [it?.tipo]);

  // Para key: si no es num válido 5–11, permito slug (rules flex)
  const tipoOut = useMemo(() => {
    if (tipoNum != null) return tipoNum;
    if (it?.tipo == null) return null;
    return slugify(it.tipo);
  }, [it?.tipo, tipoNum]);

  const reservaKey = useMemo(() => {
    if (!it?.fecha || !it?.hora || tipoOut == null) return null;
    const hora = normalizeHour(it.hora);
    return `${it.fecha}|${tipoOut}|${hora}`;
  }, [it?.fecha, it?.hora, tipoOut]);

  // --------- LISTENERS DISPONIBILIDAD ---------
  useEffect(() => {
    if (!it?.complejoId || !it?.fecha || !it?.hora || tipoOut == null) return;

    const complejoId = String(it.complejoId);
    const fecha = String(it.fecha);
    const horas = hourVariants(it.hora);

    // 1) canchas totales por tipo (por número 5–11: canchas["11"] = 2) o fallback 1
    const unsubComplex = onSnapshot(doc(db, 'complejos', complejoId), (snap) => {
      const data = snap.data() || {};
      // Si hay un mapa canchas por tipo numérico, lo uso; si no, asumo 1
      const total =
        (typeof tipoOut === 'number' && data?.canchas && Number(data.canchas[String(tipoOut)])) ||
        1;
      setCanchasTotal(total > 0 ? Number(total) : 1);
    });

    // 2) ocupadas confirmadas del slot
    const reservRef = collection(db, 'complejos', complejoId, 'reservas');
    const unsubs = horas.map((h) =>
      onSnapshot(
        query(
          reservRef,
          where('fecha', '==', fecha),
          where('hora', '==', h),
          where('estado', '==', 'confirmada')
        ),
        (snap) => {
          const count = snap.docs.reduce((acc, d) => {
            const v = d.data();
            const vt = v?.tipo;
            const match =
              (tipoOut != null && String(vt) === String(tipoOut)) ||
              (typeof tipoOut === 'number' && (String(vt) === `F${tipoOut}` || String(vt) === `f${tipoOut}`));
            return acc + (match ? 1 : 0);
          }, 0);
          setOcupadas((prev) => Math.max(prev, count));
        }
      )
    );

    return () => {
      try { unsubComplex(); } catch {}
      unsubs.forEach((u) => { try { u(); } catch {} });
      setOcupadas(0);
    };
  }, [it?.complejoId, it?.fecha, it?.hora, tipoOut]);

  const libres = Math.max((canchasTotal || 1) - (ocupadas || 0), 0);
  const sinCupos = libres <= 0;

  // --------- WA templates ---------
  const buildWhatsMsg = (kind = 'confirm', data = it) => {
    const nombre = data?.createdByName || 'Hola';
    const complejo = data?.complejoName || 'el complejo';
    const thefecha = data?.fecha || '—';
    const hora = normalizeHour(data?.hora) || '—';
    const tipoTxt = (typeof data?.tipo === 'number' || /^\d+$/.test(String(data?.tipo)))
      ? `F${Number(data?.tipo)}`
      : (data?.tipo ? String(data.tipo).toUpperCase() : '—');
    const importe = money(data?.monto ?? data?.breakdown?.totalCancha ?? 0);

    if (kind === 'cancel') {
      return (
        `${nombre}, tu reserva fue *CANCELADA*. ❌\n\n` +
        `*${complejo}* — ${tipoTxt}\n` +
        `Día: ${thefecha}\n` +
        `Hora: ${hora}\n` +
        `Importe: ${importe}\n\n` +
        `Ante cualquier duda, escribinos por acá.`
      );
    }
    // confirm
    return (
      `${nombre}, ¡tu reserva fue *CONFIRMADA*! ✅\n\n` +
      `*${complejo}* — ${tipoTxt}\n` +
      `Día: ${thefecha}\n` +
      `Hora: ${hora}\n` +
      `Importe: ${importe}\n\n` +
      `¡Gracias por reservar!`
    );
  };

  const resetConfirmTemplate = () => setWaText(buildWhatsMsg('confirm'));
  const resetCancelTemplate  = () => setWaText(buildWhatsMsg('cancel'));
  const sendWappConfirm = () => openWhatsAppMessage({ phone: it?.createdByPhone, text: (waText?.trim() ? waText : buildWhatsMsg('confirm')) });
  const sendWappCancel  = () => openWhatsAppMessage({ phone: it?.createdByPhone, text: (waText?.trim() ? waText : buildWhatsMsg('cancel')) });

  // --------- PRE-CHECK (antes de crear) ---------
  const preflightDisponibilidad = async () => {
    if (sinCupos) return { ok: false, libres };

    const complejoId = String(it.complejoId);
    const fecha = String(it.fecha);
    const horas = hourVariants(it.hora);
    const reservasCol = collection(db, 'complejos', complejoId, 'reservas');

    // Consulto por tipo numérico y por string
    const qNum = typeof tipoOut === 'number'
      ? query(
          reservasCol,
          where('fecha', '==', fecha),
          where('hora', 'in', horas),
          where('estado', '==', 'confirmada'),
          where('tipo', '==', Number(tipoOut))
        )
      : null;

    const qStr = query(
      reservasCol,
      where('fecha', '==', fecha),
      where('hora', 'in', horas),
      where('estado', '==', 'confirmada'),
      where('tipo', '==', String(tipoOut))
    );

    const promises = [];
    if (qNum) promises.push(getDocs(qNum));
    promises.push(getDocs(qStr));
    const results = await Promise.all(promises);

    const ids = new Set();
    results.forEach((s) => s.forEach((d) => ids.add(d.id)));
    const ocup = ids.size;
    const libresCalc = Math.max((canchasTotal || 1) - ocup, 0);

    return { ok: libresCalc > 0, libres: libresCalc };
  };

  // --------- ACCIONES ---------
  const reservarConfirmada = async () => {
    if (!it?.complejoId || !it?.fecha || !it?.hora || tipoOut == null || !it?.userId) {
      Alert.alert('Faltan datos', 'La solicitud no tiene datos mínimos.');
      return;
    }

    // UX: chequeo inmediato
    if (sinCupos) {
      Alert.alert('Sin cupos', 'Este horario ya no tiene más lugares disponibles.');
      return;
    }

    setBusy(true);
    try {
      // ✅ pre-check final
      const chk = await preflightDisponibilidad();
      if (!chk.ok) {
        Alert.alert('Sin cupos', 'Se ocuparon los lugares mientras aprobabas.');
        setBusy(false);
        return;
      }

      // 1) Crear reserva CONFIRMADA (debe cumplir tus rules)
      const reservasCol = collection(db, 'complejos', String(it.complejoId), 'reservas');

      // Para pasar rules: key flexible y createdBy = auth.uid, channel=check
      const payload = {
        key: `${it.fecha}|${String(tipoOut)}|${normalizeHour(it.hora)}`, // isValidKeyFlex
        fecha: String(it.fecha),
        hora: normalizeHour(String(it.hora)),
        tipo: (typeof tipoOut === 'number' ? Number(tipoOut) : String(tipoOut)),
        userId: String(it.userId),

        // visibles
        displayName: it.userName || it.displayName || it.createdByName || '',
        telefono: it.phone || it.userPhone || it.createdByPhone || '',
        email: it.userEmail || it.email || it.createdByEmail || '',
        complejoNombre: it.complejoName || '',

        // opcionales de precio (rules aceptan number o string)
        price: (it?.breakdown?.totalCancha ?? it?.price ?? it?.priceNum) ?? null,

        // estado / auditoría
        estado: 'confirmada',
        createdAt: serverTimestamp(),
        createdBy: user?.uid || 'check',          // 👈 requerido por tus rules
        channel: 'check',                         // 👈 permitido por tus rules
        updatedAt: serverTimestamp(),
      };

      await addDoc(reservasCol, payload);

      // 2) Actualizar check a "approved"
      await updateDoc(doc(db, 'checks', id), {
        estado: 'approved',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });

      Alert.alert('OK', 'Reserva creada y solicitud aprobada.');
      navigation.goBack();
    } catch (e) {
      const msg = String(e?.message || e);
      if (msg.includes('PERMISSION_DENIED')) {
        const hint =
          `Tu usuario no tiene permisos para aprobar.\n\n` +
          `Asegurate de que en /users/${user?.uid} tengas al menos una de estas banderas:\n` +
          `• isCheck: true  (recomendado)\n` +
          `• isAdmin: true  o isOwner: true\n` +
          `• adminOf incluye el complejoId (${String(it?.complejoId)})`;
        Alert.alert('Permiso denegado', hint);
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const rechazar = async () => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'checks', id), {
        estado: 'rejected',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });
      Alert.alert('OK', 'Solicitud rechazada.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  // --------- UI STATE ---------
  const estado = String(it?.estado || 'pending');
  const isPending = estado === 'pending';
  const isApproved = estado === 'approved';
  const isRejected = estado === 'rejected';

  const color =
    isApproved ? '#0a7' : isRejected ? '#b00020' : '#915f00';

  // Texto de permisos (si detecto rápidamente que no sos check/admin)
  const showPermBanner = useMemo(() => {
    if (!it?.complejoId) return false;
    const can =
      myFlags.isOwner ||
      myFlags.isAdmin ||
      myFlags.isCheck ||
      (Array.isArray(myFlags.adminOf) && myFlags.adminOf.includes(String(it.complejoId)));
    return !can;
  }, [myFlags, it?.complejoId]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#fff' }} contentContainerStyle={{ padding: 16 }}>
      {!it ? (
        <Text>Cargando…</Text>
      ) : (
        <View>
          {/* Banner permisos */}
          {showPermBanner && (
            <View style={{
              backgroundColor: '#fff3cd',
              borderColor: '#ffe69c',
              borderWidth: 1,
              borderRadius: 8,
              paddingVertical: 8,
              paddingHorizontal: 10,
              marginBottom: 10
            }}>
              <Text style={{ color: '#8a6d3b', fontWeight: '800' }}>
                Tu usuario no tiene permisos de aprobación (isCheck / isAdmin / Owner / adminOf).
              </Text>
            </View>
          )}

          {/* Disponibilidad en tiempo real */}
          <View style={{
            backgroundColor: (libres <= 0) ? '#fdeced' : '#f6f9ff',
            borderColor: (libres <= 0) ? '#f5c2c7' : '#e3ecff',
            borderWidth: 1,
            borderRadius: 8,
            paddingVertical: 8,
            paddingHorizontal: 10,
            marginBottom: 10
          }}>
            <Text style={{ fontWeight: '800', color: (libres <= 0) ? '#8a1c1c' : '#183556' }}>
              Disponibilidad: {libres} libres de {canchasTotal} (ocupadas: {ocupadas})
            </Text>
            {libres <= 0 && (
              <Text style={{ color: '#8a1c1c', marginTop: 4 }}>
                Este horario ya no tiene cupos.
              </Text>
            )}
          </View>

          <Text style={{ fontSize: 18, fontWeight: '800' }}>
            {it.userName || it.displayName || it.createdByName || '—'}
          </Text>
          <Text style={{ marginTop: 6, color: '#333' }}>
            {it.complejoName || it.complejoId} • {typeof it.tipo === 'number' ? `F${it.tipo}` : it.tipo} • {it.fecha} • {normalizeHour(it.hora)}
          </Text>

          {!!(it.userPhone || it.createdByPhone) && (
            <Text style={{ marginTop: 6, color: '#333' }}>Tel.: {it.userPhone || it.createdByPhone}</Text>
          )}
          {!!(it.userEmail || it.createdByEmail) && (
            <Text style={{ marginTop: 2, color: '#333' }}>{it.userEmail || it.createdByEmail}</Text>
          )}
          {!!it.monto && (
            <Text style={{ marginTop: 8, color: '#333', fontWeight: '700' }}>
              Monto informado: {money(it.monto)}
            </Text>
          )}

          <Text style={{ marginTop: 14, fontWeight: '800', color }}>
            Estado: {isPending ? 'Pendiente' : isApproved ? 'Aprobada' : 'Rechazada'}
          </Text>

          {/* 🟢 Editor de WhatsApp + plantillas */}
          <View style={{
            backgroundColor: '#fff',
            borderWidth: 1, borderColor: '#eee', borderRadius: 12,
            padding: 12, marginTop: 12
          }}>
            <Text style={{ fontSize: 16, fontWeight: '900', marginBottom: 6, color: '#183556' }}>
              Mensaje de WhatsApp
            </Text>
            <Text style={{ color: '#183556', marginBottom: 8 }}>
              Editá el mensaje y enviá por WhatsApp:
            </Text>
            <TextInput
              value={waText}
              onChangeText={setWaText}
              placeholder="Escribí el mensaje para WhatsApp…"
              multiline
              textAlignVertical="top"
              style={{
                minHeight: 110,
                borderWidth: 1,
                borderColor: '#e5e5e5',
                borderRadius: 10,
                backgroundColor: '#fff',
                paddingHorizontal: 10,
                paddingVertical: 10,
                color: '#183556',
              }}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <TouchableOpacity onPress={resetConfirmTemplate} style={{
                paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10,
                borderWidth: 1, borderColor: '#0a7', backgroundColor: '#fff'
              }}>
                <Text style={{ color: '#0a7', fontWeight: '900' }}>Usar plantilla (Confirmar)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={resetCancelTemplate} style={{
                paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10,
                borderWidth: 1, borderColor: '#0a7', backgroundColor: '#fff'
              }}>
                <Text style={{ color: '#0a7', fontWeight: '900' }}>Usar plantilla (Cancelar)</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <TouchableOpacity onPress={sendWappConfirm} style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#25D366' }}>
                <Text style={{ color: '#fff', fontWeight: '900' }}>WhatsApp (confirmar)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={sendWappCancel} style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#b00020' }}>
                <Text style={{ color: '#fff', fontWeight: '900' }}>WhatsApp (cancelar)</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botones principales */}
          {isPending ? (
            <View style={{ marginTop: 20, gap: 10 }}>
              <TouchableOpacity
                onPress={reservarConfirmada}
                disabled={busy}
                style={{
                  backgroundColor: '#0a7',
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>Aprobar y crear reserva</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={rechazar}
                disabled={busy}
                style={{
                  backgroundColor: '#b00020',
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>Rechazar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ marginTop: 16 }}>
              <Text style={{ color }}>
                {isApproved
                  ? 'Esta solicitud ya fue aprobada. Los botones se deshabilitaron para evitar duplicados.'
                  : 'Esta solicitud fue rechazada.'}
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}
