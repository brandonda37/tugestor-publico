// Foto de perfil: se elige, se encuadra en un círculo y sale como JPEG cuadrado pequeño.
// Nunca se estira: la imagen siempre cubre el círculo completo. Todo ocurre en memoria.
import { $, onBackdropClick, showToast } from './utils.js';

const LADO = 320; // tamaño final en píxeles
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_ZOOM = 4;

// Solo se aceptan imágenes propias (data:) de tamaño razonable; un respaldo alterado no cuela otra cosa.
export const fotoValida = (v) =>
  typeof v === 'string' && v.length < 400000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

export function initPhotoEditor({ onReady }) {
  const modal = $('photoModal');
  const lienzo = $('photoCanvas');
  const zoom = $('photoZoom');
  const archivo = $('photoFileInput');
  const x = lienzo.getContext('2d');
  const dedos = new Map();
  let imagen = null;
  let vista = { x: 0, y: 0, z: 1 }; // centro (en fracción del lienzo) y acercamiento
  let regreso = null;

  // Medidas para cubrir el cuadrado sin deformar y sin dejar huecos
  function medidas(lado) {
    const escala = (lado / Math.min(imagen.width, imagen.height)) * vista.z;
    const w = imagen.width * escala;
    const h = imagen.height * escala;
    const tope = (largo) => (largo - lado) / 2 / lado;
    vista.x = Math.min(tope(w), Math.max(-tope(w), vista.x));
    vista.y = Math.min(tope(h), Math.max(-tope(h), vista.y));
    return [(lado - w) / 2 + vista.x * lado, (lado - h) / 2 + vista.y * lado, w, h];
  }

  function dibujar(ctx = x, lado = lienzo.width) {
    if (!imagen) return;
    ctx.fillStyle = '#1B1530';
    ctx.fillRect(0, 0, lado, lado);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagen, ...medidas(lado));
  }

  function acercar(z) {
    const nuevo = Math.min(MAX_ZOOM, Math.max(1, z));
    vista.x *= nuevo / vista.z;
    vista.y *= nuevo / vista.z;
    vista.z = nuevo;
    zoom.value = String(Math.round(nuevo * 100));
    dibujar();
  }

  function cerrar() {
    if (modal.hidden) return;
    modal.hidden = true;
    imagen?.close?.();
    imagen = null;
    dedos.clear();
    x.clearRect(0, 0, lienzo.width, lienzo.height);
    if (regreso?.isConnected) regreso.focus({ preventScroll: true });
  }

  async function abrir(file) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      showToast('Esa imagen pesa demasiado. Elige una de menos de 25 MB.');
      return;
    }
    let nueva;
    try {
      nueva = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      showToast('No se pudo abrir esa imagen. Usa una foto JPG, PNG o WebP.', 6000);
      return;
    }
    if (!$('photoOwner').checkVisibility()) {
      nueva.close(); // se bloqueó la app mientras se abría
      return;
    }
    imagen?.close?.();
    imagen = nueva;
    regreso = document.activeElement;
    vista = { x: 0, y: 0, z: 1 };
    modal.hidden = false;
    acercar(1);
    lienzo.focus({ preventScroll: true });
  }

  archivo.addEventListener('change', () => {
    const [file] = archivo.files;
    archivo.value = '';
    abrir(file);
  });

  zoom.addEventListener('input', () => acercar(Number(zoom.value) / 100));
  lienzo.addEventListener('wheel', (e) => {
    e.preventDefault();
    acercar(vista.z * Math.exp(-e.deltaY / 400));
  }, { passive: false });

  const separacion = () => {
    const [a, b] = [...dedos.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  lienzo.addEventListener('pointerdown', (e) => {
    lienzo.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  lienzo.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    const previa = dedos.size === 2 ? separacion() : 0;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ancho = lienzo.clientWidth * dedos.size;
    vista.x += (e.clientX - antes.x) / ancho;
    vista.y += (e.clientY - antes.y) / ancho;
    if (previa) acercar((vista.z * separacion()) / previa);
    else dibujar();
  });
  ['pointerup', 'pointercancel'].forEach((t) => lienzo.addEventListener(t, (e) => dedos.delete(e.pointerId)));

  lienzo.addEventListener('keydown', (e) => {
    const mov = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (mov) {
      vista.x += mov[0] * 0.03;
      vista.y += mov[1] * 0.03;
      dibujar();
    } else if (e.key === '+' || e.key === '-') acercar(vista.z * (e.key === '+' ? 1.1 : 1 / 1.1));
    else return;
    e.preventDefault();
  });

  $('btnPhotoUse').addEventListener('click', () => {
    if (!imagen) return;
    const salida = document.createElement('canvas');
    salida.width = LADO;
    salida.height = LADO;
    dibujar(salida.getContext('2d'), LADO);
    const datos = salida.toDataURL('image/jpeg', 0.86);
    cerrar();
    onReady(datos);
  });
  ['btnPhotoCancel', 'btnClosePhoto'].forEach((id) => $(id).addEventListener('click', cerrar));
  onBackdropClick(modal, cerrar);

  // También se puede soltar una imagen sobre el retrato
  const zona = $('photoOwner');
  zona.addEventListener('dragover', (e) => {
    e.preventDefault();
    zona.classList.add('es-destino');
  });
  zona.addEventListener('dragleave', () => zona.classList.remove('es-destino'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('es-destino');
    abrir(e.dataTransfer.files[0]);
  });

  return { elegir: () => archivo.click(), cerrar, abierto: () => !modal.hidden };
}
