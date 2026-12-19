// Candado 3D de la portada: se abre al entrar y se resiste cuando la contraseña es incorrecta.
// Dibuja en un <canvas> los cuadros de candado-animacion.webp y mezcla los vecinos,
// así el movimiento va a la velocidad de la pantalla y no a saltos.

const CUADROS = 66;
const COLUMNAS = 11;
const FIN_SUBIDA = 21 / 65; // hasta aquí el arco sube; después gira hacia afuera
const CUADRO = { ancho: 522, alto: 333 };
const MARGEN = 9; // orilla que no se dibuja: ahí se cuela un poco del cuadro vecino al comprimir
// Zona del candado que cambia (sin la orilla), en píxeles del lienzo de 1400 x 1400
const ZONA = { x: 112, y: 70, ancho: 784, alto: 490 };

const ABRIR = { pausa: 60, subir: 360, girar: 600, lucir: 100 };
const ERROR_MS = 1500;

const entre01 = (n) => Math.min(1, Math.max(0, n));
const suave = (n) => n * n * n * (n * (6 * n - 15) + 10);

export function crearCandado(raiz) {
  const lienzo = raiz.querySelector('canvas');
  const cerrado = raiz.querySelector('.candado-cerrado');
  const ctx = lienzo.getContext('2d');
  let hoja = null;
  let carga = null;
  let turno = 0; // cada animación nueva cancela a la anterior

  async function cargar() {
    const img = new Image();
    img.fetchPriority = 'low'; // primero lo que se ve
    img.src = './assets/portada/candado-animacion.webp';
    await Promise.all([img.decode(), cerrado.decode()]);
    return createImageBitmap(img);
  }

  function preparar() {
    if (hoja || carga || !raiz.offsetWidth) return; // en celulares no se ve: no se descarga
    carga = cargar()
      .then((mapa) => {
        hoja = mapa;
      })
      .catch(() => {}) // sin la hoja, el CSS cambia directo a la imagen abierta
      .finally(() => {
        carga = null;
      });
  }

  function dibujar(avance) {
    const pos = entre01(avance) * (CUADROS - 1);
    const base = Math.floor(pos);
    const { x, y, ancho, alto } = ZONA;
    const poner = (n) =>
      ctx.drawImage(
        hoja,
        (n % COLUMNAS) * CUADRO.ancho + MARGEN,
        Math.floor(n / COLUMNAS) * CUADRO.alto + MARGEN,
        CUADRO.ancho - 2 * MARGEN,
        CUADRO.alto - 2 * MARGEN,
        x,
        y,
        ancho,
        alto
      );
    ctx.globalAlpha = 1;
    ctx.clearRect(x, y, ancho, alto);
    poner(base);
    if (pos > base) {
      ctx.globalAlpha = pos - base;
      poner(base + 1);
      ctx.globalAlpha = 1;
    }
  }

  // Llama a paso(ms) en cada cuadro de la pantalla. Devuelve false si otra animación la reemplazó.
  function animar(duracion, paso, cortar) {
    const mio = ++turno;
    return new Promise((listo) => {
      let inicio = null;
      const tic = (ahora) => {
        if (mio !== turno) return listo(false);
        inicio ??= ahora;
        const ms = ahora - inicio;
        if (ms >= duracion || cortar?.()) return listo(true);
        paso(ms);
        requestAnimationFrame(tic);
      };
      requestAnimationFrame(tic);
    });
  }

  function empezar(clase) {
    raiz.classList.remove('is-error', 'is-opening', 'is-open');
    void raiz.offsetWidth; // reinicia las animaciones de CSS
    raiz.classList.add(clase);
    if (!hoja) return;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(cerrado, 0, 0, lienzo.width, lienzo.height);
    dibujar(0);
    raiz.classList.add('usa-lienzo');
  }

  function reposo() {
    turno++;
    raiz.classList.remove('is-error', 'is-opening', 'is-open', 'usa-lienzo');
  }

  async function error() {
    empezar('is-error');
    // Tres intentos de abrirse, cada uno más débil
    const terminada = await animar(ERROR_MS, (ms) => {
      if (!hoja) return;
      const t = ms / ERROR_MS;
      dibujar(0.11 * Math.sin(Math.PI * 3 * t) ** 2 * (1 - t) ** 1.5);
    });
    if (terminada) reposo();
  }

  // cortar(): si devuelve true, termina antes (la persona no quiso esperar)
  async function abrir(cortar) {
    empezar('is-opening');
    const { pausa, subir, girar, lucir } = ABRIR;
    await animar(
      pausa + subir + girar + lucir,
      (ms) => {
        const sube = suave(entre01((ms - pausa) / subir));
        const gira = suave(entre01((ms - pausa - subir) / girar));
        if (hoja) dibujar(FIN_SUBIDA * sube + (1 - FIN_SUBIDA) * gira);
        if (ms > pausa + subir + girar || (!hoja && ms > pausa)) raiz.classList.add('is-open');
      },
      cortar
    );
  }

  // Libera la memoria de la hoja mientras la portada no se ve
  function soltar() {
    reposo();
    hoja?.close();
    hoja = null;
  }

  return { abrir, error, preparar, reposo, soltar, visible: () => raiz.offsetWidth > 0 };
}
