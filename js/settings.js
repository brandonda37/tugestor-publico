// Controlador de "Ajustes de la cuenta" (.ui.aju) y barra flotante de cambios
import {
  $,
  ACCENT_PRESETS,
  DEFAULT_ACCENT,
  acentoValido,
  AVATARS,
  AVATAR_NAMES,
  MAX_ATTEMPTS,
  MODE_LABELS,
  alEnviar,
  revisarForm,
  applyTheme,
  temaValido,
  crear,
  showToast,
  avatarValido,
  modoDe
} from './utils.js';
import { createNewKeyBundle, decryptEnvelope } from './crypto.js';
import { getStorageBackendName } from './storage.js';
import { fotoValida, initPhotoEditor } from './foto.js';

export function initSettingsController({
  getAppState,
  getSession,
  saveState,
  persistSession,
  onLockVault,
  onAddAnotherProfile,
  onDeleteCurrentProfile,
  onSwitchProfile,
  onExportBackup,
  onOpenPanel,
  onTriggerImport,
  askConfirm
}) {
  const form = $('settingsForm');
  const barra = $('unsavedBar');
  const navLinks = [...document.querySelectorAll('#appView nav .nav-links a')];
  const secciones = navLinks.map((a) => document.querySelector(a.getAttribute('href')));
  let selectedAvatar = avatarValido();
  let selectedPhoto = ''; // foto propia (data:), vacía si no hay
  let usePhoto = false; // false = se muestra el avatar
  let selectedAccent = DEFAULT_ACCENT;
  let savedSnapshot = '';

  function readFormValues() {
    const temaChecked = form.querySelector('input[name="tema"]:checked');
    return {
      nombre: $('setNombre').value.trim(),
      email: $('setEmail').value.trim(),
      bio: $('setBio').value,
      avatar: selectedAvatar,
      foto: selectedPhoto,
      usarFoto: usePhoto,
      autoLock: $('setAutoLock').checked,
      hideOnBlur: $('setHideOnBlur').checked,
      backupReminder: $('setBackupReminder').checked,
      hint: $('setHint').value.trim(),
      tema: temaChecked ? temaChecked.value : 'oscuro',
      accent: selectedAccent,
      texto: Number($('setTextSize').value)
    };
  }

  function applyFormValues(v) {
    $('setNombre').value = v.nombre || '';
    $('setEmail').value = v.email || '';
    $('setBio').value = v.bio || '';
    selectedAvatar = avatarValido(v.avatar);
    selectedPhoto = v.foto || '';
    usePhoto = Boolean(v.usarFoto && selectedPhoto);
    $('setAutoLock').checked = v.autoLock !== false;
    $('setHideOnBlur').checked = v.hideOnBlur !== false;
    $('setBackupReminder').checked = v.backupReminder !== false;
    $('setHint').value = v.hint || '';
    const radio = form.querySelector(`input[name="tema"][value="${temaValido(v.tema)}"]`);
    if (radio) radio.checked = true;
    selectedAccent = acentoValido(v.accent);
    $('setTextSize').value = String(v.texto || 16);
    renderAvatarSwatches();
    renderAccentSwatches();
    refreshVisuals();
  }

  function refreshVisuals() {
    const vals = readFormValues();
    $('profileDisplayName').textContent = vals.nombre || 'Sin nombre';
    pintarCara($('profileAvatarPreview'), vals.avatar, vals.usarFoto && vals.foto);
    $('btnPhotoUpload').textContent = vals.foto ? 'Cambiar foto' : 'Subir mi foto';
    $('btnPhotoRemove').hidden = !vals.foto;
    $('setBioLeft').textContent = `Quedan ${160 - vals.bio.length} letras`;
    $('textPreviewLabel').style.fontSize = `${vals.texto}px`;

    applyTheme(vals.tema, vals.accent, vals.texto);

    const dirty = JSON.stringify(vals) !== savedSnapshot;
    if (dirty) barra.removeAttribute('inert');
    else barra.setAttribute('inert', '');
  }

  // La foto va dentro del bloque cifrado: antes de entrar solo se ve el avatar.
  function pintarCara(el, avatar, foto) {
    el.className = `arte ${avatarValido(avatar)}`;
    el.replaceChildren(...(foto ? [crear('img', { class: 'arte-foto', src: foto, alt: '' })] : []));
  }

  const fotoDe = (session) => {
    const { photo, usePhoto: usar } = session.settings;
    return usar && fotoValida(photo) ? photo : '';
  };

  function renderAvatarSwatches() {
    const wrap = $('settingsAvatarChoices');
    wrap.textContent = '';
    if (selectedPhoto) {
      wrap.appendChild(
        crear(
          'button',
          {
            type: 'button',
            class: `avatar-swatch${usePhoto ? ' is-active' : ''}`,
            role: 'radio',
            'aria-checked': usePhoto ? 'true' : 'false',
            'aria-label': 'Mi foto',
            title: 'Mi foto',
            onclick: () => {
              usePhoto = true;
              renderAvatarSwatches();
              refreshVisuals();
            }
          },
          crear('img', { class: 'arte-foto', src: selectedPhoto, alt: '' })
        )
      );
    }
    AVATARS.forEach((av) => {
      const activo = !usePhoto && av === selectedAvatar;
      const btn = crear(
        'button',
        {
          type: 'button',
          class: `avatar-swatch${activo ? ' is-active' : ''}`,
          role: 'radio',
          'aria-checked': activo ? 'true' : 'false',
          'aria-label': AVATAR_NAMES[av],
          title: AVATAR_NAMES[av],
          onclick: () => {
            selectedAvatar = av;
            usePhoto = false;
            renderAvatarSwatches();
            refreshVisuals();
          }
        },
        crear('span', { class: `arte ${av}`, 'aria-hidden': 'true' })
      );
      wrap.appendChild(btn);
    });
  }

  function renderAccentSwatches() {
    const wrap = $('accentSwatches');
    wrap.textContent = '';
    ACCENT_PRESETS.forEach((preset) => {
      const btn = crear('button', {
        type: 'button',
        class: `accent-swatch${preset.value.toLowerCase() === selectedAccent.toLowerCase() ? ' is-active' : ''}`,
        role: 'radio',
        title: preset.name,
        'aria-label': preset.name,
        'aria-checked': preset.value.toLowerCase() === selectedAccent.toLowerCase() ? 'true' : 'false',
        onclick: () => {
          selectedAccent = preset.value;
          renderAccentSwatches();
          refreshVisuals();
        }
      });
      btn.style.background = preset.value; // vía CSSOM: compatible con la CSP estricta
      wrap.appendChild(btn);
    });
  }

  function isDirty() {
    return Boolean(getSession()) && JSON.stringify(readFormValues()) !== savedSnapshot;
  }

  // true = se puede continuar (no había cambios o la persona aceptó perderlos)
  async function confirmLeave() {
    if (!isDirty()) return true;
    return askConfirm(
      'Cambios sin guardar',
      'Tienes ajustes sin guardar. Si continúas, se perderán.',
      { okLabel: 'Continuar sin guardar' }
    );
  }

  function clearPasswordFields() {
    ['cpCurrent', 'cpNew', 'cpConfirm'].forEach((id) => {
      $(id).value = '';
    });
    $('cpError').textContent = '';
    revisarNueva();
  }

  // Palomitas en vivo mientras se escribe la contraseña nueva
  function revisarNueva() {
    const nueva = $('cpNew').value;
    $('cpLargo').classList.toggle('es-falta', !nueva);
    $('cpIgual').classList.toggle('es-falta', !nueva || nueva !== $('cpConfirm').value);
  }

  // Muestra un solo tema de ajustes a la vez. Sin tema: en el celular se ve solo el menú.
  function showPanel(panel) {
    const id = panel || 'sec-perfil';
    $('appView').dataset.vista = panel ? 'panel' : 'menu';
    secciones.forEach((sec) => {
      sec.hidden = sec.id !== id;
    });
    navLinks.forEach((a) => {
      if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  // Al salir de Ajustes no deben quedar cambios a medias.
  async function leave() {
    if (!(await confirmLeave())) return false;
    if (getSession() && isDirty()) applyFormValues(JSON.parse(savedSnapshot));
    return true;
  }

  // Marca el modo de este usuario y cuenta qué verá al entrar.
  function renderMode() {
    const appState = getAppState();
    const { profile } = getSession();
    const modo = modoDe(appState, profile);
    const solo = appState.profiles.length < 2;
    document.querySelector(`input[name="appMode"][value="${modo}"]`).checked = true;
    $('navModeLabel').textContent = MODE_LABELS[modo];
    $('btnAddAnotherProfile').textContent = modo === 'espacios' ? '+ Agregar espacio' : '+ Agregar usuario';
    $('modeNombre').textContent = profile.displayName || profile.username;
    $('modeEffect').textContent = {
      solo: 'Al entrar, tu usuario ya estará escrito. Solo pones tu contraseña.',
      multi: solo
        ? 'Por ahora solo estás tú. Al agregar a otra persona, la portada saldrá vacía para que cada quien escriba su correo.'
        : 'Al entrar, la portada saldrá vacía: cada quien escribe su correo y su contraseña.',
      espacios: solo
        ? 'Te falta otro espacio. Toca "Agregar espacio" y en la portada podrás elegir entre los dos.'
        : 'Al entrar, tocas el espacio que quieres abrir y pones su contraseña.'
    }[modo];
  }

  function renderProfilesSection() {
    const appState = getAppState();
    const session = getSession();
    if (!session) return;

    renderMode();

    const list = $('profilesList');
    list.textContent = '';
    appState.profiles.forEach((p) => {
      const isCurrent = p.id === session.profile.id;
      const attempts = typeof p.attemptsLeft === 'number' ? p.attemptsLeft : MAX_ATTEMPTS;
      const card = crear(
        'div',
        { class: 'pm-card' },
        crear(
          'div',
          { class: 'pm-left' },
          crear(
            'span',
            { class: `arte ${avatarValido(p.avatar)}`, 'aria-hidden': 'true' },
            isCurrent && fotoDe(session) ? crear('img', { class: 'arte-foto', src: fotoDe(session), alt: '' }) : null
          ),
          crear(
            'div',
            { class: 'pm-info' },
            crear('strong', {}, `${p.displayName || p.username}`),
            crear(
              'span',
              { class: 'ui-nota' },
              `${p.username}${attempts < MAX_ATTEMPTS ? ` · Le quedan ${attempts} intentos` : ''}`
            )
          )
        ),
        crear(
          'div',
          { class: 'pm-right' },
          isCurrent
            ? crear('span', { class: 'status-pill is-ok' }, 'Eres tú')
            : crear(
                'button',
                {
                  type: 'button',
                  class: 'ui-boton ui-borde',
                  onclick: async () => {
                    if (await confirmLeave()) onSwitchProfile(p.id);
                  }
                },
                'Cambiar a este'
              ),
          !isCurrent
            ? crear(
                'button',
                {
                  type: 'button',
                  class: 'ui-boton ui-borde',
                  onclick: async () => {
                    const ok = await askConfirm(
                      'Eliminar perfil',
                      `¿Borrar "${p.displayName || p.username}" de este navegador? No se podrá recuperar sin respaldo.`
                    );
                    if (!ok) return;
                    appState.profiles = appState.profiles.filter((x) => x.id !== p.id);
                    await saveState();
                    renderProfilesSection();
                    showToast('Perfil eliminado.');
                  }
                },
                'Borrar'
              )
            : null
        )
      );
      list.appendChild(card);
    });
  }

  function hydrate() {
    const appState = getAppState();
    const session = getSession();
    if (!session) return;

    pintarCara($('navAvatar'), session.profile.avatar, fotoDe(session));
    $('navUserName').textContent = session.profile.displayName || session.profile.username;
    $('profileUserTag').textContent = `Entras como ${session.profile.username}`;
    $('storageBackendInfo').textContent = `Guardado en: ${getStorageBackendName()}. No usa cookies.`;

    const initVals = {
      nombre: session.profile.displayName || session.profile.username,
      email: session.settings.email || session.profile.email || '',
      bio: session.settings.bio || '',
      avatar: avatarValido(session.profile.avatar),
      foto: fotoValida(session.settings.photo) ? session.settings.photo : '',
      usarFoto: Boolean(session.settings.usePhoto),
      autoLock: session.settings.autoLock !== false,
      hideOnBlur: session.settings.hideOnBlur !== false,
      backupReminder: session.settings.backupReminder !== false,
      hint: session.profile.hint || '',
      tema: temaValido(session.settings.theme || appState.globalTheme),
      accent: acentoValido(session.settings.accent || appState.globalAccent),
      texto: Number(session.settings.fontSize || appState.globalFontSize || 16)
    };
    applyFormValues(initVals);
    savedSnapshot = JSON.stringify(readFormValues());
    refreshVisuals();

    clearPasswordFields();
    $('closeAccountInput').value = '';
    $('btnCloseAccount').disabled = true;
    $('closeAccountStatus').textContent = '';

    renderProfilesSection();
    showPanel();
  }

  const photoEditor = initPhotoEditor({
    onReady: (foto) => {
      selectedPhoto = foto;
      usePhoto = true;
      renderAvatarSwatches();
      refreshVisuals();
    }
  });

  function bindEvents() {
    ['btnPhotoPick', 'btnPhotoUpload'].forEach((id) => $(id).addEventListener('click', photoEditor.elegir));
    $('btnPhotoRemove').addEventListener('click', () => {
      selectedPhoto = '';
      usePhoto = false;
      renderAvatarSwatches();
      refreshVisuals();
    });
    form.addEventListener('input', refreshVisuals);
    form.addEventListener('change', refreshVisuals);

    $('btnDiscardSettings').addEventListener('click', () => {
      if (!savedSnapshot) return;
      applyFormValues(JSON.parse(savedSnapshot));
      showToast('Cambios descartados.');
    });

    alEnviar(form, async () => {
      // Los campos de Perfil pueden estar ocultos en otro panel: se validan igual.
      if (!$('setNombre').validity.valid || !$('setEmail').validity.valid) {
        onOpenPanel('sec-perfil');
        revisarForm(form);
        return;
      }
      const vals = readFormValues();
      const session = getSession();
      const appState = getAppState();
      if (!session) return;

      session.profile.displayName = vals.nombre || session.profile.username;
      session.profile.email = vals.email;
      session.profile.avatar = vals.avatar;
      session.profile.hint = vals.hint;

      session.settings = {
        ...session.settings,
        email: vals.email,
        bio: vals.bio,
        photo: vals.foto,
        usePhoto: vals.usarFoto,
        autoLock: vals.autoLock,
        hideOnBlur: vals.hideOnBlur,
        backupReminder: vals.backupReminder,
        theme: vals.tema,
        accent: vals.accent,
        fontSize: vals.texto
      };

      appState.globalTheme = vals.tema;
      appState.globalAccent = vals.accent;
      appState.globalFontSize = vals.texto;

      await persistSession();
      savedSnapshot = JSON.stringify(vals);
      pintarCara($('navAvatar'), vals.avatar, fotoDe(session));
      $('navUserName').textContent = session.profile.displayName;
      refreshVisuals();
      renderProfilesSection();
      $('settingsLiveStatus').textContent = 'Cambios guardados';
      showToast('Cambios guardados.');
    });

    ['cpNew', 'cpConfirm'].forEach((id) => $(id).addEventListener('input', revisarNueva));
    $('btnChangeMasterPw').addEventListener('click', async () => {
      const current = $('cpCurrent').value;
      const next = $('cpNew').value;
      const confirmPw = $('cpConfirm').value;
      const err = $('cpError');
      err.textContent = '';

      if (!current || !next || !confirmPw) {
        err.textContent = 'Completa los tres campos para cambiar la contraseña.';
        return;
      }
      if (next !== confirmPw) {
        err.textContent = 'La nueva contraseña y su confirmación no coinciden.';
        return;
      }

      const session = getSession();
      const btn = $('btnChangeMasterPw');
      btn.disabled = true;
      btn.textContent = 'Cambiando...';
      try {
        await decryptEnvelope(session.profile.encryptedVault, current);
        const newBundle = await createNewKeyBundle(next);
        session.cryptoKey = newBundle.cryptoKey;
        session.saltBytes = newBundle.saltBytes;
        session.iterations = newBundle.iterations;
        await persistSession();
        clearPasswordFields();
        showToast('Contraseña cambiada. Descarga una copia nueva.');
      } catch {
        err.textContent = 'La contraseña actual no es correcta.';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Cambiar contraseña';
      }
    });

    document.querySelectorAll('input[name="appMode"]').forEach((radio) => {
      radio.addEventListener('change', async () => {
        if (!radio.checked) return;
        const session = getSession();
        if (!session) return;
        session.profile.mode = radio.value;
        renderMode();
        const guardado = await saveState();
        showToast(guardado ? `Guardado para ti: ${MODE_LABELS[radio.value]}.` : 'No se pudo guardar el cambio.');
      });
    });

    $('btnAddAnotherProfile').addEventListener('click', async () => {
      if (await confirmLeave()) onAddAnotherProfile();
    });
    ['btnLockVault', 'btnExitLock'].forEach((id) =>
      $(id).addEventListener('click', async () => {
        if (await confirmLeave()) onLockVault('Bóveda bloqueada.');
      })
    );
    $('btnBackupBeforeClose').addEventListener('click', () => onExportBackup());
    $('btnExportBackup').addEventListener('click', () => onExportBackup());

    document.querySelectorAll('#sec-respaldos [data-import-trigger]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (await confirmLeave()) onTriggerImport();
      });
    });

    $('closeAccountInput').addEventListener('input', (e) => {
      $('btnCloseAccount').disabled = e.target.value.trim().toLowerCase() !== 'eliminar';
    });

    $('btnCloseAccount').addEventListener('click', async () => {
      if ($('closeAccountInput').value.trim().toLowerCase() !== 'eliminar') return;
      await onDeleteCurrentProfile();
    });

    navLinks.forEach((enlace) => {
      enlace.addEventListener('click', (ev) => {
        ev.preventDefault();
        onOpenPanel(enlace.hash.slice(1));
      });
    });
  }

  bindEvents();

  return {
    hydrate,
    showPanel,
    isDirty,
    leave,
    renderProfilesSection,
    closePhoto: photoEditor.cerrar,
    photoOpen: photoEditor.abierto,
    clearSensitiveUI() {
      clearPasswordFields();
      // Ni la foto ni su copia quedan en la página al bloquear
      photoEditor.cerrar();
      savedSnapshot = '';
      selectedPhoto = '';
      usePhoto = false;
      document.querySelectorAll('#appView .arte-foto').forEach((img) => img.remove());
    }
  };
}
