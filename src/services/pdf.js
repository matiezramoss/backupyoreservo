// src/services/pdf.js
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export async function generateReservationPdf(reserva) {
  const html = `
    <html>
      <head><meta charset="utf-8" /></head>
      <body style="font-family: Arial; padding: 20px;">
        <h1 style="color:#0a7;">Comprobante de Reserva</h1>
        <p><strong>Complejo:</strong> ${reserva.name}</p>
        <p><strong>Fecha:</strong> ${reserva.fecha}</p>
        <p><strong>Hora:</strong> ${reserva.hora} hs</p>
        <p><strong>Tipo de cancha:</strong> F${reserva.tipo}</p>
        <p><strong>Precio:</strong> $${reserva.price}</p>
        <p style="margin-top:20px;font-size:12px;color:#666;">
          Presentá este comprobante al llegar al complejo.
        </p>
      </body>
    </html>
  `;
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri);
  }
  return uri;
}
