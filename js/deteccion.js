// Reconoce a qué apartado pertenece una cuenta por su nombre o enlace. Módulo puro, sin peticiones externas.
import { plain } from './utils.js';

// El orden importa: "prime video" antes que "amazon", "github copilot" antes que otros.
const REGLAS = [
  [
    'Streaming',
    /\b(netflix|disney|disneyplus|disney plus|hbo|hbo ?max|max\.com|prime ?video|amazon music|music\.amazon|spotify|you ?tube|crunchyroll|apple tv|tv\.apple|apple music|music\.apple|paramount|paramountplus|vix|star ?plus|mubi|claro ?video|blim|deezer|tidal|twitch|dazn|espn|fubo|fubotv|pluto ?tv|roku|plex|hulu|peacock|peacocktv|iptv|izzi|streaming|peliculas?|series|musica|tv)\b|\b(star|universal)\+|^max$/
  ],
  [
    'Trabajo',
    /\b(openai|chat ?gpt|claude|anthropic|gemini|copilot|perplexity|mid ?journey|grok|deep ?seek|mistral|cursor|runway|runwayml|suno|eleven ?labs|hugging ?face|heygen|lovable|capcut|ia|ai|inteligencia artificial|notion|slack|trello|asana|canva|figma|adobe|photoshop|github|gitlab|vercel|netlify|zoom|dropbox|office|microsoft 365|office ?365|teams|wordpress|grammarly|google one|one\.google|google workspace|workspace\.google)\b/
  ],
  ['Correo', /\b(gmail|mail\.google|outlook|hotmail|live\.com|icloud|yahoo|proton|proton ?mail|correo|e-?mail)\b/],
  ['Redes', /\b(facebook|instagram|tik ?tok|twitter|x\.com|whats ?app|telegram|linked ?in|pinterest|discord|snapchat|reddit|threads)\b|^x$/],
  [
    'Bancos',
    /\b(bbva|santander|(citi)?banamex|banorte|hsbc|nu|nubank|scotiabank|banco ?azteca|inbursa|paypal|mercado ?pago|binance|bitso|visa|mastercard|amex|american ?express|americanexpress|revolut|banco|tarjeta)\b/
  ],
  ['Compras', /\b(amazon|mercado ?libre|ebay|aliexpress|walmart|shein|temu|liverpool|coppel|costco|uber ?eats|rappi)\b/]
];

// Devuelve el apartado sugerido o '' si no lo reconoce. `url` ya validada con safeUrl.
export function detectarApartado(titulo, url = '') {
  let host = '';
  try {
    host = url ? new URL(url).hostname : '';
  } catch {
    // sin dominio: se usa solo el nombre
  }
  // El nombre manda sobre el enlace.
  for (const texto of [plain(titulo).trim(), host]) {
    const regla = texto && REGLAS.find(([, re]) => re.test(texto));
    if (regla) return regla[0];
  }
  return '';
}
