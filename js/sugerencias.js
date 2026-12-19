// Servicios que se ofrecen al agregar una cuenta, según el apartado. Solo el nombre: el enlace lo pone el usuario.
import { tipoPropio } from './iconos.js';

const POR_APARTADO = {
  Todas: ['Gmail', 'Netflix', 'Instagram', 'BBVA', 'ChatGPT', 'Amazon', 'Spotify', 'WhatsApp', 'PayPal'],
  Correo: ['Gmail', 'Outlook', 'iCloud', 'Yahoo', 'Proton Mail'],
  Bancos: ['BBVA', 'Santander', 'Banamex', 'Banorte', 'HSBC', 'Nu', 'PayPal', 'Mercado Pago', 'American Express'],
  Redes: ['Instagram', 'Facebook', 'WhatsApp', 'TikTok', 'X', 'LinkedIn', 'Telegram', 'Discord', 'Pinterest'],
  Trabajo: ['ChatGPT', 'Claude', 'Gemini', 'Copilot', 'Perplexity', 'Canva', 'Notion', 'Slack', 'GitHub'],
  Streaming: ['Netflix', 'Disney+', 'HBO Max', 'Prime Video', 'Spotify', 'YouTube', 'Crunchyroll', 'Apple Music', 'Twitch'],
  Compras: ['Amazon', 'Mercado Libre', 'eBay', 'Walmart', 'AliExpress', 'Uber Eats'],
  Otros: ['Google', 'Apple', 'Microsoft', 'Uber', 'Airbnb', 'Dropbox']
};

// Apartados creados por el usuario, según el tipo que se reconoce por su nombre
const PROPIOS = {
  juegos: ['Steam', 'PlayStation', 'Xbox', 'Nintendo', 'Epic Games', 'Roblox', 'Twitch', 'Discord'],
  escuela: ['Google', 'Microsoft', 'Zoom', 'Canva', 'Notion', 'ChatGPT', 'Figma', 'Dropbox', 'GitHub'],
  viajes: ['Airbnb', 'Uber', 'Uber Eats', 'WhatsApp', 'Google', 'PayPal', 'American Express', 'Visa', 'Mastercard'],
  comida: ['Uber Eats', 'Walmart', 'Amazon', 'Mercado Libre'],
  negocio: ['WhatsApp', 'Instagram', 'Facebook', 'Gmail', 'PayPal', 'Mercado Pago', 'Mercado Libre', 'Amazon', 'Canva'],
  finanzas: ['Binance', 'Nu', 'Revolut', 'PayPal', 'Mercado Pago', 'BBVA', 'Visa', 'Mastercard', 'American Express'],
  familia: ['Netflix', 'Disney+', 'Spotify', 'YouTube', 'WhatsApp', 'Facebook', 'Google', 'Apple', 'Amazon']
};

// Si no se reconoce el apartado, se ofrecen los más usados: siempre hay logotipos para elegir.
export const sugerencias = (apartado) =>
  (Object.hasOwn(POR_APARTADO, apartado) && POR_APARTADO[apartado]) || PROPIOS[tipoPropio(apartado)] || POR_APARTADO.Todas;
