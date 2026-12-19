// Capa criptográfica real con Web Crypto API (sin dependencias externas)
import { bytesToBase64, base64ToBytes } from './utils.js';

export const DEFAULT_ITERATIONS = 600000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function hasWebCrypto() {
  return Boolean(typeof window !== 'undefined' && window.crypto && window.crypto.subtle);
}

export async function deriveKey(masterPassword, saltBytes, iterations = DEFAULT_ITERATIONS) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(masterPassword),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function createNewKeyBundle(masterPassword) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const cryptoKey = await deriveKey(masterPassword, saltBytes, DEFAULT_ITERATIONS);
  return { cryptoKey, saltBytes, iterations: DEFAULT_ITERATIONS };
}

export async function encryptPayload(payloadObj, cryptoKey, saltBytes, iterations = DEFAULT_ITERATIONS) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(payloadObj));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    plaintext
  );
  return {
    version: 3,
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(saltBytes),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuf))
  };
}

export function validateEnvelope(env) {
  if (!env || typeof env !== 'object') {
    throw new Error('Archivo no válido.');
  }
  const source = env.envelope && typeof env.envelope === 'object' ? env.envelope : env;
  if (
    ![1, 2, 3].includes(Number(source.version)) ||
    typeof source.salt !== 'string' ||
    typeof source.iv !== 'string' ||
    typeof source.ciphertext !== 'string'
  ) {
    throw new Error('Formato de respaldo incompatible.');
  }
  const iterations = Number(source.iterations);
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 2000000) {
    throw new Error('Parámetros de cifrado fuera de rango.');
  }
  return { envelope: source, meta: env.profile || null, iterations };
}

export async function decryptEnvelope(envOrBackup, masterPassword) {
  const { envelope, meta, iterations } = validateEnvelope(envOrBackup);
  const saltBytes = base64ToBytes(envelope.salt);
  const ivBytes = base64ToBytes(envelope.iv);
  const cipherBytes = base64ToBytes(envelope.ciphertext);
  const cryptoKey = await deriveKey(masterPassword, saltBytes, iterations);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes },
    cryptoKey,
    cipherBytes
  );
  const parsed = JSON.parse(decoder.decode(plainBuf));
  if (!parsed || !Array.isArray(parsed.entries)) {
    throw new Error('El contenido descifrado no tiene el formato esperado.');
  }
  return { data: parsed, meta, cryptoKey, saltBytes, iterations };
}
