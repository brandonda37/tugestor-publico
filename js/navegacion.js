// Flecha "atrás" y "adelante" del navegador y del ratón: regresan al apartado anterior en vez de salir.
// En el historial solo se guarda un número ({ i }). Los nombres de los apartados quedan en memoria.

const TOPE_MS = 1000; // por si el navegador no avisa que ya se movió

export function crearNavegacion({ mostrar, activa, cerrarEncima, puedeIr, alInicio }) {
  let rutas = [];
  let pos = -1; // -1 = portada
  let cola = Promise.resolve(); // los movimientos del historial van de uno en uno
  let movimiento = null;

  const actual = () => (Number.isInteger(history.state?.i) ? history.state.i : -1);
  const encolar = (tarea) => {
    cola = cola.then(tarea);
  };

  function moverA(i) {
    if (actual() === i) return null;
    return new Promise((listo) => {
      const fin = () => {
        clearTimeout(tope);
        movimiento = null;
        listo();
      };
      const tope = setTimeout(fin, TOPE_MS);
      movimiento = { i, fin };
      history.go(i - actual());
    });
  }

  function abrir(ruta) {
    if (JSON.stringify(ruta) !== JSON.stringify(rutas[pos])) {
      rutas.length = pos + 1;
      rutas.push(ruta);
      pos += 1;
      const i = pos;
      encolar(() => history.pushState({ i }, ''));
    }
    mostrar(ruta);
  }

  function irA(i) {
    if (!rutas[i]) return;
    pos = i;
    encolar(() => moverA(i));
    mostrar(rutas[i]);
  }

  function cerrar() {
    rutas = [];
    pos = -1;
    encolar(() => moverA(-1));
  }

  window.addEventListener('popstate', async () => {
    const i = actual();
    if (movimiento) {
      if (i === movimiento.i) movimiento.fin();
      else history.go(movimiento.i - i);
      return;
    }
    if (!activa()) return encolar(() => moverA(-1));
    const seQueda = () => encolar(() => moverA(pos));
    if (cerrarEncima()) return seQueda();
    if (!rutas[i]) {
      seQueda();
      if (i < 0) alInicio();
      return;
    }
    const permiso = puedeIr(rutas[pos], rutas[i]);
    if (permiso !== true) {
      seQueda();
      if (await permiso) irA(i);
      return;
    }
    pos = i;
    mostrar(rutas[i]);
  });

  encolar(() => moverA(-1)); // tras recargar a media sesión se vuelve a la portada

  return {
    abrir,
    irA,
    cerrar,
    iniciar(ruta) {
      cerrar();
      abrir(ruta);
    },
    // Regresa a la última ruta que cumpla la condición. Si no hay, abre siNo o va al inicio.
    volverA(condicion, siNo) {
      const i = rutas.slice(0, pos).findLastIndex(condicion);
      if (i < 0 && siNo) abrir(siNo);
      else irA(Math.max(0, i));
    }
  };
}
