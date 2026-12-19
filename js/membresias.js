// Fechas de membresías (texto AAAA-MM-DD, sin hora para evitar saltos de zona horaria). Módulo puro.
import { plain } from './utils.js';

const DIA = 24 * 60 * 60 * 1000;
export const AVISO_DIAS = 7;

// Apartados donde se muestran las membresías.
export const usaMembresia = (apartado) =>
  ['Streaming', 'Trabajo'].includes(apartado) || /\b(ia|membresias?|suscripcion(es)?)\b/.test(plain(apartado));

// Día en milisegundos UTC, o null si el texto no es una fecha real.
function aDia(texto) {
  const p = typeof texto === 'string' && texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!p) return null;
  const t = Date.UTC(+p[1], p[2] - 1, +p[3]);
  return new Date(t).toISOString().slice(0, 10) === texto ? t : null;
}

export function fechaHoy(ahora = new Date()) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}

// Suma meses sin pasarse al siguiente (31 ene + 1 mes = 28 feb).
export function sumarMeses(texto, meses) {
  const t = aDia(texto);
  if (t === null) return '';
  const d = new Date(t);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d.toISOString().slice(0, 10);
}

export function fechaCorta(texto) {
  const t = aDia(texto);
  return t === null
    ? ''
    : new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Estado de la membresía de una cuenta, o null si no tiene fechas.
export function estadoMembresia(cuenta, hoy = fechaHoy()) {
  const inicio = aDia(cuenta.memberStart);
  const fin = aDia(cuenta.memberEnd);
  if (inicio === null && fin === null) return null;
  if (fin === null) return { dias: null, tono: '', texto: 'Sin fecha de caducidad', avance: null };
  const ahora = aDia(hoy);
  const dias = Math.round((fin - ahora) / DIA);
  let texto = `Caduca en ${dias} días`;
  if (dias < 0) texto = `Caducó hace ${-dias} día${dias === -1 ? '' : 's'}`;
  else if (dias === 0) texto = 'Caduca hoy';
  else if (dias === 1) texto = 'Caduca mañana';
  const avance =
    inicio === null || fin <= inicio ? null : Math.max(0, Math.min(100, Math.round(((ahora - inicio) / (fin - inicio)) * 100)));
  return { dias, texto, avance, tono: dias < 0 ? 'is-bad' : dias <= AVISO_DIAS ? 'is-warn' : 'is-ok' };
}
