// src/services/mpService.js
import { postJson } from './mpClient';

/**
 * Crea la preferencia en tu backend de Render
 * @param {{
 *   title: string,
 *   quantity: number,
 *   unit_price: number,
 *   external_reference?: string,
 *   payer?: { email?: string }
 * }} payload
 */
export async function createMPPreference(payload) {
  // Endpoint de tu backend
  return await postJson('/mp/create-preference', payload);
}

export default { createMPPreference };
