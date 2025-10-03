// src/services/mpClient.js
// Cliente robusto para tu backend de Mercado Pago (Render)

const BASE_URL =
  (typeof process !== 'undefined' &&
    process.env &&
    (process.env.EXPO_PUBLIC_MP_BASE_URL || process.env.MP_BASE_URL)) ||
  'https://futbol-mp-backend.onrender.com'; // fallback

function looksLikeJson(text) {
  if (!text) return false;
  const t = text.trim();
  return t.startsWith('{') || t.startsWith('[');
}

async function readSmart(res) {
  const text = await res.text();
  if (looksLikeJson(text)) {
    try {
      return JSON.parse(text);
    } catch {
      return { raw: text };
    }
  }
  return { raw: text };
}

function throwHttp(name, res, body) {
  const snippet =
    typeof body === 'string'
      ? body.slice(0, 200)
      : body && body.raw
      ? String(body.raw).slice(0, 200)
      : JSON.stringify(body).slice(0, 200);

  const err = new Error(
    `${name} HTTP ${res.status} ${res.statusText} — ${snippet}`
  );
  err.status = res.status;
  err.body = body;
  throw err;
}

async function wakeUp() {
  try {
    const r = await fetch(`${BASE_URL}/health`, { method: 'GET' });
    // aunque no sea 200, ya “despertó” la instancia
    if (!r.ok) {
      // ignoramos
    }
  } catch {
    // ignoramos
  }
}

/**
 * Crea preferencia en tu backend.
 * @param {{
 *  title: string,
 *  quantity?: number,
 *  unit_price: number,
 *  external_reference?: string,
 *  payer?: { email?: string, name?: string, surname?: string },
 *  notification_url?: string
 * }} payload
 * @returns {Promise<{id:string, init_point?:string, sandbox_init_point?:string}>}
 */
export async function createMPPreference(payload) {
  await wakeUp();

  let res = await fetch(`${BASE_URL}/mp/create-preference`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {}),
  });

  if (!res.ok) {
    const body = await readSmart(res);
    const raw = typeof body?.raw === 'string' ? body.raw : '';
    const isHtml = raw.includes('<!DOCTYPE') || raw.includes('<html');

    if (isHtml || res.status === 502 || res.status === 503) {
      await wakeUp();
      res = await fetch(`${BASE_URL}/mp/create-preference`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      });
    } else {
      throwHttp('create-preference', res, body);
    }
  }

  if (!res.ok) {
    const body = await readSmart(res);
    throwHttp('create-preference', res, body);
  }

  const text = await res.text();
  if (!looksLikeJson(text)) {
    throw new Error(
      `create-preference: respuesta no JSON: ${String(text).slice(0, 200)}`
    );
  }

  const json = JSON.parse(text);
  if (!json || !json.id) {
    throw new Error(
      `create-preference: JSON sin 'id': ${JSON.stringify(json).slice(0, 200)}`
    );
  }
  return json;
}

export const MP_BASE_URL = BASE_URL;
