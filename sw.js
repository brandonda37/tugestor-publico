// Guarda la app en el navegador para abrir al instante y sin Internet.
// Solo archivos de la app: nunca datos ni claves.
// CACHE_NAME y las listas las escribe herramientas/empaquetar.mjs. Si cambias un archivo a mano,
// cambia también CACHE_NAME: es lo que avisa a los navegadores que hay una versión nueva.
const CACHE_NAME = 'boveda-local-b608161a3d';
const NUCLEO = [
  './',
  './assets/avatares/abuela.svg',
  './assets/avatares/abuelo.svg',
  './assets/avatares/audifonos.svg',
  './assets/avatares/barba.svg',
  './assets/avatares/buho.webp',
  './assets/avatares/coleta.svg',
  './assets/avatares/conejo.webp',
  './assets/avatares/gato.webp',
  './assets/avatares/gorra.svg',
  './assets/avatares/heroe.svg',
  './assets/avatares/koala.webp',
  './assets/avatares/lentes.svg',
  './assets/avatares/leon.webp',
  './assets/avatares/mago.svg',
  './assets/avatares/ninja.svg',
  './assets/avatares/oso.webp',
  './assets/avatares/panda.webp',
  './assets/avatares/pinguino.webp',
  './assets/avatares/rana.webp',
  './assets/avatares/rizos.svg',
  './assets/avatares/zorro.webp',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/icon.svg',
  './assets/iconos/ajustes.svg',
  './assets/iconos/bancos.svg',
  './assets/iconos/casa.svg',
  './assets/iconos/comida.svg',
  './assets/iconos/compras.svg',
  './assets/iconos/correo.svg',
  './assets/iconos/escuela.svg',
  './assets/iconos/familia.svg',
  './assets/iconos/favoritas.svg',
  './assets/iconos/finanzas.svg',
  './assets/iconos/internet.svg',
  './assets/iconos/juegos.svg',
  './assets/iconos/marcas/claude.svg',
  './assets/iconos/marcas/copilot.svg',
  './assets/iconos/marcas/cursor.svg',
  './assets/iconos/marcas/deepseek.svg',
  './assets/iconos/marcas/disney.svg',
  './assets/iconos/marcas/gemini.svg',
  './assets/iconos/marcas/github-copilot.svg',
  './assets/iconos/marcas/gmail.svg',
  './assets/iconos/marcas/grok.svg',
  './assets/iconos/marcas/midjourney.svg',
  './assets/iconos/marcas/mistral.svg',
  './assets/iconos/marcas/openai.svg',
  './assets/iconos/marcas/outlook.svg',
  './assets/iconos/marcas/perplexity.svg',
  './assets/iconos/marcas/proton.svg',
  './assets/iconos/marcas/runway.svg',
  './assets/iconos/marcas/suno.svg',
  './assets/iconos/navegadores/android.svg',
  './assets/iconos/navegadores/apple.svg',
  './assets/iconos/navegadores/brave.svg',
  './assets/iconos/navegadores/chrome.svg',
  './assets/iconos/navegadores/edge.svg',
  './assets/iconos/navegadores/firefox.svg',
  './assets/iconos/navegadores/safari.svg',
  './assets/iconos/navegadores/windows.svg',
  './assets/iconos/negocio.svg',
  './assets/iconos/otros.svg',
  './assets/iconos/redes.svg',
  './assets/iconos/respaldos.svg',
  './assets/iconos/salud.svg',
  './assets/iconos/streaming.svg',
  './assets/iconos/todas.svg',
  './assets/iconos/trabajo.svg',
  './assets/iconos/tramites.svg',
  './assets/iconos/viajes.svg',
  './assets/portada/amazon.webp',
  './assets/portada/candado-abierto.webp',
  './assets/portada/candado.webp',
  './assets/portada/dropbox.webp',
  './assets/portada/fondo.webp',
  './assets/portada/gmail.webp',
  './assets/portada/google.webp',
  './assets/portada/halo-abierto.webp',
  './assets/portada/halo-error.webp',
  './assets/portada/instagram.webp',
  './assets/portada/logo.webp',
  './assets/portada/microsoft.webp',
  './assets/portada/paypal.webp',
  './assets/portada/tiktok.webp',
  './assets/portada/youtube.webp',
  './assets/temas/bosque.webp',
  './assets/temas/crepusculo.webp',
  './assets/temas/dunas.webp',
  './css/acceso.css',
  './css/app.css',
  './css/auth.css',
  './css/base.css',
  './css/celular.css',
  './index.html',
  './js/acceso.js',
  './js/auth.js',
  './js/ayuda.js',
  './js/candado.js',
  './js/crypto.js',
  './js/csv.js',
  './js/deteccion.js',
  './js/foto.js',
  './js/iconos.js',
  './js/main.js',
  './js/marcas.js',
  './js/membresias.js',
  './js/navegacion.js',
  './js/qr.js',
  './js/settings.js',
  './js/storage.js',
  './js/sugerencias.js',
  './js/utils.js',
  './js/vault.js',
  './manifest.json'
];
const EXTRAS = [
  './assets/ayuda/acceso.webp',
  './assets/ayuda/apartados.webp',
  './assets/ayuda/aspecto.webp',
  './assets/ayuda/bloqueo.webp',
  './assets/ayuda/copiar.webp',
  './assets/ayuda/datos.webp',
  './assets/ayuda/eliminar.webp',
  './assets/ayuda/empezar.webp',
  './assets/ayuda/guardar.webp',
  './assets/ayuda/importar.webp',
  './assets/ayuda/maestra.webp',
  './assets/ayuda/membresias.webp',
  './assets/ayuda/olvide.webp',
  './assets/ayuda/pasos/abrir-copia.webp',
  './assets/ayuda/pasos/acomodar.webp',
  './assets/ayuda/pasos/apartado.webp',
  './assets/ayuda/pasos/archivo.webp',
  './assets/ayuda/pasos/auto.webp',
  './assets/ayuda/pasos/avatar.webp',
  './assets/ayuda/pasos/bloquear.webp',
  './assets/ayuda/pasos/borrar-apartado.webp',
  './assets/ayuda/pasos/buscar.webp',
  './assets/ayuda/pasos/cambiar-clave.webp',
  './assets/ayuda/pasos/cambiar-usuario.webp',
  './assets/ayuda/pasos/clave-actual.webp',
  './assets/ayuda/pasos/clave-copia.webp',
  './assets/ayuda/pasos/clave-nueva.webp',
  './assets/ayuda/pasos/color.webp',
  './assets/ayuda/pasos/copia-antes.webp',
  './assets/ayuda/pasos/copiar.webp',
  './assets/ayuda/pasos/crear.webp',
  './assets/ayuda/pasos/datos.webp',
  './assets/ayuda/pasos/editar.webp',
  './assets/ayuda/pasos/elegir.webp',
  './assets/ayuda/pasos/elige-copia.webp',
  './assets/ayuda/pasos/eliminar.webp',
  './assets/ayuda/pasos/entrar.webp',
  './assets/ayuda/pasos/exportar.webp',
  './assets/ayuda/pasos/fechas.webp',
  './assets/ayuda/pasos/fondo.webp',
  './assets/ayuda/pasos/foto.webp',
  './assets/ayuda/pasos/guardar-cambios.webp',
  './assets/ayuda/pasos/guardar.webp',
  './assets/ayuda/pasos/hoja.webp',
  './assets/ayuda/pasos/intentos.webp',
  './assets/ayuda/pasos/lista.webp',
  './assets/ayuda/pasos/logos.webp',
  './assets/ayuda/pasos/modo.webp',
  './assets/ayuda/pasos/nueva.webp',
  './assets/ayuda/pasos/nuevo-apartado.webp',
  './assets/ayuda/pasos/olvide.webp',
  './assets/ayuda/pasos/pegar.webp',
  './assets/ayuda/pasos/pista.webp',
  './assets/ayuda/pasos/plazo.webp',
  './assets/ayuda/pasos/reemplazar.webp',
  './assets/ayuda/pasos/respaldos.webp',
  './assets/ayuda/pasos/salir.webp',
  './assets/ayuda/pasos/usuario.webp',
  './assets/ayuda/pasos/vence.webp',
  './assets/ayuda/pasos/ver.webp',
  './assets/ayuda/pasos/vista-previa.webp',
  './assets/ayuda/perfil.webp',
  './assets/ayuda/problemas.webp',
  './assets/ayuda/recuperar.webp',
  './assets/ayuda/respaldo.webp',
  './assets/ayuda/usuarios.webp',
  './assets/portada/candado-animacion.webp'
];

// 'no-cache': pregunta al servidor y solo baja lo que cambió
const pedir = (u) => new Request(u, { cache: 'no-cache' });

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(NUCLEO.map(pedir)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('boveda-local') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La página avisa cuando ya cargó: entonces se guardan las imágenes de la ayuda
self.addEventListener('message', (event) => {
  if (event.data !== 'extras') return;
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const u of EXTRAS) {
        if (!(await cache.match(u))) await cache.add(pedir(u)).catch(() => {});
      }
    })
  );
});

// Todo sale de la misma versión guardada, sin mezclar archivos viejos y nuevos
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true }))
      .then((guardado) => guardado || fetch(req))
  );
});
