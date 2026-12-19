// Íconos de apartados y servicios. Todo va incluido en la app: no hay peticiones externas.
import { crear, plain } from './utils.js';
import { MARCAS } from './marcas.js';

// Apartados fijos: tono (clase CSS), texto y archivo en assets/iconos.
export const APARTADOS = {
  Todas: [1, 'Todo en un solo lugar', 'todas'],
  Favoritas: [2, 'Las que más usas', 'favoritas'],
  Correo: [3, 'Tus cuentas de correo', 'correo'],
  Bancos: [4, 'Bancos, tarjetas y pagos', 'bancos'],
  Redes: [5, 'Tus redes sociales', 'redes'],
  Trabajo: [6, 'Herramientas y cuentas del trabajo', 'trabajo'],
  Streaming: [7, 'Películas, series y música', 'streaming'],
  Compras: [8, 'Tiendas y pedidos', 'compras'],
  Otros: [9, 'Todo lo demás', 'otros']
};

// Apartados propios: el ícono se elige por palabras del nombre.
const PROPIOS = [
  [/\b(casa|hogar|servicios?|luz|agua|renta)\b/, 'casa'],
  [/\b(escuela|universidad|estudios?|cursos?|clases?|colegio)\b/, 'escuela'],
  [/\b(salud|medicos?|doctor|hospital|seguros?|farmacia)\b/, 'salud'],
  [/\b(juegos?|gaming|videojuegos?|consolas?)\b/, 'juegos'],
  [/\b(viajes?|vuelos?|hoteles|hotel|vacaciones)\b/, 'viajes'],
  [/\b(gobierno|sat|imss|tramites?|documentos?|impuestos?)\b/, 'tramites'],
  [/\b(wifi|wi-fi|internet|router|modem)\b/, 'internet'],
  [/\b(familia|familiar|hijos|papas|amigos)\b/, 'familia'],
  [/\b(inversion|inversiones|cripto|bolsa|finanzas|ahorros?)\b/, 'finanzas'],
  [/\b(negocio|negocios|clientes?|tienda|empresa)\b/, 'negocio'],
  [/\b(comida|restaurantes?|delivery)\b/, 'comida']
];

// Servicios sin logotipo libre disponible: letras con el color de la marca.
const LETRAS = [
  [/\bmercado ?libre\b/, '#2D3277', 'ML'],
  [/\bbbva\b/, '#004481', 'BBVA'],
  [/\bsantander\b/, '#C40000', 'S'],
  [/\b(citi)?banamex\b/, '#0B5CA8', 'BX'],
  [/\bbanorte\b/, '#C90024', 'BN']
];

// Logotipos a todo color (assets/iconos/marcas); tienen prioridad sobre los de marcas.js.
const A_COLOR = [
  [/\b(gmail|mail\.google)\b/, 'gmail'],
  [/\b(outlook|hotmail|live\.com)\b/, 'outlook'],
  [/\b(proton ?mail|proton)\b/, 'proton'],
  [/\b(openai|chat ?gpt)\b/, 'openai'],
  [/\b(claude|anthropic)\b/, 'claude'],
  [/\bgemini\b/, 'gemini'],
  [/\bgithub copilot\b/, 'github-copilot'],
  [/\bcopilot\b/, 'copilot'],
  [/\bperplexity\b/, 'perplexity'],
  [/\bmid ?journey\b/, 'midjourney'],
  [/\bgrok\b/, 'grok'],
  [/\bdeep ?seek\b/, 'deepseek'],
  [/\bmistral\b/, 'mistral'],
  [/\bcursor\b/, 'cursor'],
  [/\b(runway|runwayml)\b/, 'runway'],
  [/\bsuno\b/, 'suno'],
  [/\b(disney|disneyplus)\b/, 'disney']
];

export function iniciales(nombre) {
  const partes = String(nombre || '?').trim().split(/\s+/);
  const letras = partes.length > 1 ? [...partes[0]][0] + [...partes[1]][0] : [...partes[0]].slice(0, 2).join('');
  return letras.toUpperCase();
}

// Tono estable según el nombre.
const tonoPropio = (nombre) => ([...String(nombre)].reduce((n, c) => n + c.codePointAt(0), 0) % 9) + 1;

export const tonoApartado = (nombre) => APARTADOS[nombre]?.[0] || tonoPropio(nombre);

// Tipo de un apartado propio según las palabras de su nombre, o undefined
export const tipoPropio = (nombre) => PROPIOS.find(([re]) => re.test(plain(nombre)))?.[1];

// Imagen del apartado, o sus iniciales si no hay un ícono que le corresponda.
export function dibujoApartado(nombre) {
  const archivo = APARTADOS[nombre]?.[2] || tipoPropio(nombre);
  return archivo
    ? crear('img', { src: `./assets/iconos/${archivo}.svg`, alt: '', draggable: 'false' })
    : iniciales(nombre);
}

function logotipo(d) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  return svg;
}

// Íconos de línea de los botones de cada cuenta.
const TRAZOS = {
  llave: 'M14.5 9.5a4.500 4.500 0 1 0-3.700 4.430L12.500 15.500H15V18h2.500v2.500H21V17l-6.700-6.700M9 9h.01',
  correo: 'M3.500 6h17v12h-17zM4 7l8 6 8-6',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
  ver: 'M2 12s3.500-6 10-6 10 6 10 6-3.500 6-10 6S2 12 2 12zM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z',
  oculto: 'M3 3l18 18M9.900 6.200A10 10 0 0 1 12 6c6.500 0 10 6 10 6a17 17 0 0 1-3 3.500M6 7.700A16 16 0 0 0 2 12s3.500 6 10 6a10 10 0 0 0 4-.8',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4',
  abrir: 'M8 16 17 7M9.500 7H17v7.500',
  listo: 'm5 12.500 4.500 4.500L19 7.500'
};

export function trazo(nombre) {
  const svg = logotipo(TRAZOS[nombre]);
  svg.setAttribute('class', `trazo trazo-${nombre}`);
  return svg;
}

// Identifica el servicio por el nombre y el dominio de la cuenta.
export function marcaDe(titulo, url) {
  let host = '';
  try {
    host = url ? new URL(url).hostname : '';
  } catch {
    // sin dominio: se usa solo el nombre
  }
  const texto = `${plain(titulo)} ${host}`.trim();
  const color = A_COLOR.find(([re]) => re.test(texto));
  if (color) return { color: '#FFFFFF', oscuro: true, archivo: color[1] };
  const marca = MARCAS.find(([re]) => re.test(texto));
  if (marca) return { color: marca[1], oscuro: marca[2], trazo: marca[3] };
  const letras = LETRAS.find(([re]) => re.test(texto));
  return letras ? { color: letras[1], letras: letras[2] } : null;
}

// Dominios de correo cuyo nombre no coincide con el del servicio.
const CORREOS = [
  [/^(gmail|googlemail)\.com$/, 'gmail'],
  [/^(outlook|hotmail|live|msn)\.[a-z.]+$/, 'outlook'],
  [/^(icloud|me|mac)\.com$/, 'icloud'],
  [/^(yahoo\.[a-z.]+|ymail\.com)$/, 'yahoo'],
  [/^(proton\.me|protonmail\.com|pm\.me)$/, 'proton']
];

// Servicio al que pertenece un correo, o '' si no se reconoce.
export function servicioCorreo(correo) {
  const dominio = String(correo).trim().toLowerCase().match(/^[^\s@]+@([^\s@]+\.[^\s@]+)$/)?.[1];
  return (dominio && CORREOS.find(([re]) => re.test(dominio))?.[1]) || '';
}

function contenidoMarca(marca) {
  if (marca?.archivo) return crear('img', { src: `./assets/iconos/marcas/${marca.archivo}.svg`, alt: '', draggable: 'false' });
  return marca?.trazo ? logotipo(marca.trazo) : marca?.letras;
}

export function iconoCuenta(titulo, url, clase = 'vc-icono') {
  const marca = marcaDe(titulo, url);
  const el = crear(
    'span',
    { class: `${clase}${marca ? ' es-marca' : ` tono-${tonoPropio(titulo)}`}`, 'aria-hidden': 'true' },
    contenidoMarca(marca) || iniciales(titulo)
  );
  if (marca) {
    el.style.background = marca.color;
    if (marca.oscuro) el.classList.add('es-clara');
    if (marca.archivo) el.classList.add('es-color');
    if (marca.letras?.length > 2) el.classList.add('es-larga');
  }
  return el;
}
