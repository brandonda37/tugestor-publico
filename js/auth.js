// Controlador de "Acceso todo en uno" (.ui.acc)
import {
  $,
  LOCKOUT_MS,
  MAX_ATTEMPTS,
  alEnviar,
  crear,
  makeId,
  acentoValido,
  measurePasswordStrength,
  normalizeCategories,
  normalizeUsername,
  revisarCampo,
  showToast,
  avatarValido,
  modoDe
} from './utils.js';
import { crearCandado } from './candado.js';
import { createNewKeyBundle, decryptEnvelope, encryptPayload } from './crypto.js';

export function initAuthController({ getAppState, saveState, wipeAll, onUnlock }) {
  const authView = $('authView');
  const carta = authView.querySelector('.acc-carta');
  const caja = authView.querySelector('.acc-caja');
  const vistas = [...authView.querySelectorAll('[data-vista]')];
  const cambioBtn = authView.querySelector('[data-cambio]');
  const footer = $('authFooter');
  const candado = crearCandado(authView.querySelector('.acc-candado'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentView = 'entrar';
  let selectedProfileId = null;
  let pedidoId = null; // usuario elegido en Ajustes con "Cambiar a este"
  let lockTimer = null;
  let agregando = null; // { alVolver, alCrear } mientras se agrega un usuario con la sesión abierta

  function syncCardHeight() {
    if (!caja || authView.hidden) return;
    requestAnimationFrame(() => {
      const h = caja.offsetHeight;
      if (h > 40) {
        carta.style.height = `${h + 2}px`;
      }
    });
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncCardHeight).observe(caja);
  }
  window.addEventListener('resize', syncCardHeight);

  function clearLockTimer() {
    clearInterval(lockTimer);
    lockTimer = null;
  }

  function showNotice(text, isError = false) {
    const el = $('authNotice');
    if (!text) {
      el.hidden = true;
      $('authNoticeText').textContent = '';
      el.classList.remove('is-error');
      return;
    }
    $('authNoticeText').textContent = text;
    el.classList.toggle('is-error', isError);
    el.hidden = false;
    syncCardHeight();
  }

  function findProfileByInput(raw) {
    const q = normalizeUsername(raw);
    const profiles = getAppState().profiles;
    if (!q) return null;
    return (
      profiles.find((p) => p.username === q) ||
      profiles.find((p) => normalizeUsername(p.email) === q) ||
      null
    );
  }

  function releaseIfExpired(profile) {
    if (!profile?.lockedUntil || profile.lockedUntil > Date.now()) return false;
    profile.lockedUntil = null;
    profile.attemptsLeft = MAX_ATTEMPTS;
    return true;
  }

  // Aviso en vivo en la vista "entrar" cuando el perfil elegido sigue bloqueado.
  function watchLockNotice(profile) {
    clearLockTimer();
    if (releaseIfExpired(profile)) {
      saveState();
      renderAttemptsBox(profile);
    }
    if (!profile?.lockedUntil) return false;
    const name = profile.displayName || profile.username;
    const tick = () => {
      if (releaseIfExpired(profile)) {
        clearLockTimer();
        saveState();
        renderAttemptsBox(profile);
        showNotice(`Bloqueo finalizado para "${name}". Tienes ${MAX_ATTEMPTS} intentos nuevos.`);
        return;
      }
      const secs = Math.ceil((profile.lockedUntil - Date.now()) / 1000);
      showNotice(`"${name}" está bloqueado. Podrás intentar de nuevo en ${secs} s.`, true);
    };
    tick();
    lockTimer = setInterval(tick, 500);
    return true;
  }

  function renderAttemptsBox(profile) {
    const box = $('attemptsBox');
    const left = typeof profile?.attemptsLeft === 'number' ? profile.attemptsLeft : MAX_ATTEMPTS;
    if (left >= MAX_ATTEMPTS) {
      box.hidden = true; // solo aparece después de un fallo
      return;
    }
    box.hidden = false;
    box.classList.toggle('is-danger', left <= 3);
    $('attemptsText').textContent =
      left === 1 ? 'Último intento disponible' : `${left} intentos disponibles`;
    $('attemptsRatio').textContent = `${left}/${MAX_ATTEMPTS}`;
    const dots = $('attemptsDots');
    dots.textContent = '';
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      dots.appendChild(crear('i', { class: i < left ? '' : 'is-used' }));
    }
  }

  // La portada se comporta como eligió el último usuario que entró (Ajustes → Usuarios).
  const ultimoUsuario = () => {
    const { profiles, lastProfileId } = getAppState();
    return profiles.find((p) => p.id === lastProfileId) || (profiles.length === 1 ? profiles[0] : null);
  };
  const modoPortada = () => modoDe(getAppState(), ultimoUsuario());

  // Solo yo y Varios espacios recuerdan al último usuario; Varias personas deja el campo vacío.
  function prepararUsuario() {
    const { profiles } = getAppState();
    const enBlanco = modoPortada() === 'multi' && profiles.length > 1;
    const elegido = profiles.find((p) => p.id === pedidoId) || (enBlanco ? null : ultimoUsuario());
    pedidoId = null;
    selectedProfileId = elegido?.id ?? null;
    $('loginUserInput').value = elegido?.username ?? '';
  }

  // Prepara la vista "entrar": rellena el usuario elegido y, en modo espacios, los muestra.
  function renderProfileChips() {
    const { profiles } = getAppState();
    const wrap = $('profilePickerWrap');
    const list = $('profilePickerList');
    list.textContent = '';

    if (profiles.length === 1) selectedProfileId = profiles[0].id;
    const chosen = profiles.find((p) => p.id === selectedProfileId) || null;
    if (!chosen) selectedProfileId = null;
    if (chosen && findProfileByInput($('loginUserInput').value) !== chosen) {
      $('loginUserInput').value = chosen.username;
    }
    renderAttemptsBox(chosen);

    wrap.hidden = modoPortada() !== 'espacios' || profiles.length < 2;
    if (wrap.hidden) return;
    profiles.forEach((p) => {
      list.appendChild(
        crear(
          'button',
          {
            type: 'button',
            class: `profile-chip${p === chosen ? ' is-active' : ''}`,
            onclick: () => {
              selectedProfileId = p.id;
              $('loginPassInput').value = '';
              showNotice('');
              renderProfileChips();
              watchLockNotice(p);
              $('loginPassInput').focus();
            }
          },
          crear('span', { class: `arte ${avatarValido(p.avatar)}`, 'aria-hidden': 'true' }),
          crear('span', {}, p.displayName || p.username)
        )
      );
    });
  }

  function startLockCountdown(profile) {
    clearLockTimer();
    const hintBox = $('lockedHintBox');
    // La pista nunca se muestra aquí: solo en "Consultar pista", escribiendo el usuario.
    hintBox.textContent = '';
    hintBox.hidden = true;
    $('lockedMessage').textContent =
      `Se agotaron los ${MAX_ATTEMPTS} intentos para "${profile.displayName || profile.username}". Espera antes de volver a probar.`;

    const tick = async () => {
      const now = Date.now();
      const remainingMs = (profile.lockedUntil || 0) - now;
      if (remainingMs <= 0) {
        clearLockTimer();
        profile.lockedUntil = null;
        profile.attemptsLeft = MAX_ATTEMPTS;
        await saveState();
        showView('entrar', `Bloqueo finalizado para "${profile.username}". Tienes ${MAX_ATTEMPTS} intentos nuevos.`);
        return;
      }
      $('lockCountdownNumber').textContent = String(Math.ceil(remainingMs / 1000));
    };

    tick();
    lockTimer = setInterval(tick, 500);
  }

  function showView(nombre, notice = '', isError = false) {
    clearLockTimer();
    const previousView = currentView;
    currentView = nombre;
    authView.dataset.pantalla = nombre;
    if (!calm.matches) candado.preparar();
    hidePasswords();
    vistas.forEach((v) => {
      v.hidden = v.dataset.vista !== nombre;
    });

    const creando = nombre === 'crear';
    const showFooter = nombre === 'entrar' || (creando && !agregando);
    $('btnCreateBack').hidden = !agregando;
    footer.hidden = !showFooter;
    if (showFooter) {
      authView.querySelectorAll('[data-si]').forEach((t) => {
        t.hidden = (t.dataset.si === 'crear') !== creando;
      });
      cambioBtn.textContent = creando
        ? 'Entrar'
        : modoPortada() === 'espacios'
          ? 'Crear un espacio'
          : 'Crear una cuenta';
    }

    if (nombre === 'entrar') {
      $('loginHeading').textContent = getAppState().profiles.length ? 'Hola de nuevo' : 'Hola';
      renderProfileChips();
      showNotice(notice, isError);
      watchLockNotice(getAppState().profiles.find((p) => p.id === selectedProfileId));
      $('loginPassInput').value = '';
    } else if (nombre === 'crear') {
      const mode = modoPortada();
      $('createHeading').textContent = agregando
        ? mode === 'espacios' ? 'Agregar espacio' : 'Agregar usuario'
        : mode === 'espacios' ? 'Crear espacio' : 'Crear cuenta';
      $('createNameLabel').textContent = mode === 'espacios' ? 'Nombre del espacio' : 'Nombre';
      $('createUserLabel').textContent =
        mode === 'espacios' ? 'Identificador corto (ej. trabajo)' : 'Correo';
      $('createUserInput').type = mode === 'espacios' ? 'text' : 'email';
      $('createPassInput').value = '';
      $('createConfirmInput').value = '';
      updateCreateStrength();
    } else if (nombre === 'recuperar') {
      $('btnOpenResetAll').hidden = getAppState().profiles.length === 0;
      $('recoverResult').hidden = true;
      $('recoverResult').textContent = '';
      $('recoverUserInput').value = previousView === 'bloqueado' ? '' : $('loginUserInput').value || '';
    } else if (nombre === 'borrar-todo') {
      $('resetAllConfirmInput').value = '';
      $('btnResetAllConfirm').disabled = true;
    }

    syncCardHeight();
    const target = vistas.find((v) => !v.hidden);
    const focusEl =
      nombre === 'entrar' && $('loginUserInput').value
        ? $('loginPassInput')
        : target?.querySelector('input:not([hidden])') || target?.querySelector('h1');
    if (focusEl) {
      setTimeout(() => focusEl.focus({ preventScroll: true }), 60);
    }
  }

  function limpiarCrear() {
    ['createNameInput', 'createUserInput', 'createPassInput', 'createConfirmInput', 'createHintInput'].forEach((id) => {
      $(id).value = '';
      $(id).removeAttribute('aria-invalid');
    });
    authView.querySelectorAll('[data-vista="crear"] .ui-error').forEach((e) => {
      e.textContent = '';
    });
  }

  function updateCreateStrength() {
    const res = measurePasswordStrength($('createPassInput').value);
    const fill = $('createStrengthFill');
    fill.style.width = `${res.pct}%`;
    fill.style.background = res.color;
    $('createStrengthText').textContent =
      $('createPassInput').value.length > 0
        ? `Fortaleza: ${res.label}. No se guarda en ningún lado.`
        : 'Elige la que quieras. Si la olvidas, no se puede recuperar.';
  }

  function setPasswordVisible(btn, visible) {
    $(btn.dataset.togglePw).type = visible ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(visible));
    btn.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
  }

  // Al cambiar de vista o entrar, las contraseñas vuelven a quedar ocultas.
  function hidePasswords() {
    authView.querySelectorAll('[data-toggle-pw]').forEach((btn) => setPasswordVisible(btn, false));
  }

  // El candado se abre antes de mostrar la bóveda. Mientras tanto no se puede tocar nada,
  // pero un clic o una tecla se salta la animación.
  async function openLock() {
    if (calm.matches || !candado.visible()) return;
    let saltar = false;
    const alSaltar = (e) => {
      if (!e.repeat) saltar = true;
    };
    authView.inert = true;
    document.addEventListener('pointerdown', alSaltar);
    document.addEventListener('keydown', alSaltar);
    try {
      await candado.abrir(() => saltar);
      authView.classList.add('is-leaving');
      await new Promise((listo) => setTimeout(listo, saltar ? 80 : 200));
    } finally {
      document.removeEventListener('pointerdown', alSaltar);
      document.removeEventListener('keydown', alSaltar);
    }
  }

  function resetLock() {
    authView.inert = false;
    authView.classList.remove('is-leaving');
  }

  function setBusy(btn, texto) {
    btn.disabled = texto !== null;
    btn.classList.toggle('is-busy', texto !== null);
    if (texto !== null) btn.textContent = texto;
  }

  // Profundidad: el candado y los íconos siguen un poco al puntero.
  function bindParallax() {
    authView.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || calm.matches) return;
      authView.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      authView.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
      // Luz del borde de la tarjeta, siguiendo al mouse
      const box = carta.getBoundingClientRect();
      carta.style.setProperty('--lx', `${Math.round(e.clientX - box.left)}px`);
      carta.style.setProperty('--ly', `${Math.round(e.clientY - box.top)}px`);
    });
  }

  function bindEvents() {
    bindParallax();
    authView.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = $(btn.dataset.togglePw);
        if (!inp) return;
        setPasswordVisible(btn, inp.type === 'password');
      });
    });

    authView.querySelectorAll('[data-ir]').forEach((btn) => {
      btn.addEventListener('click', () => showView(btn.dataset.ir));
    });
    $('btnCreateBack').addEventListener('click', () => agregando?.alVolver());
    cambioBtn.addEventListener('click', () => showView(currentView === 'crear' ? 'entrar' : 'crear'));

    $('createPassInput').addEventListener('input', updateCreateStrength);

    $('loginUserInput').addEventListener('input', () => {
      const p = findProfileByInput($('loginUserInput').value);
      if (p) {
        selectedProfileId = p.id;
        renderAttemptsBox(p);
      } else {
        selectedProfileId = null;
        renderAttemptsBox(null);
      }
      showNotice('');
      watchLockNotice(p);
      syncCardHeight();
    });

    const loginForm = authView.querySelector('[data-vista="entrar"]');
    alEnviar(loginForm, async ({ usuario, clave }) => {
      const profile = findProfileByInput(usuario);
      if (!profile) {
        showNotice('No encontramos ese usuario o correo en este navegador.', true);
        return;
      }
      if (profile.lockedUntil && profile.lockedUntil > Date.now()) {
        showView('bloqueado');
        startLockCountdown(profile);
        return;
      }
      releaseIfExpired(profile);
      clearLockTimer();

      const btn = $('btnLoginSubmit');
      setBusy(btn, 'Abriendo tu bóveda');
      showNotice('');

      try {
        const decrypted = await decryptEnvelope(profile.encryptedVault, clave);
        profile.attemptsLeft = MAX_ATTEMPTS;
        profile.lockedUntil = null;
        await saveState();

        const normalizedData = {
          profileSettings: decrypted.data.profileSettings || {},
          categories: normalizeCategories(decrypted.data.categories, decrypted.data.entries),
          entries: decrypted.data.entries,
          lastBackupAt: decrypted.data.lastBackupAt || profile.lastBackupAt || null
        };

        $('loginPassInput').value = '';
        await openLock();
        onUnlock({
          profile,
          data: normalizedData,
          cryptoKey: decrypted.cryptoKey,
          saltBytes: decrypted.saltBytes,
          iterations: decrypted.iterations
        });
      } catch {
        const nextLeft = Math.max(0, (profile.attemptsLeft ?? MAX_ATTEMPTS) - 1);
        profile.attemptsLeft = nextLeft;
        $('loginPassInput').value = '';
        if (!calm.matches) candado.error();
        if (nextLeft <= 0) {
          profile.lockedUntil = Date.now() + LOCKOUT_MS;
          await saveState();
          showView('bloqueado');
          startLockCountdown(profile);
        } else {
          await saveState();
          renderAttemptsBox(profile);
          showNotice(
            `Contraseña incorrecta. Te quedan ${nextLeft} intento${nextLeft === 1 ? '' : 's'}.`,
            true
          );
          $('loginPassInput').focus();
        }
      } finally {
        resetLock();
        setBusy(btn, null);
        btn.textContent = 'Entrar';
      }
    });

    const createForm = authView.querySelector('[data-vista="crear"]');
    alEnviar(createForm, async ({ nombre, usuario, clave, confirmar, pista }) => {
      if (clave !== confirmar) {
        revisarCampo($('createConfirmInput'), 'Las contraseñas no coinciden.');
        $('createConfirmInput').focus();
        return;
      }
      const normalizedUser = normalizeUsername(usuario);
      if (!normalizedUser) {
        revisarCampo($('createUserInput'), 'Escribe un usuario o correo válido.');
        return;
      }
      const state = getAppState();
      if (state.profiles.some((p) => p.username === normalizedUser)) {
        revisarCampo($('createUserInput'), 'Ese usuario o espacio ya existe en este navegador.');
        $('createUserInput').focus();
        return;
      }

      const btn = $('btnCreateSubmit');
      setBusy(btn, 'Creando tu bóveda');
      try {
        const bundle = await createNewKeyBundle(clave);
        const now = new Date().toISOString();
        const isEmail = normalizedUser.includes('@');
        const profileSettings = {
          bio: '',
          email: isEmail ? normalizedUser : '',
          autoLock: true,
          hideOnBlur: true,
          backupReminder: true,
          theme: state.globalTheme || 'oscuro',
          accent: acentoValido(state.globalAccent),
          fontSize: state.globalFontSize || 16
        };
        const payload = {
          profileSettings,
          categories: normalizeCategories([], []),
          entries: [],
          lastBackupAt: null,
          updatedAt: now
        };
        const envelope = await encryptPayload(payload, bundle.cryptoKey, bundle.saltBytes, bundle.iterations);

        const newProfile = {
          id: makeId(),
          username: normalizedUser,
          displayName: String(nombre).trim(),
          email: isEmail ? normalizedUser : '',
          avatar: avatarValido(),
          hint: String(pista || '').trim(),
          attemptsLeft: MAX_ATTEMPTS,
          lockedUntil: null,
          createdAt: now,
          lastBackupAt: null,
          encryptedVault: envelope
        };

        newProfile.mode = modoPortada();
        state.profiles.push(newProfile);
        // Con dos usuarios ya no es "Solo yo". Después cada quien puede cambiarlo.
        if (state.profiles.length > 1) {
          state.profiles.forEach((p) => {
            if (modoDe(state, p) === 'solo') p.mode = 'multi';
          });
        }
        await saveState();
        limpiarCrear();
        if (agregando) {
          agregando.alCrear(newProfile);
          return;
        }
        selectedProfileId = newProfile.id;

        await openLock();
        onUnlock({
          profile: newProfile,
          data: payload,
          cryptoKey: bundle.cryptoKey,
          saltBytes: bundle.saltBytes,
          iterations: bundle.iterations
        });
        showToast('Bóveda cifrada creada.');
      } catch {
        revisarCampo($('createNameInput'), 'No se pudo crear la bóveda en este navegador.');
      } finally {
        resetLock();
        setBusy(btn, null);
        btn.textContent = 'Crear cuenta';
      }
    });

    const recoverForm = authView.querySelector('[data-vista="recuperar"]');
    alEnviar(recoverForm, ({ usuario }) => {
      const box = $('recoverResult');
      const profile = findProfileByInput(usuario);
      box.hidden = false;
      if (profile && profile.hint) {
        box.textContent = `Pista guardada para "${profile.displayName || profile.username}": "${profile.hint}"`;
      } else if (profile && !profile.hint) {
        box.textContent = `El perfil "${profile.displayName || profile.username}" no tiene ninguna pista configurada.`;
      } else {
        box.textContent = 'Si ese usuario o correo existe en este navegador con una pista guardada, aparecería aquí.';
      }
      syncCardHeight();
    });

    $('resetAllConfirmInput').addEventListener('input', (e) => {
      $('btnResetAllConfirm').disabled = e.target.value.trim().toLowerCase() !== 'borrar';
    });

    const resetForm = authView.querySelector('[data-vista="borrar-todo"]');
    alEnviar(resetForm, async () => {
      if ($('resetAllConfirmInput').value.trim().toLowerCase() !== 'borrar') return;
      await wipeAll();
      prepararUsuario();
      showView('entrar');
      showToast('Datos locales eliminados.');
    });
  }

  bindEvents();

  return {
    open(initialView = null, notice = '', isError = false) {
      if (agregando) limpiarCrear();
      agregando = null;
      authView.hidden = false;
      prepararUsuario();
      showView(initialView || 'entrar', notice, isError);
    },
    hide() {
      clearLockTimer();
      candado.soltar();
      if (agregando) limpiarCrear();
      agregando = null;
      authView.hidden = true;
    },
    // Agrega otro usuario sin cerrar la sesión actual
    openAddProfile(acciones) {
      agregando = acciones;
      authView.hidden = false;
      limpiarCrear();
      showView('crear');
    },
    agregando: () => Boolean(agregando),
    // Mientras se guarda el usuario nuevo no se puede regresar
    ocupado: () => $('btnCreateSubmit').disabled,
    selectProfile(id) {
      pedidoId = id;
    }
  };
}
