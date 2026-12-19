// Utilidades generales seguras (sin innerHTML con datos del usuario)

export const MAX_ATTEMPTS = 10;
export const LOCKOUT_MS = 60 * 1000;
export const AUTO_LOCK_MS = 5 * 60 * 1000;

export const DEFAULT_CATEGORIES = [
  'Correo',
  'Bancos',
  'Redes',
  'Trabajo',
  'Streaming',
  'Compras',
  'Otros'
];

// Clase CSS → nombre. av-*: animales 3D; pj-*: personajes 2D (propios, en assets/avatares).
export const AVATAR_NAMES = {
  'av-zorro': 'Zorro',
  'av-gato': 'Gato',
  'av-panda': 'Panda',
  'av-oso': 'Oso',
  'av-conejo': 'Conejo',
  'av-koala': 'Koala',
  'av-rana': 'Rana',
  'av-pinguino': 'Pingüino',
  'av-buho': 'Búho',
  'av-leon': 'León',
  'pj-gorra': 'Con gorra',
  'pj-coleta': 'Con coleta',
  'pj-rizos': 'Con rizos',
  'pj-barba': 'Con barba',
  'pj-lentes': 'Con lentes',
  'pj-audifonos': 'Con audífonos',
  'pj-abuela': 'Abuela',
  'pj-abuelo': 'Abuelo',
  'pj-ninja': 'Ninja',
  'pj-heroe': 'Superhéroe',
  'pj-mago': 'Mago'
};
export const AVATARS = Object.keys(AVATAR_NAMES);
// Un avatar que ya no existe pasa al primero.
export const avatarValido = (avatar) => (AVATARS.includes(avatar) ? avatar : AVATARS[0]);

export const DEFAULT_ACCENT = '#8B00FF';

// #FF4D00 era el color predeterminado anterior: quien lo tenga guardado pasa al morado de TuGestor.
// El naranja elegible de la paleta usa otro valor para poder distinguirlo.
export const acentoValido = (valor) =>
  !valor || String(valor).toUpperCase() === '#FF4D00' ? DEFAULT_ACCENT : valor;

export const ACCENT_PRESETS = [
  { name: 'Morado TuGestor', value: DEFAULT_ACCENT },
  { name: 'Naranja', value: '#FF5A0A' },
  { name: 'Verde Pino', value: '#267A5E' },
  { name: 'Salvia', value: '#52B788' },
  { name: 'Índigo', value: '#6366F1' },
  { name: 'Cobalto', value: '#2563EB' },
  { name: 'Ámbar', value: '#D97706' }
];

export const MODE_LABELS = {
  solo: 'Solo yo',
  multi: 'Varias personas',
  espacios: 'Varios espacios'
};
// Cada usuario tiene su modo. appState.mode es el de versiones anteriores, que era uno para todos.
export const modoDe = (appState, profile) =>
  [profile?.mode, appState.mode].find((m) => Object.hasOwn(MODE_LABELS, m)) || 'solo';

export const $ = (id) => document.getElementById(id);

export const crear = (etiqueta, datos = {}, ...hijos) => {
  const pieza = document.createElement(etiqueta);
  Object.entries(datos).forEach(([nombre, valor]) => {
    if (nombre.startsWith('on')) pieza.addEventListener(nombre.slice(2), valor);
    else if (valor !== false && valor !== null && valor !== undefined) {
      pieza.setAttribute(nombre, valor === true ? '' : String(valor));
    }
  });
  pieza.append(...hijos.flat().filter((h) => h !== null && h !== undefined && h !== false));
  return pieza;
};

export function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase();
}

// Minúsculas y sin acentos, para comparar textos.
export const plain = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return bytesToBase64(crypto.getRandomValues(new Uint8Array(12))).replace(/[+/=]/g, '');
}

export function safeUrl(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

export function formatDateShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function daysSince(iso) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24)));
}

let toastTimer = null;
export function showToast(text, ms = 2600) {
  const el = $('toast');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, ms);
}

export function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

export function generateSecurePassword(length, opts = { upper: true, lower: true, numbers: true, symbols: true }) {
  const sets = [];
  if (opts.upper) sets.push('ABCDEFGHJKLMNPQRSTUVWXYZ');
  if (opts.lower) sets.push('abcdefghijkmnopqrstuvwxyz');
  if (opts.numbers) sets.push('23456789');
  if (opts.symbols) sets.push('!@#$%^&*()-_=+[]{};:,.?');
  if (!sets.length) return '';

  const combined = sets.join('');
  const chars = sets.map((s) => s[randomInt(s.length)]);
  while (chars.length < length) {
    chars.push(combined[randomInt(combined.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function measurePasswordStrength(pw) {
  const s = String(pw || '');
  if (!s) return { score: 0, label: '—', color: 'var(--fallo)', pct: 0 };
  let points = 0;
  if (s.length >= 8) points += 1;
  if (s.length >= 12) points += 1;
  if (s.length >= 16) points += 1;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) points += 1;
  if (/\d/.test(s)) points += 1;
  if (/[^A-Za-z0-9]/.test(s)) points += 1;

  if (points <= 2) return { score: 1, label: 'Débil', color: 'var(--fallo)', pct: 28 };
  if (points <= 3) return { score: 2, label: 'Aceptable', color: 'var(--aviso)', pct: 55 };
  if (points <= 4) return { score: 3, label: 'Fuerte', color: 'var(--bien)', pct: 80 };
  return { score: 4, label: 'Muy fuerte', color: 'var(--bien)', pct: 100 };
}

export const WEAK_MIN_LENGTH = 12;

export function isWeakPassword(pw) {
  return String(pw || '').length < WEAK_MIN_LENGTH || measurePasswordStrength(pw).score <= 1;
}

// Auditoría local en memoria: devuelve los ids de cuentas débiles y repetidas.
export function auditPasswords(entries) {
  const byPassword = new Map();
  const weak = new Set();
  entries.forEach((e) => {
    if (isWeakPassword(e.password)) weak.add(e.id);
    if (!e.password) return;
    byPassword.set(e.password, [...(byPassword.get(e.password) || []), e.id]);
  });
  const reused = new Set([...byPassword.values()].filter((ids) => ids.length > 1).flat());
  return { weak, reused };
}

// Cierra al hacer clic en el fondo, pero no si el gesto empezó dentro de la tarjeta
// (por ejemplo, al seleccionar texto y soltar fuera).
export function onBackdropClick(modal, fn) {
  let startedOnBackdrop = false;
  modal.addEventListener('pointerdown', (e) => {
    startedOnBackdrop = e.target === modal;
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal && startedOnBackdrop) fn();
    startedOnBackdrop = false;
  });
}

// Todos los temas son oscuros, para no cansar la vista. Colores en css/base.css.
// Un tema que ya no existe (claro, niebla...) pasa a oscuro.
const TEMAS = ['oscuro', 'crepusculo', 'bosque', 'dunas'];
export const temaValido = (tema) => (TEMAS.includes(tema) ? tema : 'oscuro');

export function applyTheme(theme = 'oscuro', accent = DEFAULT_ACCENT, fontSize = 16) {
  const root = document.documentElement;
  const tema = temaValido(theme);
  if (tema === 'oscuro') root.removeAttribute('data-canvas-tema');
  else root.setAttribute('data-canvas-tema', tema);
  root.style.setProperty('--canvas-accent', acentoValido(accent));
  root.style.setProperty('--app-font-size', `${Math.min(20, Math.max(14, Number(fontSize) || 16))}px`);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', acentoValido(accent));
}

const AVISOS = {
  valueMissing: 'Falta este dato.',
  typeMismatch: 'No está completo. Ejemplo: nombre@correo.com',
  patternMismatch: 'El formato no es correcto.'
};

function isVisible(el) {
  if (typeof el.checkVisibility === 'function') return el.checkVisibility();
  return el.offsetParent !== null;
}

export function revisarCampo(campo, avisoCustom) {
  let motivo = '';
  if (typeof avisoCustom === 'string') {
    motivo = avisoCustom;
  } else if (campo.validity.customError) {
    motivo = campo.validationMessage;
  } else {
    const match = Object.entries(AVISOS).find(([k]) => campo.validity[k]);
    motivo = match ? match[1] : '';
  }
  campo.setAttribute('aria-invalid', String(motivo !== ''));
  const sitio = campo.closest('.ui-campo')?.querySelector('.ui-error');
  if (sitio) sitio.textContent = motivo;
  return motivo === '';
}

export function revisarForm(form) {
  const campos = [...form.querySelectorAll('input, select, textarea')].filter(
    (c) => c.willValidate && isVisible(c)
  );
  const malos = campos.filter((c) => !revisarCampo(c));
  malos[0]?.focus();
  return malos.length === 0;
}

export function alEnviar(form, fn) {
  form.noValidate = true;
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (revisarForm(form)) {
      fn(Object.fromEntries(new FormData(form)), evento);
    }
  });
  form.addEventListener('input', ({ target }) => {
    if (target.getAttribute && target.getAttribute('aria-invalid') === 'true') {
      revisarCampo(target);
    }
  });
}

export function normalizeCategories(rawCats, entries = []) {
  const set = new Set(DEFAULT_CATEGORIES);
  if (Array.isArray(rawCats)) {
    rawCats.forEach((c) => {
      if (typeof c === 'string' && c.trim() && c.trim().toLowerCase() !== 'todas') {
        set.add(c.trim());
      }
    });
  }
  entries.forEach((e) => {
    if (e && typeof e.category === 'string' && e.category.trim() && e.category.trim().toLowerCase() !== 'todas') {
      set.add(e.category.trim());
    }
  });
  return Array.from(set);
}
