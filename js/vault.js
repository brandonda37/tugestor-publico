// Controlador de la Bóveda (categorías, buscador, paginación, CRUD, generador seguro)
import {
  $,
  DEFAULT_CATEGORIES,
  auditPasswords,
  crear,
  daysSince,
  formatDateShort,
  generateSecurePassword,
  makeId,
  measurePasswordStrength,
  onBackdropClick,
  revisarCampo,
  safeUrl,
  showToast
} from './utils.js';
import { APARTADOS, dibujoApartado, iconoCuenta, marcaDe, servicioCorreo, tonoApartado, trazo } from './iconos.js';
import { AVISO_DIAS, estadoMembresia, fechaCorta, fechaHoy, sumarMeses, usaMembresia } from './membresias.js';
import { detectarApartado } from './deteccion.js';
import { sugerencias } from './sugerencias.js';

const CLIPBOARD_CLEAR_MS = 30 * 1000;

const FILTROS = {
  favoritas: 'Favoritas',
  debiles: 'Contraseñas débiles',
  repetidas: 'Contraseñas repetidas'
};

const cuentas = (n) => `${n} cuenta${n === 1 ? '' : 's'}`;

const byTitle = (a, b) => (a.title || '').localeCompare(b.title || '', 'es');

async function digest(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).join(',');
}

export function initVaultController({ getSession, persistSession, askConfirm, onExportBackup, onOpenSection, onOpenHome }) {
  let activeCategory = 'Todas';
  let activeFilter = null; // null | 'favoritas' | 'debiles' | 'repetidas'
  let sortMode = 'az';
  let audit = { weak: new Set(), reused: new Set() };
  let clipboardTimer = null;
  let clipboardToken = 0;
  let searchTerm = '';
  let page = 1;
  let pageSize = 6; // se ajusta a las tarjetas que caben en la ventana
  const revealedIds = new Set();
  let volverALogos = null; // función para regresar a elegir el logotipo, si de ahí se llegó
  let autoCategory = null; // apartado por defecto mientras la categoría se elija sola; null = la decide el usuario

  // Antigüedad del último respaldo; `due` indica que conviene hacer uno.
  function backupStatus() {
    const { lastBackupAt, settings } = getSession();
    const days = daysSince(lastBackupAt);
    let text = `Hace ${days} día${days === 1 ? '' : 's'}`;
    if (days === null) text = 'Nunca';
    else if (days === 0) text = 'Hoy';
    return { days, text, due: settings.backupReminder !== false && (days === null || days >= 7) };
  }

  function updateBackupIndicators() {
    const { days, text, due } = backupStatus();
    const date = days ? ` (${formatDateShort(getSession().lastBackupAt)})` : '';
    $('backupDetailTitle').textContent = `Última copia: ${text.toLowerCase()}${date}`;
    $('backupBanner').hidden = !due;
    $('backupDot').hidden = !due;
    $('backupNavNote').textContent = text;
    $('backupNavNote').classList.toggle('is-warn', due);
  }

  function selectView(category, filter = null) {
    activeCategory = category;
    activeFilter = filter;
    page = 1;
    sortMode = !filter && usaMembresia(category) ? 'caducan' : 'az';
    $('vaultSort').value = sortMode;
    revealedIds.clear();
    render();
  }

  function renderHealth() {
    const session = getSession();
    const wrap = $('vaultHealth');
    wrap.textContent = '';
    const { weak, reused } = audit;
    const filtering = activeFilter === 'debiles' || activeFilter === 'repetidas';
    // Solo aparece si hay algo que corregir.
    wrap.hidden = weak.size === 0 && reused.size === 0 && !filtering;
    if (wrap.hidden) return;

    wrap.appendChild(crear('strong', {}, 'Salud de contraseñas'));
    [
      ['debiles', 'Débiles', weak.size],
      ['repetidas', 'Repetidas', reused.size]
    ].forEach(([key, label, count]) => {
      const active = activeFilter === key;
      if (count === 0 && !active) return;
      wrap.appendChild(
        crear(
          'button',
          {
            type: 'button',
            class: `cat-chip${active ? ' is-active' : ''}`,
            'aria-pressed': active ? 'true' : 'false',
            onclick: () => selectView('Todas', active ? null : key)
          },
          crear('span', {}, label),
          crear('span', { class: 'cat-count' }, String(count))
        )
      );
    });
  }

  // Logotipos de algunas cuentas del apartado; primero los servicios reconocidos.
  function miniLogos(entries) {
    if (!entries.length) return null;
    const conocida = (e) => Number(Boolean(marcaDe(e.title, safeUrl(e.url))));
    const shown = [...entries].sort((a, b) => conocida(b) - conocida(a)).slice(0, 3);
    const extra = entries.length - shown.length;
    return crear(
      'span',
      { class: 'apartado-logos', 'aria-hidden': 'true' },
      shown.map((e) => iconoCuenta(e.title, safeUrl(e.url), 'mini-logo')),
      extra > 0 ? crear('span', { class: 'mini-logo mini-mas' }, `+${extra}`) : null
    );
  }

  // Aviso del círculo: membresías caducadas o por caducar; si no hay, el número de cuentas.
  function tileNote(entries) {
    if (!entries.length) return crear('span', { class: 'ui-nota' }, 'Vacío');
    const days = entries.map((e) => estadoMembresia(e)?.dias).filter((d) => typeof d === 'number');
    const expired = days.filter((d) => d < 0).length;
    const soon = days.filter((d) => d >= 0 && d <= AVISO_DIAS).length;
    if (soon) return crear('span', { class: 'ui-nota apartado-aviso' }, `${soon} por caducar`);
    if (expired) return crear('span', { class: 'ui-nota apartado-aviso' }, `${expired} caducada${expired === 1 ? '' : 's'}`);
    return crear('span', { class: 'ui-nota' }, cuentas(entries.length));
  }

  // Pantalla de inicio: un círculo grande por apartado.
  function renderHome() {
    const session = getSession();
    const wrap = $('vaultCategoryList');
    wrap.textContent = '';
    $('homeGreeting').textContent = `Hola, ${session.profile.displayName || session.profile.username}`;

    const tile = (key, name, entries, category, filter) =>
      crear(
        'button',
        {
          type: 'button',
          class: `apartado tono-${tonoApartado(name)}`,
          'data-key': key,
          onclick: () => {
            selectView(category, filter);
            onOpenSection({ category, filter });
          }
        },
        crear(
          'span',
          { class: 'apartado-disco' },
          crear('span', { class: 'apartado-circulo', 'aria-hidden': 'true' }, crear('span', { class: 'apartado-dibujo' }, dibujoApartado(name))),
          miniLogos(entries)
        ),
        crear('span', { class: 'apartado-nombre' }, name),
        tileNote(entries)
      );

    wrap.append(
      tile('Todas', 'Todas', session.entries, 'Todas'),
      tile('Favoritas', 'Favoritas', session.entries.filter((e) => e.favorite), 'Todas', 'favoritas'),
      ...session.categories.map((cat) =>
        tile(`cat:${cat}`, cat, session.entries.filter((e) => e.category === cat), cat)
      ),
      crear(
        'button',
        {
          type: 'button',
          class: 'apartado tono-nuevo',
          'data-key': 'nuevo',
          onclick: () => {
            const form = $('addCategoryForm');
            form.hidden = !form.hidden;
            fitHome();
            if (!form.hidden) $('newCategoryInput').focus();
          }
        },
        crear(
          'span',
          { class: 'apartado-disco' },
          crear('span', { class: 'apartado-circulo', 'aria-hidden': 'true' }, crear('span', { class: 'apartado-dibujo' }, '+'))
        ),
        crear('span', { class: 'apartado-nombre' }, 'Nuevo')
      )
    );
    [...wrap.children].forEach((el, i) => el.style.setProperty('--orden', String(Math.min(i, 12))));
  }

  // Busca el círculo más grande con el que todo el inicio cabe en la ventana, sin scroll.
  function fitHome() {
    const home = $('homeView');
    if (home.hidden) return;
    const wrap = $('vaultCategoryList');
    const fits = () => home.getBoundingClientRect().height <= window.innerHeight + 1;
    for (let size = 148; size >= 44; size -= 4) {
      wrap.style.setProperty('--circulo', `${size}px`);
      home.classList.toggle('es-compacto', size < 84);
      home.classList.toggle('es-mini', size < 56);
      if (fits()) return;
    }
  }

  // Interacción del inicio: luz del color del apartado, inclinación con el ratón y flechas.
  function bindHomeEffects() {
    const home = $('homeView');
    const wrap = $('vaultCategoryList');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    const glow = (tile) => {
      home.classList.toggle('con-brillo', Boolean(tile));
      if (tile) home.style.setProperty('--brillo', getComputedStyle(tile).getPropertyValue('--tono-a'));
    };
    const reset = (tile) => ['--giro-x', '--giro-y'].forEach((p) => tile.style.removeProperty(p));

    wrap.addEventListener('pointerover', (e) => glow(e.target.closest('.apartado')));
    wrap.addEventListener('pointerleave', () => glow(null));
    wrap.addEventListener('focusin', (e) => glow(e.target.closest('.apartado')));
    wrap.addEventListener('focusout', () => glow(null));

    wrap.addEventListener('pointermove', (e) => {
      const tile = e.target.closest('.apartado');
      if (!tile || e.pointerType !== 'mouse' || calm.matches) return;
      const r = tile.querySelector('.apartado-disco').getBoundingClientRect();
      const clamp = (n) => Math.max(-1, Math.min(1, n));
      tile.style.setProperty('--giro-y', `${clamp((e.clientX - r.left) / r.width * 2 - 1) * 16}deg`);
      tile.style.setProperty('--giro-x', `${clamp((e.clientY - r.top) / r.height * 2 - 1) * -16}deg`);
    });
    wrap.addEventListener('pointerout', (e) => {
      const tile = e.target.closest('.apartado');
      if (tile && !tile.contains(e.relatedTarget)) reset(tile);
    });

    wrap.addEventListener('keydown', (e) => {
      const tiles = [...wrap.children];
      const i = tiles.indexOf(document.activeElement);
      if (i < 0) return;
      const top = tiles[0].offsetTop;
      const perRow = tiles.filter((t) => t.offsetTop === top).length;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = i + step;
      if (next >= 0) tiles[Math.min(next, tiles.length - 1)].focus();
    });
  }

  // Título del apartado abierto.
  function renderSectionHeader() {
    const name = activeFilter ? FILTROS[activeFilter] : activeCategory;
    const custom = !activeFilter && !APARTADOS[activeCategory];
    $('vaultHeading').textContent = name;
    $('vaultSubtitle').textContent = custom ? 'Tu apartado' : APARTADOS[name]?.[1] || 'Conviene cambiarlas';
    $('btnDeleteCategory').hidden = !custom;
    const icon = $('vaultIcon');
    icon.className = `vault-icono tono-${tonoApartado(name)}`;
    $('vaultView').className = `ui boveda tono-${tonoApartado(name)}`;
    icon.replaceChildren(dibujoApartado(FILTROS[activeFilter] && !APARTADOS[name] ? 'Todas' : name));
  }

  async function deleteActiveCategory() {
    const session = getSession();
    const cat = activeCategory;
    if (!session || cat === 'Todas' || DEFAULT_CATEGORIES.includes(cat)) return;
    const used = session.entries.filter((e) => e.category === cat).length;
    const ok = await askConfirm(
      'Eliminar apartado',
      used > 0
        ? `"${cat}" tiene ${cuentas(used)}. No se borran: se moverán a "Otros".`
        : `¿Eliminar el apartado "${cat}"?`
    );
    if (!ok || getSession() !== session) return;
    session.entries.forEach((e) => {
      if (e.category === cat) e.category = 'Otros';
    });
    session.categories = session.categories.filter((c) => c !== cat);
    await persistSession();
    if (getSession() !== session) return;
    selectView('Todas');
    onOpenHome();
    showToast('Apartado eliminado.');
  }

  function getFiltered() {
    const session = getSession();
    if (!session) return [];
    const q = searchTerm.trim().toLowerCase();
    return session.entries
      .filter((entry) => {
        if (activeFilter === 'favoritas' && !entry.favorite) return false;
        if (activeFilter === 'debiles' && !audit.weak.has(entry.id)) return false;
        if (activeFilter === 'repetidas' && !audit.reused.has(entry.id)) return false;
        if (activeCategory !== 'Todas' && entry.category !== activeCategory) return false;
        if (!q) return true;
        return [entry.title, entry.url, entry.email, entry.username, entry.category, entry.notes].some(
          (val) => typeof val === 'string' && val.toLowerCase().includes(q)
        );
      })
      .sort(compareEntries);
  }

  function compareEntries(a, b) {
    if (sortMode === 'caducan') {
      const days = (e) => estadoMembresia(e)?.dias ?? Infinity;
      const [da, db] = [days(a), days(b)];
      return da === db ? byTitle(a, b) : da - db;
    }
    if (sortMode === 'recientes') {
      return (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || byTitle(a, b);
    }
    if (sortMode === 'favoritas') {
      return Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) || byTitle(a, b);
    }
    if (sortMode === 'salud') {
      const issues = (e) => Number(audit.weak.has(e.id)) + Number(audit.reused.has(e.id));
      return issues(b) - issues(a) || byTitle(a, b);
    }
    return byTitle(a, b);
  }

  // Solo conserva en memoria la huella de la clave copiada, no la clave.
  async function clearClipboardIfUnchanged(token, expectedDigest) {
    if (token !== clipboardToken) return;
    if (!document.hasFocus()) {
      // El navegador exige foco para leer el portapapeles: se reintenta al volver.
      window.addEventListener('focus', () => clearClipboardIfUnchanged(token, expectedDigest), { once: true });
      return;
    }
    try {
      const current = await navigator.clipboard.readText();
      if (token !== clipboardToken || (await digest(current)) !== expectedDigest) return;
      await navigator.clipboard.writeText('');
      showToast('Portapapeles limpiado.');
    } catch {
      showToast('Este navegador no permite limpiar el portapapeles. Copia otro texto para reemplazar la contraseña.', 6000);
    }
  }

  async function scheduleClipboardClear(text) {
    const token = clipboardToken;
    const expected = await digest(text);
    if (token !== clipboardToken) return;
    clipboardTimer = setTimeout(() => clearClipboardIfUnchanged(token, expected), CLIPBOARD_CLEAR_MS);
    showToast('Contraseña copiada. En 30 s se intentará limpiar el portapapeles.');
  }

  async function copyText(text, btn, sensitive = false) {
    try {
      await navigator.clipboard.writeText(text);
      clearTimeout(clipboardTimer);
      clipboardToken += 1;
      btn.classList.add('is-listo');
      setTimeout(() => btn.classList.remove('is-listo'), 1300);
      if (sensitive) await scheduleClipboardClear(text);
    } catch {
      showToast('No se pudo copiar al portapapeles.');
    }
  }

  // Botón que copia un dato; al copiar muestra una palomita.
  const copyButton = (label, icon, value, sensitive = false) =>
    crear(
      'button',
      {
        type: 'button',
        class: 'vc-copiar',
        title: `Copiar ${label.toLowerCase()}`,
        'aria-label': `Copiar ${label.toLowerCase()}`,
        onclick: (e) => copyText(value, e.currentTarget, sensitive)
      },
      trazo(icon),
      trazo('listo'),
      crear('span', {}, label)
    );

  // Compra, caducidad y avance de la membresía; abre la cuenta en sus fechas.
  function membershipRow(entry) {
    const status = estadoMembresia(entry);
    if (!status && !canHaveMembership(entry.category, entry.title, entry.url)) return null;
    const bar = crear('span', { class: 'miembro-avance' });
    if (status?.avance) bar.style.width = `${status.avance}%`;
    return crear(
      'button',
      {
        type: 'button',
        class: `miembro ${status?.tono || ''}`,
        title: 'Editar fechas',
        onclick: () => openEntryModal(entry, entry.memberStart ? 'entryMemberEnd' : 'entryMemberStart')
      },
      crear('span', { class: 'miembro-estado' }, status ? status.texto : '+ Agregar fechas de membresía'),
      status
        ? crear('span', { class: 'miembro-fechas' }, `${fechaCorta(entry.memberStart) || '—'} → ${fechaCorta(entry.memberEnd) || '—'}`)
        : null,
      crear('span', { class: 'miembro-barra', 'aria-hidden': 'true' }, bar)
    );
  }

  function toggleReveal(entry) {
    if (revealedIds.has(entry.id)) revealedIds.delete(entry.id);
    else revealedIds.add(entry.id);
    renderEntries();
    [...$('vaultEntriesGrid').querySelectorAll('[data-ver]')].find((b) => b.dataset.ver === entry.id)?.focus();
  }

  function createCard(entry, withDates) {
    const href = safeUrl(entry.url);
    const shown = revealedIds.has(entry.id);
    const member = withDates ? null : estadoMembresia(entry);
    const pill = (tone, text) => crear('span', { class: `vc-pill ${tone}` }, text);
    const account = entry.email || entry.username || 'Sin correo ni usuario';
    return crear(
      'article',
      { class: 'vault-card' },
      crear(
        'div',
        { class: 'vc-top' },
        iconoCuenta(entry.title, href),
        crear(
          'div',
          { class: 'vc-datos' },
          href
            ? crear('a', { class: 'vc-title', href, target: '_blank', rel: 'noopener noreferrer', title: `Abrir ${entry.url}` }, entry.title, trazo('abrir'))
            : crear('span', { class: 'vc-title' }, entry.title),
          shown
            ? crear('span', { class: 'vc-clave' }, entry.password)
            : crear('span', { class: 'vc-sub', title: account }, activeCategory === 'Todas' ? `${entry.category} · ${account}` : account)
        ),
        crear(
          'div',
          { class: 'vc-acciones' },
          crear(
            'button',
            {
              type: 'button',
              class: `vc-star${entry.favorite ? ' is-active' : ''}`,
              'aria-pressed': entry.favorite ? 'true' : 'false',
              'aria-label': `Favorita: ${entry.title}`,
              title: entry.favorite ? 'Quitar de favoritas' : 'Marcar como favorita',
              onclick: async () => {
                entry.favorite = !entry.favorite;
                await persistSession();
                if (getSession()) render();
              }
            },
            entry.favorite ? '★' : '☆'
          ),
          crear(
            'button',
            { type: 'button', class: 'vc-accion', title: 'Editar, notas y borrar', 'aria-label': `Editar ${entry.title}`, onclick: () => openEntryModal(entry) },
            trazo('editar')
          )
        )
      ),
      crear(
        'div',
        { class: 'vc-avisos' },
        audit.weak.has(entry.id) ? pill('is-warn', 'Débil') : null,
        audit.reused.has(entry.id) ? pill('is-warn', 'Repetida') : null,
        member ? pill(member.tono, member.texto) : null,
        entry.notes ? crear('span', { class: 'vc-pill', title: entry.notes }, 'Con nota') : null
      ),
      withDates ? membershipRow(entry) || crear('span', { class: 'miembro', 'aria-hidden': 'true' }) : null,
      crear(
        'div',
        { class: 'vc-botones' },
        copyButton('Contraseña', 'llave', entry.password, true),
        crear(
          'button',
          {
            type: 'button',
            class: 'vc-copiar es-ver',
            'data-ver': entry.id,
            'aria-pressed': String(shown),
            title: shown ? 'Ocultar contraseña' : 'Ver contraseña',
            'aria-label': `${shown ? 'Ocultar' : 'Ver'} contraseña de ${entry.title}`,
            onclick: () => toggleReveal(entry)
          },
          trazo(shown ? 'oculto' : 'ver')
        ),
        entry.email ? copyButton('Correo', 'correo', entry.email) : null,
        entry.username ? copyButton('Usuario', 'usuario', entry.username) : null
      )
    );
  }

  // Apartado vacío: servicios conocidos para empezar con un clic.
  function renderEmpty(bare) {
    const list = $('vaultEmptyList');
    let title = '¿Cuál guardamos primero?';
    let text = 'Elige uno y solo completa tus datos.';
    if (!bare) {
      title = `Sin resultados para “${searchTerm.trim()}”`;
      text = 'Prueba con otra palabra.';
    } else if (activeFilter === 'favoritas') {
      title = 'Aún no tienes favoritas';
      text = 'Toca la estrella de una cuenta para tenerla aquí.';
    } else if (activeFilter) {
      title = 'Todo en orden';
      text = 'No hay contraseñas por corregir.';
    }
    $('vaultEmptyTitle').textContent = title;
    $('vaultEmptyText').textContent = text;
    list.hidden = !bare || Boolean(activeFilter);
    if (list.hidden) {
      list.textContent = '';
      return;
    }
    pintarServicios(list, sugerencias(activeCategory), (name) => openEntryModal(null, name ? 'entryEmail' : 'entryTitle', name), 'btnEmptyNewEntry');
  }

  // Logotipos para elegir, y al final "Otra cuenta". alElegir recibe el nombre, o '' si es otra.
  function pintarServicios(list, names, alElegir, otroId) {
    list.replaceChildren(
      ...names.map((name) => {
        const btn = crear(
          'button',
          { type: 'button', class: 'servicio', onclick: () => alElegir(name) },
          iconoCuenta(name, ''),
          crear('span', {}, name)
        );
        const color = marcaDe(name, '')?.color;
        // Blanco y negro no iluminan: se queda el color del apartado.
        if (color && !['#FFFFFF', '#000000'].includes(color)) btn.style.setProperty('--marca', color);
        return btn;
      }),
      crear(
        'button',
        { type: 'button', class: 'servicio es-otro', id: otroId, onclick: () => alElegir('') },
        crear('span', { class: 'vc-icono', 'aria-hidden': 'true' }, '+'),
        crear('span', {}, 'Otra cuenta')
      )
    );
    [...list.children].forEach((el, i) => el.style.setProperty('--orden', String(i)));
  }

  /* ---------- Elegir el logotipo antes de llenar los datos ---------- */

  // categoria: apartado donde se guardará, o null en "Populares" (se detecta según el servicio)
  function openPicker(categoria = activeCategory === 'Todas' ? null : activeCategory) {
    const session = getSession();
    if (!session) return;
    revealedIds.clear();
    renderEntries();
    const opciones = [null, ...session.categories];
    const elegir = (cat) => {
      const actual = opciones.includes(cat) ? cat : null;
      [...$('pickCategory').children].forEach((b, i) => b.setAttribute('aria-pressed', String(opciones[i] === actual)));
      $('pickText').textContent = actual ? `Se guardará en ${actual}.` : 'La categoría se pone sola según lo que elijas.';
      pintarServicios(
        $('pickList'),
        sugerencias(actual || 'Todas'),
        (name) => {
          closePicker();
          openEntryModal(null, name ? 'entryEmail' : 'entryTitle', name, { categoria: actual });
        },
        'btnPickOther'
      );
    };
    $('pickCategory').replaceChildren(
      ...opciones.map((cat) =>
        crear(
          'button',
          { type: 'button', class: `cat-opcion tono-${cat ? tonoApartado(cat) : 1}`, title: cat || 'Populares', onclick: () => elegir(cat) },
          crear('span', { class: 'cat-dibujo', 'aria-hidden': 'true' }, cat ? dibujoApartado(cat) : genericLogo('favoritas')),
          crear('span', { class: 'cat-nombre' }, cat || 'Populares')
        )
      )
    );
    elegir(categoria);
    $('pickModal').hidden = false;
    $('pickList').firstChild.focus();
  }

  function closePicker() {
    $('pickModal').hidden = true;
    $('pickCategory').textContent = '';
    $('pickList').textContent = '';
    $('pickText').textContent = '';
  }

  // Cuentas que quedaron en Otros pero corresponden a este apartado: se mueven con un clic.
  function renderMove() {
    const found =
      activeFilter || ['Todas', 'Otros'].includes(activeCategory)
        ? []
        : getSession().entries.filter(
            (e) => e.category === 'Otros' && detectarApartado(e.title, safeUrl(e.url)) === activeCategory
          );
    $('vaultMove').hidden = found.length === 0;
    $('vaultMove').replaceChildren(
      crear('span', {}, 'Encontré en Otros'),
      ...found.slice(0, 4).map((entry) =>
        crear(
          'button',
          {
            type: 'button',
            class: 'cat-chip',
            onclick: async () => {
              entry.category = activeCategory;
              await persistSession();
              if (!getSession()) return;
              render();
              showToast(`${entry.title} ahora está en ${entry.category}.`);
            }
          },
          iconoCuenta(entry.title, safeUrl(entry.url), 'mini-logo'),
          crear('span', {}, `Mover ${entry.title} aquí`)
        )
      )
    );
  }

  // Cuántas tarjetas caben en la ventana sin scroll (al menos una fila).
  function measurePageSize(total) {
    const view = $('vaultView');
    const grid = $('vaultEntriesGrid');
    if (view.hidden || !grid.firstChild) return pageSize;
    const style = getComputedStyle(grid);
    const gap = parseFloat(style.rowGap) || 0;
    const columns = style.gridTemplateColumns.split(' ').length;
    const card = Math.min(...[...grid.children].map((c) => c.getBoundingClientRect().height));
    const top = grid.getBoundingClientRect().top + window.scrollY;
    const free = window.innerHeight - top - parseFloat(getComputedStyle(view).paddingBottom);
    const fit = (space) => columns * Math.max(1, Math.floor((space + gap) / (card + gap)));
    const size = fit(free);
    if (total <= size) return size;
    const pager = $('vaultPagination');
    pager.hidden = false;
    const section = parseFloat(getComputedStyle(pager.parentElement).rowGap) || 0;
    return fit(free - pager.getBoundingClientRect().height - section);
  }

  function renderEntries() {
    const filtered = getFiltered();
    const grid = $('vaultEntriesGrid');
    $('vaultEntriesCount').textContent = cuentas(filtered.length);
    const empty = filtered.length === 0;
    // Sin cuentas en el apartado no hay nada que buscar ni ordenar.
    const bare = empty && !searchTerm.trim();
    $('vaultToolbar').hidden = bare;
    $('btnNewEntry').hidden = bare && !activeFilter;
    $('vaultEmptyState').hidden = !empty;
    if (empty) {
      grid.textContent = '';
      renderEmpty(bare);
      $('vaultPagination').hidden = true;
      return;
    }

    // Las fechas salen en cada apartado; en Todas y los filtros basta una etiqueta.
    const withDates =
      !activeFilter &&
      activeCategory !== 'Todas' &&
      filtered.some((e) => estadoMembresia(e) || canHaveMembership(e.category, e.title, e.url));

    const draw = () => {
      const pages = Math.ceil(filtered.length / pageSize);
      page = Math.max(1, Math.min(page, pages));
      const start = (page - 1) * pageSize;
      grid.replaceChildren(...filtered.slice(start, start + pageSize).map((e) => createCard(e, withDates)));
      $('vaultPagination').hidden = pages < 2;
      $('vaultPageInfo').textContent = `Página ${page} de ${pages}`;
      $('btnPrevPage').disabled = page <= 1;
      $('btnNextPage').disabled = page >= pages;
    };

    draw();
    const size = measurePageSize(filtered.length);
    if (size !== pageSize) {
      pageSize = size;
      draw();
    } else {
      $('vaultPagination').hidden = filtered.length <= pageSize;
    }
  }

  function updateEntryStrength() {
    const pw = $('entryPassword').value;
    const res = measurePasswordStrength(pw);
    $('entryStrengthFill').style.width = pw ? `${res.pct}%` : '0%';
    $('entryStrengthFill').style.background = res.color;
    $('entryStrengthText').textContent = pw ? res.label : '';
  }

  // Cambia el logotipo de un campo solo si es otro, para no repetir la animación.
  function setFieldLogo(id, key, makeIcon) {
    const slot = $(id);
    if (slot.dataset.logo === key) return;
    slot.dataset.logo = key;
    slot.replaceChildren(makeIcon());
  }

  const genericLogo = (file) => crear('img', { src: `./assets/iconos/${file}.svg`, alt: '' });

  function updateEntryLogos() {
    const title = $('entryTitle').value.trim();
    const url = safeUrl($('entryUrl').value.trim());
    const brand = marcaDe(title, url);
    const siteKey = brand ? `marca:${brand.archivo || brand.trazo || brand.letras}` : title ? `texto:${title}` : '';
    setFieldLogo('entryTitleLogo', siteKey, () =>
      title || brand ? iconoCuenta(title, url, 'mini-logo') : genericLogo('internet')
    );
    const mail = servicioCorreo($('entryEmail').value);
    setFieldLogo('entryEmailLogo', mail, () => (mail ? iconoCuenta(mail, '', 'mini-logo') : genericLogo('correo')));
  }

  function clearEntryLogos() {
    ['entryTitleLogo', 'entryEmailLogo'].forEach((id) => {
      $(id).textContent = '';
      delete $(id).dataset.logo;
    });
  }

  // Categorías como botones con su ícono (radios: también funcionan con las flechas).
  function renderCategoryOptions(selected) {
    const { categories } = getSession();
    const current = categories.includes(selected) ? selected : categories[0];
    $('entryCategory').replaceChildren(
      ...categories.map((cat) => {
        const input = crear('input', { type: 'radio', name: 'entryCategory', value: cat, class: 'ui-oculto' });
        input.checked = cat === current;
        return crear(
          'label',
          { class: `cat-opcion tono-${tonoApartado(cat)}`, title: cat },
          input,
          crear('span', { class: 'cat-dibujo', 'aria-hidden': 'true' }, dibujoApartado(cat)),
          crear('span', { class: 'cat-nombre' }, cat)
        );
      })
    );
  }

  const selectedCategory = () => $('entryCategory').querySelector('input:checked').value;

  const detectInForm = () => detectarApartado($('entryTitle').value, safeUrl($('entryUrl').value.trim()));

  // Elige la categoría según el nombre o el enlace, salvo que el usuario ya haya elegido una.
  function applyDetectedCategory() {
    const detected = detectInForm();
    const radios = [...$('entryCategory').querySelectorAll('input')];
    if (autoCategory !== null) {
      const target = radios.find((r) => r.value === detected) || radios.find((r) => r.value === autoCategory) || radios[0];
      target.checked = true;
    }
    $('entryCategoryAuto').hidden = autoCategory === null || !detected || selectedCategory() !== detected;
    updateMembershipFields();
  }

  // Una cuenta puede llevar membresía por su apartado o por el servicio que es.
  const canHaveMembership = (category, title, url) =>
    usaMembresia(category) || usaMembresia(detectarApartado(title, safeUrl(url)));

  // Las fechas salen en Streaming y Trabajo, con servicios de ese tipo, o si la cuenta ya las tiene.
  function updateMembershipFields() {
    $('entryCategoryName').textContent = `: ${selectedCategory()}`;
    const memberStart = $('entryMemberStart').value;
    const memberEnd = $('entryMemberEnd').value;
    $('entryMembership').hidden =
      !canHaveMembership(selectedCategory(), $('entryTitle').value, $('entryUrl').value.trim()) && !memberStart && !memberEnd;
    const status = estadoMembresia({ memberStart, memberEnd });
    $('entryMemberStatus').textContent = memberEnd && status ? status.texto : 'Duración';
    $('entryMemberStatus').className = `membresia-estado ${status?.tono || ''}`;
    $('entryMembership').querySelectorAll('[data-meses]').forEach((btn) => {
      const match = Boolean(memberEnd) && sumarMeses(memberStart, Number(btn.dataset.meses)) === memberEnd;
      btn.setAttribute('aria-pressed', String(match));
    });
  }

  function generateIntoForm() {
    const pw = generateSecurePassword(Number($('genLength').value), {
      upper: $('genUpper').checked,
      lower: $('genLower').checked,
      numbers: $('genNumbers').checked,
      symbols: $('genSymbols').checked
    });
    $('entryFormError').textContent = pw ? '' : 'Activa al menos un tipo de carácter.';
    if (!pw) return;
    $('entryPassword').value = pw;
    $('entryPassword').type = 'text';
    revisarCampo($('entryPassword'), '');
    updateEntryStrength();
  }

  // elegido: { categoria } si viene de elegir un logotipo; categoria null = detectarla sola
  function openEntryModal(entry = null, focusId = 'entryTitle', title = '', elegido = null) {
    const session = getSession();
    if (!session) return;
    $('entryFormError').textContent = '';
    revisarCampo($('entryTitle'), '');
    revisarCampo($('entryUrl'), '');
    revisarCampo($('entryPassword'), '');
    revisarCampo($('entryMemberEnd'), '');
    revealedIds.clear();
    renderEntries();
    const destino = elegido ? elegido.categoria : activeCategory === 'Todas' ? null : activeCategory;
    volverALogos = elegido ? () => openPicker(destino) : null;
    $('btnEntryBack').hidden = !elegido;

    if (entry) {
      $('entryModalTitle').textContent = 'Editar cuenta';
      $('entryUpdated').textContent = entry.updatedAt ? `Actualizada el ${formatDateShort(entry.updatedAt)}` : '';
      $('entryId').value = entry.id;
      $('entryTitle').value = entry.title || '';
      $('entryUrl').value = entry.url || '';
      $('entryEmail').value = entry.email || '';
      $('entryUsername').value = entry.username || '';
      $('entryPassword').value = entry.password || '';
      $('entryNotes').value = entry.notes || '';
      $('entryMemberStart').value = entry.memberStart || '';
      $('entryMemberEnd').value = entry.memberEnd || '';
      renderCategoryOptions(entry.category);
    } else {
      $('entryModalTitle').textContent = 'Nueva cuenta';
      $('entryUpdated').textContent = '';
      $('entryId').value = '';
      $('entryTitle').value = title;
      $('entryUrl').value = '';
      $('entryEmail').value = session.profile.email || '';
      $('entryUsername').value = '';
      $('entryPassword').value = '';
      $('entryNotes').value = '';
      $('entryMemberStart').value = '';
      $('entryMemberEnd').value = '';
      renderCategoryOptions(destino || 'Otros');
    }

    $('entryPassword').type = 'password';
    $('btnDeleteEntry').hidden = !entry;
    $('genOptions').hidden = true;
    autoCategory = !entry && !destino ? selectedCategory() : null;
    applyDetectedCategory();
    updateEntryStrength();
    updateEntryLogos();
    $('entryModal').hidden = false;
    $(focusId).focus();
  }

  function closeEntryModal() {
    $('entryModal').hidden = true;
    ['entryId', 'entryTitle', 'entryUrl', 'entryEmail', 'entryUsername', 'entryPassword', 'entryNotes', 'entryMemberStart', 'entryMemberEnd'].forEach((id) => {
      $(id).value = '';
    });
    $('entryPassword').type = 'password';
    $('entryCategory').textContent = '';
    $('entryCategoryName').textContent = '';
    clearEntryLogos();
    updateEntryStrength();
  }

  function render() {
    const session = getSession();
    if (!session) return;
    audit = auditPasswords(session.entries);
    updateBackupIndicators();
    renderHealth();
    renderHome();
    renderSectionHeader();
    renderMove();
    renderEntries();
  }

  function bindEvents() {
    $('btnNewEntry').addEventListener('click', () => openPicker());
    $('btnClosePick').addEventListener('click', closePicker);
    onBackdropClick($('pickModal'), closePicker);
    $('btnEntryBack').addEventListener('click', () => {
      const volver = volverALogos;
      closeEntryModal();
      volver?.();
    });
    $('btnCloseEntryModal').addEventListener('click', closeEntryModal);
    $('btnCancelEntry').addEventListener('click', closeEntryModal);
    $('btnDeleteEntry').addEventListener('click', async () => {
      const session = getSession();
      const entry = session.entries.find((e) => e.id === $('entryId').value);
      if (!entry) return;
      const ok = await askConfirm('Eliminar cuenta', `¿Seguro que quieres borrar "${entry.title}"?`);
      if (!ok || getSession() !== session) return;
      session.entries = session.entries.filter((e) => e.id !== entry.id);
      await persistSession();
      if (getSession() !== session) return;
      closeEntryModal();
      render();
      showToast('Cuenta eliminada.');
    });
    $('btnBannerExport').addEventListener('click', () => onExportBackup());

    onBackdropClick($('entryModal'), closeEntryModal);

    $('vaultSort').addEventListener('change', (e) => {
      sortMode = e.target.value;
      page = 1;
      revealedIds.clear();
      renderEntries();
    });

    $('entryModal').querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = $(btn.dataset.togglePw);
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
    });

    $('entryPassword').addEventListener('input', () => {
      // Al escribir a mano se ocultan los ajustes del generador para no pisar lo escrito.
      $('genOptions').hidden = true;
      updateEntryStrength();
    });

    ['entryTitle', 'entryUrl', 'entryEmail'].forEach((id) => $(id).addEventListener('input', updateEntryLogos));

    $('entryCategory').addEventListener('change', () => {
      autoCategory = null;
      applyDetectedCategory();
    });
    ['entryTitle', 'entryUrl'].forEach((id) => $(id).addEventListener('input', applyDetectedCategory));
    ['entryMemberStart', 'entryMemberEnd'].forEach((id) => {
      $(id).addEventListener('input', () => {
        revisarCampo($('entryMemberEnd'), '');
        updateMembershipFields();
      });
    });
    $('entryMembership').querySelectorAll('[data-meses]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!$('entryMemberStart').value) $('entryMemberStart').value = fechaHoy();
        $('entryMemberEnd').value = sumarMeses($('entryMemberStart').value, Number(btn.dataset.meses));
        revisarCampo($('entryMemberEnd'), '');
        updateMembershipFields();
      });
    });

    $('btnGeneratePw').addEventListener('click', () => {
      $('genOptions').hidden = false;
      generateIntoForm();
    });

    $('genOptions').addEventListener('input', () => {
      $('genLengthVal').textContent = $('genLength').value;
      generateIntoForm();
    });

    $('entryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = $('entryTitle').value.trim();
      const rawUrl = $('entryUrl').value.trim();
      const password = $('entryPassword').value;

      if (!title) {
        revisarCampo($('entryTitle'), 'Escribe el nombre del sitio.');
        $('entryTitle').focus();
        return;
      }
      revisarCampo($('entryTitle'), '');

      if (rawUrl && !safeUrl(rawUrl)) {
        revisarCampo($('entryUrl'), 'La página web no es válida.');
        $('entryUrl').focus();
        return;
      }
      revisarCampo($('entryUrl'), '');

      if (!password) {
        revisarCampo($('entryPassword'), 'Escribe o genera una contraseña.');
        $('entryPassword').focus();
        return;
      }
      revisarCampo($('entryPassword'), '');

      const memberStart = $('entryMemberStart').value;
      const memberEnd = $('entryMemberEnd').value;
      const badDate = ['entryMemberStart', 'entryMemberEnd'].find((field) => $(field).validity.badInput);
      const wrongOrder = memberStart && memberEnd && memberEnd < memberStart;
      if (badDate || wrongOrder) {
        revisarCampo($('entryMemberEnd'), badDate ? 'Completa la fecha.' : 'Debe ser después de la compra.');
        $(badDate || 'entryMemberEnd').focus();
        return;
      }

      const session = getSession();
      const id = $('entryId').value;
      const existing = session.entries.find((x) => x.id === id);
      const item = {
        ...(existing || { favorite: false }),
        id: id || makeId(),
        title,
        category: selectedCategory(),
        url: rawUrl,
        email: $('entryEmail').value.trim(),
        username: $('entryUsername').value.trim(),
        password,
        notes: $('entryNotes').value.trim(),
        memberStart,
        memberEnd,
        updatedAt: new Date().toISOString()
      };

      if (id) {
        const idx = session.entries.findIndex((x) => x.id === id);
        if (idx !== -1) session.entries[idx] = item;
      } else {
        session.entries.push(item);
      }

      await persistSession();
      closeEntryModal();
      render();
      showToast(id ? 'Cuenta actualizada y cifrada.' : 'Cuenta guardada y cifrada.');
    });

    $('btnDeleteCategory').addEventListener('click', deleteActiveCategory);
    bindHomeEffects();
    window.addEventListener('resize', () => {
      if (!getSession()) return;
      fitHome();
      if (!$('vaultView').hidden) renderEntries();
    });
    $('btnBackHome').addEventListener('click', () => onOpenHome());

    $('addCategoryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('newCategoryInput').value.trim();
      if (!name) return;
      const session = getSession();
      if (
        ['todas', 'favoritas'].includes(name.toLowerCase()) ||
        session.categories.some((c) => c.toLowerCase() === name.toLowerCase())
      ) {
        showToast('Ese apartado ya existe.');
        return;
      }
      session.categories.push(name);
      $('newCategoryInput').value = '';
      await persistSession();
      if (getSession() !== session) return;
      $('addCategoryForm').hidden = true;
      render();
      fitHome();
      [...$('vaultCategoryList').children].find((b) => b.dataset.key === `cat:${name}`)?.focus();
      showToast(`Apartado "${name}" agregado.`);
    });

    $('vaultSearchInput').addEventListener('input', (e) => {
      searchTerm = e.target.value;
      page = 1;
      revealedIds.clear();
      renderEntries();
    });

    $('btnPrevPage').addEventListener('click', () => {
      if (page > 1) {
        page -= 1;
        revealedIds.clear();
        renderEntries();
      }
    });

    $('btnNextPage').addEventListener('click', () => {
      page += 1;
      revealedIds.clear();
      renderEntries();
    });
  }

  bindEvents();

  return {
    render,
    fitHome,
    fitEntries: renderEntries,
    // Vuelve a un apartado con la flecha "atrás"; si ya no existe, abre Todas.
    restoreView({ category, filter = null }) {
      if (category === activeCategory && filter === activeFilter) return;
      const existe = category === 'Todas' || getSession().categories.includes(category);
      selectView(existe ? category : 'Todas', filter);
    },
    closePicker,
    closeModal: closeEntryModal,
    clearSensitiveUI() {
      revealedIds.clear();
      searchTerm = '';
      page = 1;
      activeCategory = 'Todas';
      activeFilter = null;
      sortMode = 'az';
      audit = { weak: new Set(), reused: new Set() };
      $('vaultSort').value = 'az';
      $('vaultSearchInput').value = '';
      $('vaultHealth').textContent = '';
      ['vaultCategoryList', 'homeGreeting', 'vaultHeading', 'vaultSubtitle'].forEach((id) => {
        $(id).textContent = '';
      });
      $('newCategoryInput').value = '';
      $('addCategoryForm').hidden = true;
      ['vaultEntriesGrid', 'vaultMove', 'vaultEmptyTitle', 'vaultEmptyList'].forEach((id) => {
        $(id).textContent = '';
      });
      closePicker();
      closeEntryModal();
    },
    hideRevealed() {
      if (revealedIds.size > 0) {
        revealedIds.clear();
        renderEntries();
      }
    }
  };
}
