// Guía "Acceso directo": se elige el equipo o navegador por su logotipo y una demostración animada
// señala dónde tocar. Las escenas se dibujan con HTML y CSS (css/acceso.css), en unidades em,
// para que crezcan con la pantalla. Textos y pasos viven aquí; ayuda.js solo los muestra y los busca.
import { crear } from './utils.js';
import { matrizQr } from './qr.js';

// Abierta con doble clic desde el ZIP para PC (file://), o desde una dirección de Internet
const EN_ARCHIVO = location.protocol === 'file:';
const EN_WEB = location.protocol === 'https:';
const EN_CELULAR = /iPhone|iPad|Android/.test(navigator.userAgent);
const ENLACE = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
const QR = EN_WEB && !EN_CELULAR ? matrizQr(ENLACE) : null;
const DIRECCION = EN_WEB ? location.host : 'tu página web';

/* ---------- Piezas para dibujar las escenas ---------- */

const caja = (clase, ...hijos) => crear('div', { class: clase }, ...hijos);
const texto = (clase, t) => crear('span', { class: clase }, t);
const imagen = (src, clase) => crear('img', { class: clase, src, alt: '', draggable: 'false' });
const logoApp = (clase = 'dm-app') => imagen('./assets/icon-192.png', clase);
const logoDe = (id, clase) => imagen(`./assets/iconos/navegadores/${id}.svg`, clase);
const en = (pieza, x, y, ancho, alto) => {
  pieza.style.left = `${x}em`;
  pieza.style.top = `${y}em`;
  if (ancho) pieza.style.width = `${ancho}em`;
  if (alto) pieza.style.height = `${alto}em`;
  return pieza;
};
const relleno = (n) => Array.from({ length: n }, () => caja('dm-raya'));

// TuGestor en pequeño
const miniApp = () =>
  caja(
    'dm-mini',
    texto('dm-mini-titulo', '¿Qué necesitas?'),
    caja('dm-mini-fila', ['correo', 'bancos', 'redes', 'streaming'].map((n) => caja('dm-mini-globo', imagen(`./assets/iconos/${n}.svg`))))
  );

const puntos = () => caja('dm-puntos', texto('', ''), texto('', ''), texto('', ''));

// Ventana del navegador. `boton` es el signo de su menú.
function ventana(id, boton, contenido = miniApp()) {
  const candado = texto('dm-candado', '🔒');
  const menu = boton ? texto('dm-menu-boton', boton) : null;
  return {
    candado,
    menu,
    nodo: caja(
      'dm-ventana',
      caja('dm-pestanas', puntos(), caja('dm-pestana', logoApp(), 'TuGestor'), logoDe(id, 'dm-logo')),
      caja('dm-barra', caja('dm-url', candado, DIRECCION), menu),
      caja('dm-pagina', contenido)
    )
  };
}

// Ventana de la app ya instalada, sin barras del navegador
const ventanaApp = () => caja('dm-ventana dm-sale', caja('dm-pestanas es-app', puntos(), texto('dm-nombre', 'TuGestor')), caja('dm-pagina', miniApp()));

// Menú con una sola opción escrita: las demás son rayas, para que la vista vaya a donde importa
function menu(opcion, { antes = 1, despues = 2, icono = null } = {}) {
  const elegida = caja('dm-opcion', icono, texto('', opcion));
  return { elegida, nodo: caja('dm-menu dm-sale', relleno(antes), elegida, relleno(despues)) };
}

const telefono = (...dentro) => caja('dm-telefono', caja('dm-isla'), ...dentro);
const iconosDe = (n) => Array.from({ length: n }, (_, i) => caja(`dm-icono c${i % 6}`));
const archivo = (nombre, flecha) =>
  caja('dm-archivo', caja('dm-hoja', logoApp(), flecha ? texto('dm-flecha', '↗') : null), texto('', nombre));
const listo = (t) => caja('dm-listo dm-sale', texto('dm-palomita', '✓'), t);

/* ---------- Escenas. guion: a dónde va el cursor y qué aparece al tocar ---------- */

// Menú del navegador, con uno o más submenús hacia la izquierda
const escenaMenu = (id, boton, ruta, lugares) => () => {
  const v = ventana(id, boton);
  en(v.nodo, 2, 1.6, 36, 24);
  const menus = ruta.map((opcion, i) =>
    menu(opcion + (i < ruta.length - 1 ? '  ›' : ''), { antes: i ? 0 : 2, despues: i ? 1 : 2, icono: i === ruta.length - 1 ? logoApp() : null })
  );
  menus.forEach((m, i) => en(m.nodo, ...lugares[i]));
  return {
    nodos: [v.nodo, ...menus.map((m) => m.nodo)],
    guion: [{ a: v.menu, abre: menus[0].nodo }, ...menus.map((m, i) => ({ a: m.elegida, abre: menus[i + 1]?.nodo }))]
  };
};

const escenaConfirmar = (id, boton, titulo, si) => () => {
  const v = ventana(id, boton);
  en(v.nodo, 2, 1.6, 36, 24);
  const aceptar = texto('dm-si', si);
  const aviso = caja('dm-aviso', texto('dm-aviso-titulo', titulo), caja('dm-aviso-app', logoApp(), caja('', texto('dm-fuerte', 'TuGestor'), texto('dm-suave', DIRECCION))), caja('dm-aviso-pie', texto('dm-no', 'Cancelar'), aceptar));
  const fin = listo('Ícono creado');
  return { nodos: [v.nodo, aviso, fin], guion: [{ a: aceptar, abre: fin }] };
};

// Barra de apps: Dock en Mac, barra de tareas en Windows
const escenaAbrir = () => {
  const win = /Windows/.test(navigator.userAgent);
  const icono = logoApp('dm-icono dm-salta');
  const v = en(ventanaApp(), 7, 2.2, 26, 16);
  return {
    nodos: [v, caja(`dm-dock${win ? ' es-windows' : ''}`, iconosDe(2), icono, iconosDe(4).slice(2))],
    guion: [{ a: icono, abre: v }]
  };
};

const barraMac = (app) => {
  const archivoMenu = texto('dm-menu-mac', 'Archivo');
  return { archivoMenu, nodo: caja('dm-barra-mac', texto('dm-fuerte', app), archivoMenu, ...['Edición', 'Visualización', 'Ventana'].map((t) => texto('', t))) };
};

const escenaSafari = () => {
  const barra = barraMac('Safari');
  const v = ventana('safari', null);
  en(v.nodo, 4, 4, 33, 23);
  const m = menu('Agregar al Dock…', { antes: 3, despues: 1, icono: logoApp() });
  en(m.nodo, 5.4, 2.6, 16);
  return { nodos: [v.nodo, barra.nodo, m.nodo], guion: [{ a: barra.archivoMenu, abre: m.nodo }, { a: m.elegida }] };
};

const escenaFirefox = () => {
  const v = ventana('firefox', null);
  en(v.nodo, 1.5, 2.5, 23, 19);
  const destino = en(caja('dm-destino', texto('', 'Suéltalo aquí')), 28.5, 8, 8.5, 8.5);
  const icono = en(caja('dm-archivo dm-sale', caja('dm-hoja', logoApp()), texto('', 'TuGestor')), 28.5, 7.6, 8.5);
  return { nodos: [v.nodo, destino, icono], guion: [{ a: v.candado, hasta: destino, abre: icono }] };
};

const escenaDireccion = (id) => () => {
  const url = caja('dm-url es-grande', texto('dm-candado', '🔒'), texto('dm-escribe', DIRECCION));
  const pagina = caja('dm-tel-pagina dm-sale', miniApp());
  const t = telefono(caja('dm-tel-barra', logoDe(id, 'dm-logo'), url), pagina);
  t.classList.add('es-arriba');
  return { nodos: [t], guion: [{ a: url, abre: pagina }], dedo: true };
};

const dibujoQr = () => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const trazo = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', `-3 -3 ${QR.length + 6} ${QR.length + 6}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  trazo.setAttribute('d', QR.flatMap((fila, y) => fila.map((negro, x) => (negro ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
  svg.append(trazo);
  return svg;
};

const escenaQr = () => {
  const codigo = en(caja('dm-qr', dibujoQr()), 3, 2.5, 20, 20);
  const tel = en(telefono(caja('dm-tel-app dm-sale', miniApp())), 27.5, 3.5, 9, 18);
  tel.classList.add('es-chico');
  return { nodos: [codigo, tel], guion: [{ a: codigo, abre: tel.querySelector('.dm-sale') }], sinCursor: true };
};

const escenaIphone = () => {
  const compartir = caja('dm-compartir', texto('', '↑'));
  const opcion = caja('dm-fila-hoja es-elegible', 'Agregar a Inicio', texto('dm-mas', '＋'));
  const hoja = caja('dm-hoja-ios dm-sube', caja('dm-aviso-app', logoApp(), caja('', texto('dm-fuerte', 'TuGestor'), texto('dm-suave', DIRECCION))), caja('dm-fila-hoja', caja('dm-raya')), opcion);
  const t = telefono(caja('dm-tel-pagina', miniApp()), caja('dm-tel-pie', caja('dm-raya'), compartir, caja('dm-raya')), hoja);
  t.classList.add('es-abajo');
  return { nodos: [t], guion: [{ a: compartir, abre: hoja }, { a: opcion }], dedo: true };
};

const escenaAndroid = () => {
  const boton = texto('dm-menu-boton', '⋮');
  const m = menu('Instalar y crear acceso directo', { antes: 1, despues: 1, icono: logoApp() });
  m.nodo.classList.add('es-tel');
  const t = telefono(caja('dm-tel-barra', logoDe('chrome', 'dm-logo'), caja('dm-url es-grande', DIRECCION), boton), caja('dm-tel-pagina', miniApp()), m.nodo);
  t.classList.add('es-arriba');
  return { nodos: [t], guion: [{ a: boton, abre: m.nodo }, { a: m.elegida }], dedo: true };
};

const escenaInicio = () => {
  const icono = logoApp('dm-icono dm-salta');
  const app = caja('dm-tel-app dm-sale', miniApp());
  const t = telefono(caja('dm-rejilla', iconosDe(4), icono, iconosDe(6).slice(2)), app);
  t.classList.add('es-arriba');
  return { nodos: [t], guion: [{ a: icono, abre: app }], dedo: true };
};

const escenaCopia = () => {
  const origen = en(caja('dm-laptop', caja('dm-pantalla', miniApp()), caja('dm-base')), 1.5, 6, 18, 13);
  const copia = en(caja('dm-copia', texto('dm-palomita', '🔒'), texto('', 'Mi copia')), 8, 9.5, 6);
  const tel = telefono(caja('dm-tel-app es-visible', miniApp()));
  en(tel, 28, 3.5, 9, 18);
  tel.classList.add('es-chico');
  const fin = en(listo('Tus cuentas'), 22.5, 0.4);
  return { nodos: [origen, tel, copia, fin], guion: [{ a: copia, hasta: tel, lleva: copia, abre: fin }], sinCursor: true };
};

const explorador = (titulo, ...hijos) => caja('dm-ventana', caja('dm-pestanas es-app', puntos(), texto('dm-nombre', titulo)), caja('dm-pagina es-clara', ...hijos));
const carpeta = (nombre) => caja('dm-archivo', caja('dm-carpeta'), texto('', nombre));

const escenaWindows = () => {
  const html = archivo('TuGestor.html');
  const v = en(explorador('TuGestor', caja('dm-archivos', html, carpeta('css'), carpeta('assets'))), 2, 2, 34, 22);
  const m1 = menu('Enviar a  ›', { antes: 2, despues: 2 });
  const m2 = menu('Escritorio (crear acceso directo)', { antes: 0, despues: 1 });
  en(m1.nodo, 8, 11.5, 11);
  en(m2.nodo, 19.6, 14, 17);
  return { nodos: [v, m1.nodo, m2.nodo], guion: [{ a: html, abre: m1.nodo }, { a: m1.elegida, abre: m2.nodo }, { a: m2.elegida }] };
};

const escenaMac = () => {
  const barra = barraMac('Finder');
  const html = archivo('TuGestor.html');
  const v = en(explorador('TuGestor', caja('dm-archivos es-derecha', html, carpeta('css'))), 10, 5, 28, 19);
  const m = menu('Crear alias', { antes: 3, despues: 1 });
  en(m.nodo, 5.4, 2.6, 14);
  return { nodos: [v, barra.nodo, m.nodo], guion: [{ a: html }, { a: barra.archivoMenu, abre: m.nodo }, { a: m.elegida }] };
};

const escenaEscritorio = () => {
  const icono = en(archivo('TuGestor', true), 3, 8, 8);
  const v = en(ventanaApp(), 13, 4, 24, 17);
  return { nodos: [en(carpeta('Fotos'), 3, 1.5, 8), icono, en(carpeta('Trabajo'), 3, 17.5, 8), v], guion: [{ a: icono, abre: v, doble: true }] };
};

const escenaMismo = () => {
  const bien = en(caja('dm-ventana', caja('dm-pestanas es-app', puntos(), texto('dm-nombre', 'El de siempre')), caja('dm-pagina', miniApp())), 2, 4, 17, 15);
  const otro = en(caja('dm-ventana es-vacia', caja('dm-pestanas es-app', puntos(), texto('dm-nombre', 'Otro navegador')), caja('dm-pagina', texto('dm-suave', 'Sin cuentas'))), 21, 4, 17, 15);
  return {
    nodos: [bien, otro, en(caja('dm-sello es-si', '✓'), 8.2, 17, 4.6, 4.6), en(caja('dm-sello es-no', '✕'), 27.2, 17, 4.6, 4.6)],
    guion: [{ a: bien }]
  };
};

/* ---------- Equipos y pasos: [título, texto, dibujo para el buscador, escena] ---------- */

const ABRIR = ['Ábrelo desde su ícono', 'En Mac está en Aplicaciones y en Windows, en Inicio. Verás tus mismas cuentas.', 'acceso', escenaAbrir];
const COPIA = ['Lleva tus cuentas', 'No pasan solas. Descarga tu copia y ábrela ahí, en Respaldos.', 'acceso', escenaCopia];
const INICIO = ['Entra siempre desde su ícono', 'Crea tu usuario ahí mismo: puede guardar sus datos aparte del navegador.', 'acceso', escenaInicio];
const DIRECTO = (id) => QR ? ['Escanea el código con tu cámara', `Toca el enlace que sale en tu celular. O escribe ${location.host}`, 'acceso', escenaQr] : [
  'Abre la dirección web',
  EN_WEB ? `En tu celular escribe ${location.host}` : 'Es la que empieza con https://. El archivo de tu computadora no abre en el celular.',
  'acceso',
  escenaDireccion(id)
];
const MISMO = ['Usa siempre el mismo navegador', 'En otro no verás tus cuentas. Para cambiarlo: clic derecho → "Abrir con".', 'acceso', escenaMismo];

const CELULARES = {
  iPhone: [DIRECTO('safari'), ['Compartir → "Agregar a Inicio"', 'Deja encendido "Abrir como app web" y toca "Agregar".', 'acceso', escenaIphone], INICIO, COPIA],
  Android: [DIRECTO('chrome'), ['Menú ⋮ → "Instalar y crear acceso directo"', 'Después toca "Instalar". Si ahí sale el botón "Crear acceso directo ahora", es lo mismo en un toque.', 'acceso', escenaAndroid], INICIO, COPIA]
};

export const ORIGENES = EN_ARCHIVO
  ? {
      Windows: [
        ['Clic derecho en TuGestor.html', 'Elige "Enviar a" → "Escritorio". En Windows 11 toca primero "Mostrar más opciones".', 'acceso', escenaWindows],
        ['Ábrelo desde tu escritorio', 'Doble clic. El ícono puede verse como el de tu navegador.', 'acceso', escenaEscritorio],
        MISMO
      ],
      Mac: [
        ['Selecciona TuGestor.html', 'En la barra de arriba elige Archivo → "Crear alias".', 'acceso', escenaMac],
        ['Llévalo al escritorio', 'Arrastra el alias ahí y ábrelo con doble clic. También cabe en el Dock, a la derecha de la línea.', 'acceso', escenaEscritorio],
        MISMO
      ],
      ...CELULARES
    }
  : {
      Chrome: [
        ['Abre el menú ⋮', 'Elige "Transmitir, guardar y compartir" y luego "Instalar TuGestor" o "Instalar página como app".', 'acceso', escenaMenu('chrome', '⋮', ['Transmitir, guardar y compartir', 'Instalar TuGestor…'], [[20, 7.6, 17.5], [5, 12.4, 14.6]])],
        ['Toca "Instalar"', 'No baja nada de una tienda: solo crea el ícono.', 'acceso', escenaConfirmar('chrome', '⋮', '¿Instalar la app?', 'Instalar')],
        ABRIR
      ],
      Edge: [
        ['Abre el menú ⋯', '"Más herramientas" → "Aplicaciones" → "Instalar este sitio como una aplicación".', 'acceso', escenaMenu('edge', '⋯', ['Más herramientas', 'Aplicaciones', 'Instalar este sitio como una aplicación'], [[25.6, 7.6, 12], [14.6, 12.4, 10.8], [1, 12.4, 13.4]])],
        ['Toca "Instalar"', 'No baja nada de una tienda: solo crea el ícono.', 'acceso', escenaConfirmar('edge', '⋯', '¿Instalar la aplicación?', 'Instalar')],
        ABRIR
      ],
      Brave: [
        ['Abre el menú ☰', 'Elige "Guardar y compartir" y luego "Instalar TuGestor" o "Instalar página como app".', 'acceso', escenaMenu('brave', '☰', ['Guardar y compartir', 'Instalar TuGestor…'], [[22.5, 7.6, 15], [7.4, 12.4, 14.6]])],
        ['Toca "Instalar"', 'No baja nada de una tienda: solo crea el ícono.', 'acceso', escenaConfirmar('brave', '☰', '¿Instalar la app?', 'Instalar')],
        ABRIR
      ],
      Firefox: [
        ['Arrastra el candado al escritorio', 'Haz chica la ventana para ver tu escritorio. El candado está junto a la dirección.', 'acceso', escenaFirefox],
        ['Ábrelo con doble clic', 'Abre en tu navegador predeterminado. Si no es Firefox, ahí no verás tus cuentas.', 'acceso', escenaEscritorio]
      ],
      Safari: [
        ['Archivo → "Agregar al Dock"', 'En la barra de arriba de tu Mac. Necesitas macOS Sonoma o más nuevo.', 'acceso', escenaSafari],
        ['Toca "Agregar"', 'TuGestor queda en el Dock.', 'acceso', escenaConfirmar('safari', null, 'Agregar al Dock', 'Agregar')],
        ['Trae tus cuentas', 'Esa ventana empieza vacía: abre tu copia en Respaldos.', 'acceso', escenaCopia]
      ],
      ...CELULARES
    };

const LOGOS = { Windows: 'windows', Mac: 'apple', Chrome: 'chrome', Edge: 'edge', Brave: 'brave', Firefox: 'firefox', Safari: 'safari', iPhone: 'apple', Android: 'android' };

// Los pasos que le tocan a quien abre la guía
function equipoActual() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return 'Android';
  if (EN_ARCHIVO) return /Windows/.test(ua) ? 'Windows' : 'Mac';
  if (navigator.brave) return 'Brave';
  if (/Edg\//.test(ua)) return 'Edge';
  if (/Firefox\//.test(ua)) return 'Firefox';
  return /Safari/.test(ua) && !/Chrome|Chromium/.test(ua) ? 'Safari' : 'Chrome';
}

/* ---------- Reproductor ---------- */

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const FLECHA = 'M4 2 20 13.500 12.700 14.600 16.600 21.800 13.400 23.400 9.700 16.200 4 21Z';

function crearCursor(dedo) {
  if (dedo) return caja('dm-cursor es-dedo');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const trazo = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 26');
  trazo.setAttribute('d', FLECHA);
  svg.append(trazo);
  return caja('dm-cursor', svg);
}

// Repite la escena mientras siga a la vista. Sin animaciones si la persona las tiene apagadas.
async function reproducir(lienzo, { guion, dedo, sinCursor }) {
  const cursor = crearCursor(dedo);
  cursor.hidden = Boolean(sinCursor);
  lienzo.append(cursor);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const viva = () => lienzo.isConnected && lienzo.checkVisibility();
  const centro = (pieza) => {
    const a = pieza.getBoundingClientRect();
    const b = lienzo.getBoundingClientRect();
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };
  const mover = async (pieza, [x, y], ms) => {
    pieza.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.45, 0, 0.15, 1)` : 'none';
    pieza.style.transform = `translate(${x}px, ${y}px)`;
    if (ms) await espera(ms);
  };

  await new Promise((r) => requestAnimationFrame(r));
  if (quieto) {
    guion.forEach((g) => {
      g.a.classList.add('es-tocado');
      g.abre?.classList.add('es-visible');
    });
    mover(cursor, centro(guion.at(-1).a), 0);
    return;
  }
  while (viva()) {
    mover(cursor, [lienzo.clientWidth * 0.52, lienzo.clientHeight * 0.86], 0);
    await espera(350);
    for (const g of guion) {
      if (!viva()) return;
      await mover(cursor, centro(g.a), 750);
      if (!viva()) return;
      g.a.classList.add('es-tocado');
      for (let i = 0; i < (g.doble ? 2 : 1); i++) {
        cursor.animate([{ scale: 1 }, { scale: 0.72 }, { scale: 1 }], { duration: 220 });
        await espera(240);
      }
      if (g.hasta) {
        const [x, y] = centro(g.hasta);
        const [x0, y0] = centro(g.a);
        if (g.lleva) await mover(g.lleva, [x - x0, y - y0], 1100);
        else await mover(cursor, [x, y], 1100);
      }
      if (!viva()) return;
      g.abre?.classList.add('es-visible');
      await espera(520);
    }
    await espera(1900);
    lienzo.querySelectorAll('.es-tocado').forEach((p) => p.classList.remove('es-tocado'));
    guion.forEach((g) => {
      g.abre?.classList.remove('es-visible');
      if (g.lleva) mover(g.lleva, [0, 0], 0);
    });
    await espera(300);
  }
}

/* ---------- Camino fácil: un botón según lo que permite cada equipo ---------- */

// Archivo pequeño que solo abre TuGestor. Sirve en cualquier computadora y no lleva datos.
function descargarAcceso() {
  const enlace = ENLACE.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const hoja = `<!DOCTYPE html>\n<html lang="es">\n<meta charset="utf-8">\n<title>TuGestor</title>\n<meta http-equiv="refresh" content="0; url=${enlace}">\n<p><a href="${enlace}">Abrir TuGestor</a></p>\n</html>\n`;
  const url = URL.createObjectURL(new Blob([hoja], { type: 'text/html' }));
  const a = crear('a', { href: url, download: 'Abrir TuGestor.html' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// [texto del botón, aviso, acción, texto al terminar] o solo aviso si el equipo no deja
function caminoFacil(nombre, actual, hayAcceso, crearAcceso) {
  const esCelular = Object.hasOwn(CELULARES, nombre);
  if (nombre === actual) {
    if (nombre !== 'iPhone' && hayAcceso()) return ['Crear acceso directo ahora', 'o hazlo a mano', crearAcceso];
    if (!esCelular) return ['Descargar acceso directo', 'Pásalo de Descargas a tu escritorio. O hazlo a mano:', descargarAcceso, 'Listo, está en Descargas'];
    return [null, nombre === 'iPhone' ? 'El iPhone solo deja hacerlo a mano. Es rápido:' : 'Hazlo a mano:'];
  }
  if (EN_ARCHIVO || (esCelular && !EN_CELULAR)) return null;
  return ['Copiar dirección', `Pégala en ${nombre} y abre ahí esta guía. O hazlo a mano:`, () => navigator.clipboard.writeText(ENLACE), 'Dirección copiada'];
}

/* ---------- Vista ---------- */

export function vistaAcceso({ hayAcceso, crearAcceso, cerrar }) {
  const actual = equipoActual();
  const zona = caja('acd-zona');
  const botones = [];

  const tarjeta = (nombre) => {
    const b = crear(
      'button',
      { type: 'button', class: 'acd-equipo', 'data-aqui': nombre === actual, onclick: () => elegir(nombre) },
      logoDe(LOGOS[nombre], 'acd-logo'),
      crear('span', {}, nombre)
    );
    botones.push(b);
    return b;
  };
  const grupo = (titulo, nombres) =>
    crear('div', { class: 'acd-grupo', role: 'group', 'aria-label': titulo }, crear('span', { class: 'acd-rotulo' }, titulo), crear('div', { class: 'acd-fila' }, nombres.map(tarjeta)));

  function elegir(nombre) {
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === nombre)));
    const pasos = ORIGENES[nombre];
    let i = 0;
    const demo = crear('div', { class: 'acd-demo', role: 'img' });
    const sigue = crear('button', { type: 'button', class: 'ui-boton acd-sigue', onclick: () => (i < pasos.length - 1 ? ver(i + 1) : cerrar()) });
    const lista = pasos.map(([titulo, detalle], k) =>
      crear(
        'button',
        { type: 'button', class: 'ayuda-paso', onclick: () => ver(k) },
        crear('span', { class: 'ayuda-num', 'aria-hidden': 'true' }, String(k + 1)),
        crear('span', {}, crear('strong', {}, titulo), crear('span', { class: 'ui-nota' }, detalle))
      )
    );
    function ver(k) {
      i = k;
      const escena = pasos[k][3]();
      const lienzo = caja('dm-lienzo', ...escena.nodos);
      demo.replaceChildren(lienzo);
      demo.setAttribute('aria-label', `Demostración: ${pasos[k][0]}`);
      lista.forEach((b, n) => (n === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      sigue.textContent = k < pasos.length - 1 ? 'Siguiente paso' : 'Listo';
      reproducir(lienzo, escena);
    }
    const facil = caminoFacil(nombre, actual, hayAcceso, crearAcceso);
    const rotulo = crear('span', { 'aria-live': 'polite' }, facil?.[0] || '');
    zona.replaceChildren(
      demo,
      caja(
        'acd-lado',
        facil?.[0]
          ? crear(
              'button',
              {
                type: 'button',
                class: 'ui-boton boton-pasos acceso-ahora',
                onclick: async () => {
                  const [, , accion, listoTexto] = facil;
                  if (!listoTexto) cerrar();
                  try {
                    await accion();
                    if (listoTexto) rotulo.textContent = listoTexto;
                  } catch {
                    rotulo.textContent = 'No se pudo. Sigue los pasos';
                  }
                }
              },
              logoApp('acd-mini'),
              rotulo
            )
          : null,
        facil ? crear('p', { class: 'acd-o' }, facil[1]) : null,
        crear('ol', { class: 'ayuda-pasos' }, lista.map((b) => crear('li', {}, b))),
        sigue
      )
    );
    ver(0);
  }

  const nombres = Object.keys(ORIGENES);
  const celulares = Object.keys(CELULARES);
  const grupos = [grupo('En tu computadora', nombres.filter((n) => !celulares.includes(n))), grupo('En tu celular', celulares)]; // primero el equipo que se está usando
  const vista = [
    caja('acd-equipos', EN_CELULAR ? grupos.reverse() : grupos, crear('p', { class: 'acd-nota' }, crear('strong', {}, 'Ojo: '), EN_ARCHIVO ? 'tus cuentas viven en el navegador con el que abres el archivo.' : 'cada navegador guarda sus propias cuentas. Créalo donde ya las tienes.')),
    zona
  ];
  elegir(actual);
  return vista;
}
