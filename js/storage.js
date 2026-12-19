// Almacenamiento resiliente local: IndexedDB (preferido) -> localStorage -> Memoria RAM
const DB_NAME = 'BovedaLocalMultiDB';
const DB_VERSION = 1;
const STORE_NAME = 'store';
const STATE_KEY = 'app_state_v3';
const LS_KEY = 'boveda_local_multi_v3';

let activeBackend = 'IndexedDB';
let memoryState = null;

export function getStorageBackendName() {
  return activeBackend;
}

export function createEmptyAppState() {
  return {
    version: 3,
    mode: null,
    globalTheme: 'oscuro',
    globalAccent: '#8B00FF',
    globalFontSize: 16,
    profiles: []
  };
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('No se pudo abrir IndexedDB'));
  });
}

function readLocalStorageFallback() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalStorageFallback(data) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export async function loadAppState() {
  try {
    const db = await openDB();
    const res = await new Promise((resolve, reject) => {
      let result = null;
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => {
        result = req.result || null;
      };
      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    activeBackend = 'IndexedDB';
    if (res && Array.isArray(res.profiles)) return res;
    const ls = readLocalStorageFallback();
    if (ls && Array.isArray(ls.profiles)) return ls;
    return createEmptyAppState();
  } catch {
    const ls = readLocalStorageFallback();
    if (ls && Array.isArray(ls.profiles)) {
      activeBackend = 'localStorage (respaldo)';
      return ls;
    }
    activeBackend = 'Memoria temporal (sin persistencia)';
    return memoryState || createEmptyAppState();
  }
}

export async function saveAppState(appState) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(appState, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    activeBackend = 'IndexedDB';
    return true;
  } catch {
    if (writeLocalStorageFallback(appState)) {
      activeBackend = 'localStorage (respaldo)';
      return true;
    }
    memoryState = JSON.parse(JSON.stringify(appState));
    activeBackend = 'Memoria temporal (sin persistencia)';
    return false;
  }
}

export async function wipeAppState() {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignorar si no estaba disponible
  }
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    // ignorar
  }
  memoryState = null;
}
