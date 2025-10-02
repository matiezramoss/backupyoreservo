// src/services/mpClient.js
const BASE_URL =
  process.env.EXPO_PUBLIC_MP_BASE_URL?.replace(/\/+$/, '') ||
  'https://futbol-mp-backend.onrender.com';

async function postJson(path, data) {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  let res, text;

  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data || {}),
    });
  } catch (e) {
    // Error de red (DNS, caído, CORS, etc.)
    throw new Error(`Network error: ${e?.message || e}`);
  }

  try {
    text = await res.text();               // primero leo texto crudo
    const json = text ? JSON.parse(text) : null;  // intento parsear a JSON
    if (!res.ok) {
      // devuelvo status + texto crudo para ver qué pasa
      throw new Error(`HTTP ${res.status} ${res.statusText} — ${text || '(empty body)'}`);
    }
    return json ?? {}; // si todo ok, retorno el json
  } catch (parseErr) {
    if (!res.ok) {
      // respuesta no-JSON con error
      throw new Error(`HTTP ${res.status} ${res.statusText} — ${text || '(empty body)'}`);
    }
    // respuesta 200 pero no vino JSON (no debería pasar)
    return {};
  }
}

export { BASE_URL, postJson };
export default { BASE_URL, postJson };
