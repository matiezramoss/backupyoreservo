// src/services/pdf.js
export function buildBookingReceiptHTML({
  bookingId,
  complejoNombre,
  complejoDireccion,
  fechaDMY,
  hora,
  tipo,
  estado,
  montoTotalLabel,
  montoPagadoLabel,
  externalRef,
  jugadorNombre,
  jugadorEmail,
  jugadorTelefono,
  generadoEn,
}) {
  const fmt = (d) => {
    try {
      return new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(d);
    } catch {
      return d?.toString?.() || '';
    }
  };

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Comprobante de reserva</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; padding: 24px; color: #111; }
  .card { border: 1px solid #eee; border-radius: 12px; padding: 20px; }
  h1 { font-size: 20px; margin: 0 0 12px; }
  .row { display: flex; margin: 6px 0; }
  .k { width: 160px; color: #666; font-weight: 700; }
  .v { flex: 1; font-weight: 700; }
  .muted { color: #666; font-size: 12px; margin-top: 18px; }
  .pill { display: inline-block; border: 1px solid #2aa26d; color: #2aa26d; padding: 3px 8px; border-radius: 999px; font-weight: 800; font-size: 12px; }
</style>
</head>
<body>
  <div class="card">
    <h1>Comprobante de reserva</h1>

    ${bookingId ? `<div class="row"><div class="k">ID</div><div class="v">${bookingId}</div></div>` : ''}

    <div class="row"><div class="k">Complejo</div><div class="v">${escapeHtml(complejoNombre)}</div></div>
    <div class="row"><div class="k">Dirección</div><div class="v">${escapeHtml(complejoDireccion)}</div></div>

    <div class="row"><div class="k">Fecha</div><div class="v">${fechaDMY}</div></div>
    <div class="row"><div class="k">Hora</div><div class="v">${hora} hs</div></div>
    <div class="row"><div class="k">Cancha</div><div class="v">F${tipo}</div></div>
    <div class="row"><div class="k">Estado</div><div class="v"><span class="pill">${estado}</span></div></div>

    <div class="row"><div class="k">Total</div><div class="v">${montoTotalLabel}</div></div>
    <div class="row"><div class="k">Pagado</div><div class="v">${montoPagadoLabel}</div></div>

    ${externalRef ? `<div class="row"><div class="k">Referencia</div><div class="v">${externalRef}</div></div>` : ''}

    ${ (jugadorNombre || jugadorEmail || jugadorTelefono) ? `
      <div class="row"><div class="k">Jugador</div><div class="v">
        ${escapeHtml(jugadorNombre || '')}
        ${jugadorEmail ? ` — ${escapeHtml(jugadorEmail)}` : ''}
        ${jugadorTelefono ? ` — ${escapeHtml(jugadorTelefono)}` : ''}
      </div></div>
    ` : ''}

    <div class="muted">Generado: ${fmt(generadoEn)}</div>
  </div>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
