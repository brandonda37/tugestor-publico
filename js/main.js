// Orquestador principal de TuGestor — Multiusuario
import {
  $,
  AUTO_LOCK_MS,
  AVATARS,
  MAX_ATTEMPTS,
  acentoValido,
  applyTheme,
  makeId,
  normalizeCategories,
  normalizeUsername,
  onBackdropClick,
  showToast,
  avatarValido,
  MODE_LABELS,
  modoDe
} from './utils.js';
import { decryptEnvelope, encryptPayload, hasWebCrypto, validateEnvelope } from './crypto.js';
import { createEmptyAppState, getStorageBackendName, loadAppState, saveAppState, wipeAppState } from './storage.js';
import { initAuthController } from './auth.js';
import { initVaultController } from './vault.js';
import { initSettingsController } from './settings.js';
import { initCsvImport } from './csv.js';
import { initHelp } from './ayuda.js';
import { crearNavegacion } from './navegacion.js';

let appState = createEmptyAppState();
let session = null;
let idleTimer = null;
let pendingImportRaw = null;
let deferredPwaPrompt = null;

let hayVersionNueva = false;
let portadaTocada = false; // ya se escribió algo en la portada

let pendingConfirm = null;

function closeConfirm(result = false) {
  if (!pendingConfirm) return;
  const { resolve, returnFocus } = pendingConfirm;
  pendingConfirm = null;
  $('confirmModal').hidden = true;
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  resolve(result);
}

function askConfirm(title, message, { okLabel = 'Eliminar' } = {}) {
  closeConfirm(false);
  return new Promise((resolve) => {
    pendingConfirm = { resolve, returnFocus: document.activeElement };
    $('confirmModalTitle').textContent = title;
    $('confirmModalBody').textContent = message;
    $('btnConfirmOk').textContent = okLabel;
    $('confirmModal').hidden = false;
    $('btnConfirmCancel').focus();
  });
}

// Guarda y avisa de forma permanente si el navegador no pudo persistir los datos.
async function saveState() {
  const persisted = await saveAppState(appState);
  $('storageWarning').hidden = persisted;
  return persisted;
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  if (session && session.settings.autoLock !== false) {
    idleTimer = setTimeout(() => {
      lockVault('Bóveda bloqueada por inactividad (5 min).');
    }, AUTO_LOCK_MS);
  }
}

async function persistSession() {
  if (!session) return null;
  const payload = {
    profileSettings: session.settings,
    categories: session.categories,
    entries: session.entries,
    lastBackupAt: session.lastBackupAt,
    // Copia cifrada de la pista, para restaurarla aunque se omita del respaldo en claro.
    profileHint: session.profile.hint || '',
    profileMeta: {
      username: session.profile.username,
      displayName: session.profile.displayName,
      email: session.profile.email || '',
      avatar: avatarValido(session.profile.avatar),
      mode: modoDe(appState, session.profile)
    },
    updatedAt: new Date().toISOString()
  };
  const envelope = await encryptPayload(
    payload,
    session.cryptoKey,
    session.saltBytes,
    session.iterations
  );
  session.profile.encryptedVault = envelope;
  session.profile.lastBackupAt = session.lastBackupAt;
  await saveState();
  return envelope;
}

// Pregunta, antes de descargar, si la pista queda legible. Devuelve null si se cancela.
let pendingExport = null;

function closeExport(result = null) {
  if (!pendingExport) return;
  const { resolve, returnFocus } = pendingExport;
  pendingExport = null;
  $('exportModal').hidden = true;
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  resolve(result);
}

function askExport() {
  closeExport();
  return new Promise((resolve) => {
    pendingExport = { resolve, returnFocus: document.activeElement };
    $('exportHintField').hidden = !session.profile.hint;
    document.querySelector('input[name="exportHint"][value="no"]').checked = true;
    $('exportModal').hidden = false;
    $('btnExportOk').focus();
  });
}

async function exportBackup() {
  if (!session) return;
  const eleccion = await askExport();
  if (!eleccion || !session) return;
  const prev = session.lastBackupAt;
  session.lastBackupAt = new Date().toISOString();
  try {
    const envelope = await persistSession();
    const backupDoc = {
      format: 'boveda-local-backup',
      version: 3,
      exportedAt: session.lastBackupAt,
      // Nombre, correo y modo viajan cifrados (profileMeta). Solo la pista puede ir legible, si la persona lo pide.
      ...(eleccion.conPista && session.profile.hint ? { profile: { hint: session.profile.hint } } : {}),
      envelope
    };
    const dateTag = session.lastBackupAt.slice(0, 10);
    const blob = new Blob([JSON.stringify(backupDoc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-tugestor-${dateTag}.vault.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    vaultCtrl.render();
    showToast('Copia descargada. Guárdala en un lugar seguro.');
  } catch {
    session.lastBackupAt = prev;
    showToast('No se pudo descargar la copia.');
  }
}

function triggerImport() {
  $('fileImportInput').value = '';
  $('fileImportInput').click();
}

function closeImportModal() {
  $('importModal').hidden = true;
  $('importPassword').value = '';
  $('importError').textContent = '';
  pendingImportRaw = null;
}

function setupImportHandlers() {
  $('btnCloseImportModal').addEventListener('click', closeImportModal);
  $('btnCancelImport').addEventListener('click', closeImportModal);
  onBackdropClick($('importModal'), closeImportModal);

  $('fileImportInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('Ese archivo no es una copia de TuGestor. Si es una lista de Chrome o Excel, usa "Importar una lista".');
      }
      const { meta } = validateEnvelope(parsed);
      pendingImportRaw = parsed;
      $('importFileName').textContent = file.name;
      // Las copias nuevas llevan el usuario cifrado: se conoce al abrirlas
      $('importUsername').value = meta?.username || '';
      const pista = String(meta?.hint || '').slice(0, 200);
      $('importHint').hidden = !pista;
      $('importHint').textContent = pista ? `Tu pista: ${pista}` : '';
      $('importPassword').value = '';
      $('importError').textContent = '';
      $('importModal').hidden = false;
      $('importPassword').focus();
    } catch (err) {
      showToast(err.message || 'El archivo no es un respaldo cifrado válido.');
    }
  });

  $('importForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = pendingImportRaw;
    if (!raw) return;
    const pw = $('importPassword').value;
    const btn = $('btnConfirmImport');
    btn.disabled = true;
    btn.textContent = 'Abriendo...';
    $('importError').textContent = '';

    try {
      const { data, meta: visible, cryptoKey, saltBytes, iterations } = await decryptEnvelope(raw, pw);
      if (pendingImportRaw !== raw) return; // se cerró el modal mientras descifraba
      const meta = { ...data.profileMeta, ...visible };
      const rawUser =
        normalizeUsername($('importUsername').value) ||
        normalizeUsername(meta.username || '') ||
        session?.profile.username ||
        'principal';
      const { envelope } = validateEnvelope(raw);
      const now = new Date().toISOString();

      let profile = appState.profiles.find((p) => p.username === rawUser);
      if (profile) {
        const ok = await askConfirm(
          '¿Reemplazar las cuentas que tienes?',
          `Ya existe "${profile.displayName || rawUser}" (@${rawUser}) en este navegador. Sus cuentas actuales se reemplazarán por las de la copia y no se podrán recuperar.`,
          { okLabel: 'Reemplazar' }
        );
        if (!ok || pendingImportRaw !== raw) return;
        profile.displayName = meta?.displayName || profile.displayName || rawUser;
        profile.email = meta?.email || data.profileSettings?.email || profile.email || '';
        profile.avatar = avatarValido(AVATARS.includes(meta?.avatar) ? meta.avatar : profile.avatar);
        if (Object.hasOwn(MODE_LABELS, meta?.mode)) profile.mode = meta.mode;
        profile.hint = data.profileHint ?? meta?.hint ?? profile.hint ?? '';
        profile.attemptsLeft = MAX_ATTEMPTS;
        profile.lockedUntil = null;
        profile.lastBackupAt = data.lastBackupAt || now;
        profile.encryptedVault = envelope;
      } else {
        profile = {
          id: makeId(),
          username: rawUser,
          displayName: meta?.displayName || rawUser,
          email: meta?.email || data.profileSettings?.email || '',
          avatar: avatarValido(meta?.avatar),
          mode: modoDe({ mode: appState.profiles.length ? 'multi' : 'solo' }, meta),
          hint: data.profileHint ?? meta?.hint ?? '',
          attemptsLeft: MAX_ATTEMPTS,
          lockedUntil: null,
          createdAt: now,
          lastBackupAt: data.lastBackupAt || now,
          encryptedVault: envelope
        };
        appState.profiles.push(profile);
      }

      await saveState();

      closeImportModal();
      unlock({
        profile,
        data: {
          profileSettings: data.profileSettings || {},
          categories: normalizeCategories(data.categories, data.entries),
          entries: data.entries,
          lastBackupAt: data.lastBackupAt || now
        },
        cryptoKey,
        saltBytes,
        iterations
      });
      showToast('Listo: recuperaste tus cuentas.');
    } catch {
      $('importError').textContent = 'Esa no es la contraseña de la copia, o el archivo está dañado.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Recuperar mis cuentas';
    }
  });
}

let authCtrl;
let vaultCtrl;
let settingsCtrl;
let csvCtrl;
let helpCtrl;

function unlock({ profile, data, cryptoKey, saltBytes, iterations }) {
  session = {
    profile,
    cryptoKey,
    saltBytes,
    iterations,
    settings: {
      bio: '',
      email: profile.email || '',
      autoLock: true,
      hideOnBlur: true,
      backupReminder: true,
      theme: appState.globalTheme || 'oscuro',
      accent: acentoValido(appState.globalAccent),
      fontSize: appState.globalFontSize || 16,
      ...(data.profileSettings || {})
    },
    categories: normalizeCategories(data.categories, data.entries),
    entries: data.entries,
    lastBackupAt: data.lastBackupAt || profile.lastBackupAt || null
  };

  if (appState.lastProfileId !== profile.id) {
    appState.lastProfileId = profile.id;
    saveState();
  }
  applyTheme(session.settings.theme, session.settings.accent, session.settings.fontSize);
  vaultCtrl.clearSensitiveUI();
  authCtrl.hide();
  settingsCtrl.hydrate();
  nav.iniciar({ pantalla: 'homeView' });
  // Pide al navegador que no borre los datos para liberar espacio
  navigator.storage?.persist?.().catch(() => {});
  resetIdleTimer();
}

// Pantallas con sesión abierta: apartados, cuentas de un apartado y ajustes.
const SCREENS = ['homeView', 'vaultView', 'appView'];

function showScreen(name) {
  SCREENS.forEach((id) => {
    $(id).hidden = id !== name;
  });
  $('topBar').hidden = name !== 'homeView' && name !== 'vaultView';
  $('btnBackHome').hidden = name !== 'vaultView';
  window.scrollTo(0, 0);
}

// Pinta una ruta: { pantalla, vista (apartado abierto) o panel (de Ajustes) }
function mostrarRuta({ pantalla, vista, panel }) {
  if (!session) return;
  if (pantalla === 'appView') {
    const entrando = $('appView').hidden;
    showScreen('appView');
    settingsCtrl.showPanel(panel);
    if (entrando) $('btnBackFromSettings').focus({ preventScroll: true });
    return;
  }
  if (vista) vaultCtrl.restoreView(vista);
  vaultCtrl.render();
  showScreen(pantalla);
  if (pantalla === 'homeView') vaultCtrl.fitHome();
  else vaultCtrl.fitEntries();
  $(pantalla === 'homeView' ? 'homeHeading' : 'vaultHeading').focus({ preventScroll: true });
}

const nav = crearNavegacion({
  mostrar: mostrarRuta,
  activa: () => Boolean(session),
  cerrarEncima: () => {
    // En la ayuda, primero se regresa a la lista de temas
    if (helpCtrl.abierta() && !$('btnHelpBack').hidden) {
      $('btnHelpBack').click();
      return true;
    }
    return closeTopModal();
  },
  puedeIr: (desde, hasta) =>
    desde.pantalla !== 'appView' || hasta.pantalla === 'appView' || !settingsCtrl.isDirty() || settingsCtrl.leave(),
  alInicio: () => showToast('Ya estás en el inicio. Para salir, toca Bloquear.')
});

const openHome = () => nav.irA(0);
const openSettings = (panel) => nav.abrir({ pantalla: 'appView', panel });

// Destino de los botones "Ir a..." de la ayuda
async function goFromHelp(destino) {
  if (!session) return;
  if (destino !== 'inicio') openSettings(destino);
  else if ($('appView').hidden || (await settingsCtrl.leave())) openHome();
}

// En el celular, Ajustes abre un menú y cada tema ocupa la pantalla
const esCelular = () => matchMedia('(max-width: 820px)').matches;

async function closeSettings() {
  if (esCelular() && $('appView').dataset.vista === 'panel') {
    nav.volverA((r) => r.pantalla === 'appView' && !r.panel, { pantalla: 'appView' });
    return;
  }
  if (await settingsCtrl.leave()) nav.volverA((r) => r.pantalla !== 'appView');
}

// Regresa a Ajustes → Usuarios después de agregar un usuario o de arrepentirse. La sesión nunca se cerró.
function volverDeAgregar(guardado = false) {
  if (authCtrl.ocupado() && !guardado) return;
  authCtrl.hide();
  if (!session) return;
  settingsCtrl.renderProfilesSection();
  openSettings('sec-usuarios');
  $('btnAddAnotherProfile').focus({ preventScroll: true });
}

// Cierra solo la ventana que está encima. Devuelve false si no había ninguna.
function closeTopModal() {
  if (!$('confirmModal').hidden) closeConfirm(false);
  else if (!$('exportModal').hidden) closeExport();
  else if (!$('importModal').hidden) closeImportModal();
  else if (!$('csvModal').hidden) csvCtrl.close();
  else if (!$('entryModal').hidden) vaultCtrl.closeModal();
  else if (!$('pickModal').hidden) vaultCtrl.closePicker();
  else if (authCtrl.agregando()) volverDeAgregar();
  else if (settingsCtrl.photoOpen()) settingsCtrl.closePhoto();
  else if (helpCtrl.abierta()) helpCtrl.cerrar();
  else return false;
  return true;
}

// Cierra la sesión y deja sin datos sensibles cualquier diálogo que estuviera abierto.
function endSession() {
  clearTimeout(idleTimer);
  closeConfirm(false);
  closeExport();
  closeImportModal();
  csvCtrl.close();
  helpCtrl.cerrar(false);
  session = null;
  nav.cerrar();
  vaultCtrl.clearSensitiveUI();
  settingsCtrl.clearSensitiveUI();
  showScreen(null);
}

function lockVault(message = '', targetView = 'entrar') {
  endSession();
  applyTheme(appState.globalTheme || 'oscuro', acentoValido(appState.globalAccent), appState.globalFontSize || 16);
  authCtrl.open(targetView, message);
  portadaTocada = false;
  setTimeout(usarVersionNueva, 1500); // deja terminar la animación del candado
}

// Se ejecuta después de cerrar la sesión: nunca retrasa el bloqueo.
function playLockAnimation() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('lockFx').hidden = false;
}

// Una versión nueva entra sola en la portada, pero nunca con la sesión abierta ni a medio escribir
function usarVersionNueva() {
  if (hayVersionNueva && !session && !portadaTocada) location.reload();
}

function setupPwa() {
  // El aviso del navegador se guarda para el botón "Crear acceso directo ahora" de la guía
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    deferredPwaPrompt = null;
    showToast('Listo: ya puedes abrir TuGestor desde su ícono.');
  });
  // Dentro de la ventana propia ya no hace falta el botón
  $('btnInstallPwa').hidden =
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1')
  ) {
    // La CSP exige Trusted Types: esta política solo permite el Service Worker propio
    const politica = window.trustedTypes?.createPolicy('tugestor', {
      createScriptURL: (u) => {
        if (u !== './sw.js') throw new TypeError('Script no permitido');
        return u;
      }
    });
    const sw = navigator.serviceWorker;
    let habia = Boolean(sw.controller);
    sw.addEventListener('controllerchange', () => {
      hayVersionNueva = habia;
      habia = true;
      usarVersionNueva();
    });
    sw.register(politica ? politica.createScriptURL('./sw.js') : './sw.js', { updateViaCache: 'none' })
      .then((registro) => {
        // Si la pestaña se queda abierta por días, también se entera
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) registro.update().catch(() => {});
        });
      })
      .catch(() => {});
    sw.ready.then((registro) => registro.active.postMessage('extras')).catch(() => {});
  }
}

async function init() {
  // Nunca dentro de otra página: evita que un sitio ajeno engañe los toques
  if (window.top !== window.self) {
    document.body.textContent = 'TuGestor no se abre dentro de otra página.';
    return;
  }
  if (!hasWebCrypto()) {
    $('authView').hidden = true;
    $('cryptoWarning').hidden = false;
    return;
  }

  appState = await loadAppState();
  $('storageWarning').hidden = !getStorageBackendName().startsWith('Memoria');
  applyTheme(appState.globalTheme || 'oscuro', acentoValido(appState.globalAccent), appState.globalFontSize || 16);

  authCtrl = initAuthController({
    getAppState: () => appState,
    saveState,
    wipeAll: async () => {
      await wipeAppState();
      appState = createEmptyAppState();
    },
    onUnlock: unlock
  });

  vaultCtrl = initVaultController({
    getSession: () => session,
    persistSession,
    askConfirm,
    onExportBackup: exportBackup,
    onOpenSection: (vista) => nav.abrir({ pantalla: 'vaultView', vista }),
    onOpenHome: openHome
  });

  csvCtrl = initCsvImport({
    getSession: () => session,
    persistSession,
    onImported: () => vaultCtrl.render()
  });

  settingsCtrl = initSettingsController({
    getAppState: () => appState,
    getSession: () => session,
    saveState,
    persistSession,
    onLockVault: (msg) => lockVault(msg),
    onAddAnotherProfile: () => {
      showScreen(null);
      authCtrl.openAddProfile({
        alVolver: volverDeAgregar,
        alCrear: (nuevo) => {
          volverDeAgregar(true);
          showToast(`Listo: agregaste a ${nuevo.displayName}. Tú sigues en tu sesión.`);
        }
      });
    },
    onDeleteCurrentProfile: async () => {
      if (!session) return;
      const targetId = session.profile.id;
      appState.profiles = appState.profiles.filter((p) => p.id !== targetId);
      await saveState();
      endSession();
      if (appState.profiles.length === 0) {
        authCtrl.open();
      } else {
        authCtrl.open('entrar', 'Cuenta eliminada de este navegador.');
      }
      showToast('Perfil eliminado localmente.');
    },
    onSwitchProfile: (profileId) => {
      authCtrl.selectProfile(profileId);
      lockVault('Introduce la contraseña maestra del perfil seleccionado.');
    },
    onExportBackup: exportBackup,
    onOpenPanel: openSettings,
    onTriggerImport: triggerImport,
    askConfirm
  });

  helpCtrl = initHelp({
    onGo: goFromHelp,
    hayAcceso: () => Boolean(deferredPwaPrompt),
    crearAcceso: () => {
      const aviso = deferredPwaPrompt;
      deferredPwaPrompt = null;
      aviso?.prompt();
    }
  });

  $('authView').addEventListener('input', () => {
    portadaTocada = true;
  });
  setupImportHandlers();
  setupPwa();

  $('btnVaultLock').addEventListener('click', () => {
    lockVault('Bóveda bloqueada.');
    playLockAnimation();
  });
  $('btnTopSettings').addEventListener('click', () => openSettings(esCelular() ? undefined : 'sec-perfil'));
  $('lockFx').addEventListener('animationend', (e) => {
    if (e.target === $('lockFx')) $('lockFx').hidden = true;
  });
  $('btnBackFromSettings').addEventListener('click', closeSettings);

  $('btnConfirmOk').addEventListener('click', () => closeConfirm(true));
  $('btnConfirmCancel').addEventListener('click', () => closeConfirm(false));
  onBackdropClick($('confirmModal'), () => closeConfirm(false));
  $('btnExportOk').addEventListener('click', () =>
    closeExport({ conPista: document.querySelector('input[name="exportHint"]:checked').value === 'si' })
  );
  ['btnCloseExport', 'btnCancelExport'].forEach((id) => $(id).addEventListener('click', () => closeExport()));
  onBackdropClick($('exportModal'), () => closeExport());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTopModal();
  });

  ['click', 'keydown', 'pointerdown', 'scroll'].forEach((evt) => {
    document.addEventListener(evt, resetIdleTimer, { passive: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session && session.settings.hideOnBlur !== false) {
      vaultCtrl.hideRevealed();
      csvCtrl.hideRevealed();
    }
  });

  authCtrl.open();
}

init();
