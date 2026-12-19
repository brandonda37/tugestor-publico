// Importador desde CSV / texto (migración de listas de Word o Excel).
// Todo ocurre en memoria: nada se guarda hasta confirmar la vista previa.
import { $, crear, makeId, onBackdropClick, plain, safeUrl, showToast } from './utils.js';

const MAX_ROWS = 2000;
const MAX_BYTES = 2 * 1024 * 1024;
const FIELDS = ['title', 'category', 'url', 'email', 'username', 'password', 'notes'];

const HEADERS = {
  title: ['sitio', 'nombre', 'name', 'title', 'titulo', 'plataforma', 'servicio', 'pagina'],
  category: ['categoria', 'category', 'carpeta', 'folder', 'tipo', 'grupo', 'grouping'],
  url: ['url', 'web', 'website', 'sitioweb', 'paginaweb', 'enlace', 'link', 'loginuri'],
  email: ['correo', 'email', 'mail', 'correoelectronico'],
  username: ['usuario', 'username', 'user', 'login', 'loginusername'],
  password: ['clave', 'contrasena', 'password', 'pass', 'loginpassword'],
  notes: ['notas', 'nota', 'notes', 'note', 'comentarios', 'observaciones', 'extra']
};

const headerField = (cell) => {
  const key = plain(cell).replace(/[^a-z0-9]/g, '');
  return FIELDS.find((f) => HEADERS[f].includes(key)) || null;
};

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const isUrl = (s) => /^https?:\/\/\S+$/i.test(s) || /^(www\.\S+|([a-z0-9-]+\.)+(com|net|org|edu|gob|gov|info|app|dev|io|co|me|tv|mx|es|ar|cl|pe|us))(\/\S*)?$/i.test(s);

function splitRows(text, delimiter, useQuotes = true) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (useQuotes && ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) endCell();
    else if (ch === '\n') endRow();
    else cell += ch;
  }
  // Comilla sin cerrar: era parte del texto (por ejemplo, una clave que empieza con ").
  if (quoted) return splitRows(text, delimiter, false);
  endRow();
  return rows;
}

function readHeader(row) {
  const fields = row.map(headerField);
  const known = fields.filter(Boolean);
  return fields.includes('password') && new Set(known).size >= 2 ? fields : null;
}

function detectDelimiter(text) {
  const firstLine = text.split('\n').find((l) => l.trim()) || '';
  const options = ['\t', ';', ','];
  const withHeader = options.find((d) => readHeader(splitRows(firstLine, d)[0] || []));
  if (withHeader) return withHeader;
  const lines = text.split('\n').filter((l) => l.trim()).slice(0, 30);
  let best = ',';
  let bestScore = 0;
  options.forEach((d) => {
    const score = lines.filter((l) => l.includes(d)).length;
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  });
  return best;
}

function mapRow(cells, header, categories) {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, '']));
  const warnings = [];

  if (header) {
    header.forEach((field, i) => {
      if (field && !raw[field]) raw[field] = cells[i] || '';
    });
    const extra = cells.slice(header.length).filter((c) => c.trim());
    if (extra.length) warnings.push('Hay más columnas que encabezados: revisa la clave.');
  } else if (cells.length >= 6) {
    FIELDS.forEach((f, i) => {
      raw[f] = cells[i] || '';
    });
    const extra = cells.slice(7).filter((c) => c.trim());
    if (extra.length) {
      raw.notes = [raw.notes, ...extra].join(', ');
      warnings.push('Hay columnas de más: revisa que la clave esté completa.');
    }
  } else {
    const rest = [];
    const known = categories.map(plain);
    cells.forEach((c, i) => {
      const v = c.trim();
      if (!v) return;
      if (i === 0) raw.title = v;
      else if (!raw.email && isEmail(v)) raw.email = v;
      else if (!raw.url && isUrl(v)) raw.url = v;
      else if (!raw.category && known.includes(plain(v))) raw.category = v;
      else rest.push(c);
    });
    if (rest.length === 1) [raw.password] = rest;
    else if (rest.length > 1) {
      [raw.username, raw.password] = rest;
      raw.notes = rest.slice(2).join(', ');
    }
    warnings.push('Columnas deducidas: confirma que cada dato esté en su lugar.');
  }
  return { raw, warnings };
}

const duplicateKey = (e) => JSON.stringify([plain(e.title), plain(e.username), plain(e.email), e.password]);

export function parseAccounts(input, categories = [], existing = []) {
  let text = String(input || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let delimiter = null;
  const sep = text.match(/^sep=(.)\n/i); // primera línea opcional que escribe Excel
  if (sep) {
    delimiter = sep[1];
    text = text.slice(sep[0].length);
  }
  if (!text.trim()) return [];

  const rows = splitRows(text, delimiter || detectDelimiter(text));
  const header = readHeader(rows[0] || []);
  const dataRows = header ? rows.slice(1) : rows;
  if (dataRows.length > MAX_ROWS) {
    throw new Error(`La lista tiene más de ${MAX_ROWS} filas. Divídela en partes.`);
  }

  const seen = new Set(existing.map(duplicateKey));
  return dataRows.map((cells) => {
    const { raw, warnings } = mapRow(cells, header, categories);
    const entry = {
      title: raw.title.trim(),
      category: categories.find((c) => plain(c) === plain(raw.category)) || 'Otros',
      url: raw.url.trim(),
      email: raw.email.trim(),
      username: raw.username.trim(),
      password: raw.password.trim(),
      notes: raw.notes.trim()
    };
    if (entry.password !== raw.password) {
      warnings.push('Se quitaron espacios al inicio o al final de la clave.');
    }
    if (entry.url && !safeUrl(entry.url)) {
      entry.notes = [entry.notes, `URL original: ${entry.url}`].filter(Boolean).join('\n');
      entry.url = '';
      warnings.push('URL no válida: se movió a notas.');
    }
    if (!entry.title) {
      entry.title = entry.url ? new URL(safeUrl(entry.url)).hostname : entry.email || 'Sin nombre';
      warnings.push('Faltaba el nombre del sitio.');
    }
    const valid = Boolean(entry.password);
    if (!valid) warnings.push('Sin clave: no se puede importar.');
    const key = duplicateKey(entry);
    const duplicate = valid && seen.has(key);
    if (duplicate) warnings.push('Duplicada: ya existe la misma cuenta.');
    seen.add(key);
    return { entry, warnings, valid, selected: valid && !duplicate };
  });
}

export function decodeFile(buffer) {
  const bytes = new Uint8Array(buffer);
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // .xlsx / .docx
  const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf; // .xls / .doc
  if (isZip || isOle) {
    throw new Error('Es un archivo de Word o Excel. Guárdalo como CSV, o copia la tabla y pégala aquí.');
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes); // CSV clásico de Excel en Windows
  }
}

export function initCsvImport({ getSession, persistSession, onImported }) {
  let rows = [];

  function setRows(next) {
    rows = next;
    $('csvPreview').hidden = rows.length === 0;
    renderRows();
  }

  function updateSummary() {
    const n = rows.filter((r) => r.selected).length;
    const review = rows.filter((r) => r.warnings.length).length;
    $('csvSummary').textContent =
      `${n} de ${rows.length} se importarán${review ? ` · ${review} por revisar` : ''}`;
    $('btnConfirmCsv').textContent = n ? `Importar ${n} cuenta${n === 1 ? '' : 's'}` : 'Importar';
    $('btnConfirmCsv').disabled = n === 0;
  }

  function renderRows() {
    const showPw = $('csvShowPw').checked;
    const body = $('csvRows');
    body.textContent = '';
    rows.forEach((row) => {
      const e = row.entry;
      body.appendChild(
        crear(
          'tr',
          { class: row.valid ? '' : 'is-invalid' },
          crear(
            'td',
            {},
            crear('input', {
              type: 'checkbox',
              checked: row.selected,
              disabled: !row.valid,
              'aria-label': `Importar ${e.title}`,
              onchange: (ev) => {
                row.selected = ev.target.checked;
                updateSummary();
              }
            })
          ),
          crear('td', {}, e.title, row.warnings.map((w) => crear('span', { class: 'csv-warn' }, w))),
          crear('td', {}, e.category),
          crear('td', {}, e.url),
          crear('td', {}, e.email),
          crear('td', {}, e.username),
          crear('td', {}, e.password && !showPw ? '••••••••' : e.password),
          crear('td', {}, e.notes)
        )
      );
    });
    updateSummary();
  }

  function preview() {
    const session = getSession();
    if (!session) return;
    $('csvError').textContent = '';
    try {
      setRows(parseAccounts($('csvText').value, session.categories, session.entries));
      if (!rows.length) $('csvError').textContent = 'No encontramos filas. Pega tu lista o abre un archivo.';
    } catch (err) {
      setRows([]);
      $('csvError').textContent = err.message;
    }
  }

  function close() {
    $('csvModal').hidden = true;
    $('csvText').value = '';
    $('csvFileInput').value = '';
    $('csvShowPw').checked = false;
    $('csvError').textContent = '';
    $('csvStepEdit').hidden = false;
    $('csvStepDone').hidden = true;
    setRows([]);
  }

  async function confirmImport() {
    const session = getSession();
    const chosen = rows.filter((r) => r.selected);
    if (!session || !chosen.length) return;
    const btn = $('btnConfirmCsv');
    btn.disabled = true;
    const now = new Date().toISOString();
    const before = session.entries;
    session.entries = [
      ...before,
      ...chosen.map((r) => ({ id: makeId(), ...r.entry, favorite: false, updatedAt: now }))
    ];
    try {
      await persistSession();
    } catch {
      session.entries = before;
      btn.disabled = false;
      $('csvError').textContent = 'No se pudo cifrar y guardar la importación. No se agregó ninguna cuenta.';
      return;
    }
    if (getSession() !== session) return; // se bloqueó mientras guardaba
    onImported();
    $('csvText').value = '';
    setRows([]);
    $('csvStepEdit').hidden = true;
    $('csvStepDone').hidden = false;
    const n = chosen.length;
    $('csvDoneText').textContent =
      `${n} cuenta${n === 1 ? ' importada y cifrada' : 's importadas y cifradas'} en tu bóveda.`;
    $('btnCsvDone').focus();
    showToast('Importación terminada.');
  }

  $('btnOpenCsv').addEventListener('click', () => {
    $('csvModal').hidden = false;
    $('csvText').focus();
  });
  ['btnCloseCsv', 'btnCancelCsv', 'btnCsvDone'].forEach((id) => $(id).addEventListener('click', close));
  onBackdropClick($('csvModal'), close);
  $('btnCsvPreview').addEventListener('click', preview);
  $('btnConfirmCsv').addEventListener('click', confirmImport);
  $('csvShowPw').addEventListener('change', renderRows);
  $('csvText').addEventListener('input', () => {
    if (rows.length) setRows([]); // la vista previa ya no corresponde al texto
  });
  $('btnCsvFile').addEventListener('click', () => {
    $('csvFileInput').value = '';
    $('csvFileInput').click();
  });
  $('csvFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    const session = getSession();
    if (!file) return;
    try {
      if (file.size > MAX_BYTES) throw new Error('El archivo supera 2 MB. Divídelo en partes.');
      const text = decodeFile(await file.arrayBuffer());
      if (getSession() !== session || $('csvModal').hidden) return;
      if (/^\s*\{[^]*"ciphertext"/.test(text)) throw new Error('Ese archivo es tu copia de TuGestor. Cierra esta ventana y ábrelo con "Abrir mi copia".');
      $('csvText').value = text;
      preview();
    } catch (err) {
      setRows([]);
      $('csvError').textContent = err.message || 'No se pudo leer el archivo.';
    }
  });

  return {
    close,
    hideRevealed() {
      if (!$('csvShowPw').checked) return;
      $('csvShowPw').checked = false;
      renderRows();
    }
  };
}
