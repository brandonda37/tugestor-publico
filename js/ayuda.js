// Centro de ayuda. Todo el contenido vive aquí: al cambiar una función de la app,
// actualiza su tema, la fecha de ACTUALIZADA y agrega una línea en NOVEDADES.
// Cada tema tiene un dibujo 3D (assets/ayuda/<id>.webp) y cada paso, una imagen:
// 'pasos/x' es una captura de la app (se regeneran con ../herramientas/capturas-ayuda.mjs)
// y un nombre solo es uno de los dibujos.
import { $, crear, onBackdropClick, plain } from './utils.js';
import { ORIGENES, vistaAcceso } from './acceso.js';

export const ACTUALIZADA = '18 de diciembre de 2026';

export const NOVEDADES = [
  ['18 dic 2026', 'Mejor en el celular: Ajustes con menú grande, botones más fáciles de tocar y sin acercarse al escribir.'],
  ['18 dic 2026', 'Carga más rápido y se actualiza sola: ya no hace falta recargar.'],
  ['18 dic 2026', 'Agregar un usuario ya no te saca de tu sesión, y puedes regresar si lo tocaste por error.'],
  ['18 dic 2026', 'Tu contraseña maestra puede ser la que quieras, sin mínimo de letras.'],
  ['18 dic 2026', '"Nueva cuenta" muestra primero los logotipos, ordenados por categoría.'],
  ['18 dic 2026', 'Acceso directo: un botón fácil en más navegadores y un código QR para abrirlo en tu celular.'],
  ['18 dic 2026', 'Acceso directo: elige por logotipo y mira una demostración animada de cada paso.'],
  ['18 dic 2026', 'Acceso directo también para el archivo de PC, y pasos para Edge y Firefox.'],
  ['18 dic 2026', 'Seguridad explica dónde se guardan tus datos.'],
  ['18 dic 2026', 'Tu copia ya no deja ver tu nombre ni tu correo, y antes de descargarla eliges si se ve tu pista.'],
  ['18 dic 2026', 'Más protección: la página no puede conectarse a ningún servidor.'],
  ['18 dic 2026', '"Instalar app" ahora es "Acceso directo", con pasos para computadora, iPhone y Android.'],
  ['18 dic 2026', 'Seguridad explica cada opción y tiene sus pasos con imágenes.'],
  ['18 dic 2026', 'Respaldos explica qué guarda cada botón y tiene pasos para Chrome, Brave, Mac, Excel y Word.'],
  ['18 dic 2026', 'En Usuarios, "¿Cómo la usas?" se guarda al momento, para cada usuario, y cambia la portada.'],
  ['18 dic 2026', 'La flecha "atrás" del ratón y del navegador te regresa al apartado anterior.'],
  ['18 dic 2026', 'El candado abre más rápido al entrar.'],
  ['18 dic 2026', 'Personajes nuevos para tu perfil: abuela, ninja, mago y más.'],
  ['18 dic 2026', 'Fondos que cuidan la vista: Oscuro, Crepúsculo, Bosque y Dunas.'],
  ['18 dic 2026', 'Sube tu foto de perfil o elige un avatar.'],
  ['18 dic 2026', 'La ayuda ahora tiene una imagen en cada paso.'],
  ['18 dic 2026', 'Ajustes nuevo, con explicaciones claras, y este centro de ayuda.'],
  ['18 dic 2026', 'Portada TuGestor con el candado que se abre al entrar.'],
  ['18 dic 2026', 'Respaldos ahora está dentro de Ajustes, hasta abajo del menú.'],
  ['18 dic 2026', 'Fechas de compra y de vencimiento para membresías de streaming y de trabajo.']
];

// Pasos que se repiten al traer cuentas de otro lado
const FINAL_IMPORTAR = [
  ['Revisa y toca "Importar"', 'Verás la lista antes de guardar. Quita la palomita de las que no quieras.', 'pasos/vista-previa'],
  ['Borra el archivo original', 'Ahí tus contraseñas se leen sin protección. Vacía también la papelera.', 'eliminar']
];
const deArchivo = (titulo, texto, imagen = 'importar') => [
  [titulo, texto, imagen],
  ['Ábrela aquí', 'En Ajustes → Respaldos toca "Importar una lista" y luego "Abrir archivo CSV / TXT". Busca el archivo en Descargas.', 'pasos/archivo'],
  ...FINAL_IMPORTAR
];

// origenes (opcional): varias listas de pasos, con un botón para cada una.
// pasos: [título, texto, imagen]. ir: panel de Ajustes o "inicio".
export const TEMAS = [
  {
    id: 'empezar', grupo: 'Usar la app',
    titulo: 'Primeros pasos', resumen: 'De cero a tu primera cuenta guardada',
    pasos: [
      ['Crea tu usuario', 'En la portada toca "Crear una cuenta" y elige tu contraseña maestra.', 'pasos/crear'],
      ['Elige un apartado', 'Correo, Bancos, Redes, Streaming... Son los círculos de la pantalla "¿Qué necesitas?".', 'pasos/apartado'],
      ['Guarda una cuenta', 'Toca el logotipo del servicio o "Nueva cuenta", escribe tus datos y guarda.', 'pasos/logos'],
      ['Descarga una copia', 'En Ajustes → Respaldos. Así no pierdes nada si cambias de computadora.', 'pasos/exportar']
    ],
    avisos: [['ojo', 'Tu contraseña maestra no se puede recuperar. Elige una que recuerdes y deja una pista.']],
    ir: ['inicio', 'Ir a mis apartados']
  },
  {
    id: 'guardar', grupo: 'Usar la app',
    titulo: 'Guardar una cuenta', resumen: 'Agregar, editar y borrar',
    pasos: [
      ['Abre un apartado y toca "Nueva cuenta"', 'También puedes hacerlo desde "Todas".', 'pasos/nueva'],
      ['Elige el logotipo', 'Arriba cambias de categoría. Si no está el tuyo, toca "Otra cuenta" y escribe el nombre.', 'pasos/elegir'],
      ['Escribe tus datos', 'El nombre y la categoría ya vienen puestos. "Generar" crea una contraseña segura por ti.', 'pasos/datos'],
      ['Guarda', 'La cuenta queda cifrada en este navegador.', 'pasos/guardar']
    ],
    avisos: [['tip', 'Para editar o borrar, toca el lápiz de la tarjeta. Con la estrella la mandas a Favoritas.']],
    ir: ['inicio', 'Ir a mis apartados']
  },
  {
    id: 'copiar', grupo: 'Usar la app',
    titulo: 'Usar una contraseña', resumen: 'Copiarla, verla y buscarla',
    pasos: [
      ['Busca la cuenta', 'Entra a su apartado o escribe en el buscador.', 'pasos/buscar'],
      ['Toca "Contraseña"', 'Se copia. Ve al sitio y pégala con Cmd + V en Mac o Ctrl + V en Windows.', 'pasos/copiar'],
      ['¿Quieres verla?', 'Toca el ojo. Vuelve a tocarlo para ocultarla.', 'pasos/ver']
    ],
    avisos: [['tip', 'A los 30 segundos la app intenta borrar la contraseña copiada, para que nadie más la pegue.']],
    ir: ['inicio', 'Ir a mis apartados']
  },
  {
    id: 'apartados', grupo: 'Usar la app',
    titulo: 'Apartados', resumen: 'Crear los tuyos y ordenar',
    pasos: [
      ['Crea uno', 'En "¿Qué necesitas?" toca el círculo "Nuevo" y ponle nombre, por ejemplo Escuela.', 'pasos/nuevo-apartado'],
      ['Mueve una cuenta', 'Toca su lápiz y elige otro apartado.', 'pasos/editar'],
      ['Borra uno tuyo', 'Ábrelo y elige eliminar apartado. Sus cuentas no se pierden: pasan a "Otros".', 'pasos/borrar-apartado']
    ],
    avisos: [
      ['tip', 'La flecha "atrás" del ratón o del navegador te regresa a donde estabas.'],
      ['tip', 'Los apartados que vienen con la app, como Correo o Bancos, no se pueden borrar.']
    ],
    ir: ['inicio', 'Ir a mis apartados']
  },
  {
    id: 'membresias', grupo: 'Usar la app',
    titulo: 'Membresías', resumen: 'Saber cuándo vence Netflix o ChatGPT',
    pasos: [
      ['Crea o edita la cuenta', 'En Streaming y Trabajo aparecen las fechas de compra y de vencimiento.', 'pasos/fechas'],
      ['Pon las fechas', 'O toca un plazo rápido para que calcule el vencimiento.', 'pasos/plazo'],
      ['Revisa la tarjeta', 'Te dice cuántos días quedan. Puedes ordenar por "Caducan primero".', 'pasos/vence']
    ],
    avisos: [['ojo', 'TuGestor no renueva ni cancela membresías, y solo avisa mientras la tienes abierta.']],
    ir: ['inicio', 'Ir a mis apartados']
  },
  {
    id: 'perfil', grupo: 'Usar la app',
    titulo: 'Mi foto o mi avatar', resumen: 'Ponerle tu cara a la app',
    pasos: [
      ['Ve a Ajustes → Perfil', 'Toca "Subir mi foto", o arrastra una imagen sobre el círculo.', 'pasos/foto'],
      ['Acomódala', 'Arrástrala y acércala hasta que quede como quieres. Nunca se estira.', 'pasos/acomodar'],
      ['¿Prefieres un avatar?', 'Elige un animal o un personaje de la lista. Puedes cambiar cuando quieras.', 'pasos/avatar'],
      ['Toca "Guardar"', 'Está en la barra que aparece abajo.', 'pasos/guardar-cambios']
    ],
    avisos: [['tip', 'Tu foto se guarda protegida y no sale de este navegador. Antes de entrar se ve tu avatar, no tu foto.']],
    ir: ['sec-perfil', 'Ir a Perfil']
  },
  {
    id: 'aspecto', grupo: 'Usar la app',
    titulo: 'Fondo y colores', resumen: 'Ponla a tu gusto',
    pasos: [
      ['Elige un fondo', 'En Ajustes → Aspecto: Oscuro, Crepúsculo, Bosque o Dunas.', 'pasos/fondo'],
      ['Elige el color y la letra', 'Cambia el color de los botones y el tamaño del texto. Lo ves al momento.', 'pasos/color'],
      ['Toca "Guardar"', 'Está en la barra que aparece abajo. Si no te gustó, toca "Descartar".', 'pasos/guardar-cambios']
    ],
    avisos: [['tip', 'Los cuatro fondos son oscuros para no cansar la vista. La portada siempre es morada.']],
    ir: ['sec-aspecto', 'Ir a Aspecto']
  },
  {
    id: 'maestra', grupo: 'Seguridad',
    titulo: 'Contraseña maestra', resumen: 'Qué es y cómo cambiarla',
    pasos: [
      ['Escribe la que usas hoy', 'En Ajustes → Seguridad, en la tarjeta "Mi contraseña maestra". Es la misma con la que entras.', 'pasos/clave-actual'],
      ['Escribe la nueva dos veces', 'Puede ser la que quieras. Si es larga, cuesta más adivinarla: por ejemplo tres palabras y un número.', 'pasos/clave-nueva'],
      ['Toca "Cambiar contraseña"', 'Se cambia al momento: no hace falta tocar "Guardar". La próxima vez entras con la nueva.', 'pasos/cambiar-clave'],
      ['Descarga una copia nueva', 'Tus copias anteriores siguen abriendo con la contraseña vieja.', 'pasos/exportar']
    ],
    avisos: [
      ['tip', 'Es la llave de todo y no se guarda en ningún lado.'],
      ['ojo', 'No uses la misma de tu correo ni la compartas. Si la olvidas, nadie puede recuperarla.']
    ],
    ir: ['sec-seguridad', 'Ir a Seguridad']
  },
  {
    id: 'olvide', grupo: 'Seguridad',
    titulo: 'Olvidé mi contraseña', resumen: 'La pista y qué puedes hacer',
    pasos: [
      ['Antes: deja una pista', 'En Ajustes → Seguridad escribe una frase que solo tú entiendas y toca "Guardar". No pongas tu contraseña.', 'pasos/pista'],
      ['Si la olvidas, mira tu pista', 'En la portada toca "¿Olvidaste tu contraseña?" y escribe tu correo o usuario.', 'pasos/olvide'],
      ['Prueba con calma', 'Tienes 10 intentos. Si se acaban, espera 60 segundos y vuelves a tener 10.', 'pasos/intentos'],
      ['Si no la recuerdas', 'Nadie puede abrir tus datos, tampoco nosotros. Puedes crear otro usuario y empezar de nuevo.', 'olvide']
    ],
    avisos: [['tip', '¿Tienes una copia con una contraseña anterior que sí recuerdas? Crea un usuario y ábrela desde Respaldos.']]
  },
  {
    id: 'bloqueo', grupo: 'Seguridad',
    titulo: 'Bloquear la app', resumen: 'Protección automática y a mano',
    pasos: [
      ['Enciende la protección', 'En Ajustes → Seguridad. "Bloquear si no la uso" cierra la app a los 5 minutos. "Tapar contraseñas" las vuelve puntos si cambias de pestaña.', 'pasos/auto'],
      ['Toca "Guardar"', 'La barra aparece abajo al encender o apagar algo.', 'pasos/guardar-cambios'],
      ['O bloquéala tú', 'Toca "Bloquear", arriba a la derecha, cuando te levantes. Tus cuentas quedan guardadas.', 'pasos/bloquear'],
      ['Para volver', 'Escribe tu contraseña maestra.', 'pasos/entrar']
    ],
    avisos: [['tip', 'Cerrar la pestaña o recargar la página también cierra tu sesión.']],
    ir: ['sec-seguridad', 'Ir a Seguridad']
  },
  {
    id: 'datos', grupo: 'Seguridad',
    titulo: '¿Dónde están mis datos?', resumen: 'Quién puede verlos y quién no',
    pasos: [
      ['En tu navegador, no en la página', 'Aunque uses la página web, tus cuentas se guardan en tu navegador. No se mandan a Internet y no usamos cookies.', 'datos'],
      ['Van cifradas', 'Sin tu contraseña maestra no se pueden leer, ni siquiera quien publica la página. Tampoco en la copia que descargas.', 'bloqueo'],
      ['Cada equipo guarda lo suyo', 'Si entras desde otro navegador o desde tu celular, empiezas sin cuentas. Llévalas con tu copia.', 'recuperar'],
      ['Esto sí se puede leer', 'En este navegador: tu nombre, tu correo y tu pista, porque se usan antes de entrar.', 'usuarios']
    ],
    avisos: [['ojo', 'Si borras los datos de navegación o usas una ventana privada, tus cuentas se pierden. Safari también puede borrarlas si no abres la página en 7 días. Ten siempre una copia.']],
    ir: ['sec-respaldos', 'Ir a Respaldos']
  },
  {
    id: 'respaldo', grupo: 'Tus datos y equipos',
    titulo: 'Guardar una copia', resumen: 'Qué se descarga y dónde guardarlo',
    pasos: [
      ['Toca "Descargar mi copia"', 'Está en Ajustes → Respaldos. Se descarga todo lo tuyo: cuentas, contraseñas, notas, fechas, apartados, foto y ajustes.', 'pasos/exportar'],
      ['Elige si se ve tu pista', '"No, todo oculto" es la más segura. Con "Sí", cualquiera que tenga el archivo puede leer tu pista. Luego toca "Descargar".', 'pasos/elige-copia'],
      ['Guárdala en otro lugar', 'Llega a Descargas y termina en .vault.json. Pásala a una USB o a tu nube: si la computadora falla, ahí seguirá.', 'respaldo'],
      ['Cuando la necesites', 'Entra a TuGestor y toca "Abrir mi copia". Con doble clic no se abre.', 'pasos/abrir-copia']
    ],
    avisos: [
      ['tip', 'La copia no se actualiza sola: descarga otra cuando agregues o cambies cuentas.'],
      ['ojo', 'Para abrirla necesitas tu contraseña maestra de ese día. No incluye las cuentas de otros usuarios.']
    ],
    ir: ['sec-respaldos', 'Ir a Respaldos']
  },
  {
    id: 'recuperar', grupo: 'Tus datos y equipos',
    titulo: 'Recuperar mis cuentas', resumen: 'Computadora nueva o navegador borrado',
    pasos: [
      ['Entra a TuGestor', '¿Computadora nueva o navegador borrado? Primero crea un usuario con el mismo correo de antes.', 'pasos/crear'],
      ['Toca "Abrir mi copia"', 'En Ajustes → Respaldos. Elige el archivo que te dio "Descargar mi copia": termina en .vault.json.', 'pasos/abrir-copia'],
      ['Escribe la contraseña de esa copia', 'Es la contraseña maestra que usabas el día que la descargaste.', 'pasos/clave-copia'],
      ['Toca "Reemplazar"', 'Tus cuentas vuelven como estaban ese día.', 'pasos/reemplazar']
    ],
    avisos: [['ojo', 'Reemplaza, no suma: las cuentas que agregaste después de esa copia se pierden. Si tienes nuevas, descarga antes otra copia.']],
    ir: ['sec-respaldos', 'Ir a Respaldos']
  },
  {
    id: 'importar', grupo: 'Tus datos y equipos',
    titulo: 'Traer cuentas de otro lado', resumen: 'Chrome, Brave, Mac, Excel o Word',
    origenes: {
      Chrome: deArchivo('Descarga tu lista de Chrome', 'Menú de tres puntos → Contraseñas y autocompletar → Administrador de contraseñas de Google → Configuración. En "Exportar contraseñas" toca "Descargar archivo".'),
      Brave: deArchivo('Descarga tu lista de Brave', 'Menú → Contraseñas y autocompletar → Administrador de contraseñas → Configuración. En "Exportar contraseñas" toca "Descargar archivo".'),
      'Mac o iPhone': deArchivo('Descarga tu lista de Apple', 'En tu Mac abre la app Contraseñas → menú Archivo → Exportar todas las contraseñas. ¿Las tienes en el iPhone? Hazlo en una Mac con tu misma cuenta de Apple.'),
      Excel: deArchivo('Prepara tu hoja', 'Primera fila: sitio, correo, usuario, clave. Después, una cuenta por fila. Guárdala con Archivo → Guardar como → CSV UTF-8.', 'pasos/hoja'),
      Word: [
        ['Copia tu tabla', 'Primera fila: sitio, correo, usuario, clave. Selecciona toda la tabla y cópiala con Cmd + C en Mac o Ctrl + C en Windows.', 'pasos/hoja'],
        ['Pégala aquí', 'En Ajustes → Respaldos toca "Importar una lista", pega la tabla en el cuadro y toca "Ver vista previa".', 'pasos/pegar'],
        ...FINAL_IMPORTAR
      ]
    },
    get pasos() {
      return Object.values(this.origenes)[0];
    },
    avisos: [['tip', 'Se suman a las que ya tienes. Las que no traen categoría llegan a "Otros" y luego la app te ayuda a moverlas.']],
    ir: ['sec-respaldos', 'Ir a Respaldos']
  },
  {
    id: 'eliminar', grupo: 'Tus datos y equipos',
    titulo: 'Salir o eliminar mi cuenta', resumen: 'Qué se borra y qué no',
    pasos: [
      ['¿Solo quieres salir?', 'Usa "Bloquear". No se borra nada.', 'pasos/salir'],
      ['¿Quieres borrarla?', 'Primero descarga una copia, por si cambias de opinión.', 'pasos/copia-antes'],
      ['Elimínala', 'En Ajustes → Salir o eliminar cuenta, escribe "eliminar" y confirma.', 'pasos/eliminar']
    ],
    avisos: [
      ['ojo', 'Se borran tu usuario y las contraseñas guardadas en este navegador. Sin una copia no se pueden recuperar.'],
      ['tip', 'Tus cuentas de Netflix, Gmail o tu banco siguen funcionando igual.']
    ],
    ir: ['sec-peligro', 'Ir a Salir o eliminar']
  },
  {
    id: 'usuarios', grupo: 'Tus datos y equipos',
    titulo: 'Compartir la computadora', resumen: 'Varios usuarios o espacios',
    pasos: [
      ['Agrega un usuario', 'En Ajustes → Usuarios toca "Agregar usuario". Tu sesión sigue abierta, y si fue por error toca "Regresar a mi sesión".', 'pasos/usuario'],
      ['Elige cómo la usas', '"Solo yo" te espera con tu usuario escrito. "Varias personas" deja la portada vacía. "Varios espacios" muestra botones para elegir, por ejemplo Personal o Trabajo.', 'pasos/modo'],
      ['Cambia de usuario', 'Bloquea la app y entra con el otro, o toca "Cambiar a este".', 'pasos/cambiar-usuario']
    ],
    avisos: [['tip', 'La opción se guarda al tocarla y solo para tu usuario. La portada usa la del último que entró.'], ['ojo', 'Nadie ve las cuentas de otro, pero quien use esta computadora sí puede borrar un usuario. Ten tu copia.']],
    ir: ['sec-usuarios', 'Ir a Usuarios']
  },
  {
    id: 'acceso', grupo: 'Tus datos y equipos',
    titulo: 'Acceso directo', resumen: 'Un ícono en tu computadora o celular',
    visual: true, // se muestra con vistaAcceso (acceso.js)
    origenes: ORIGENES,
    get pasos() {
      return Object.values(this.origenes)[0];
    },
    avisos: []
  },
  {
    id: 'problemas', grupo: 'Tus datos y equipos',
    titulo: 'Algo no funciona', resumen: 'Soluciones rápidas',
    pasos: [
      ['No aparecen mis cuentas', 'Revisa que sea el mismo navegador, la misma dirección y el mismo usuario.', 'usuarios'],
      ['Veo la versión anterior', 'Recarga la página una o dos veces.', 'problemas'],
      ['No se copia la contraseña', 'Toca el ojo para verla y cópiala a mano. Revisa también los permisos del navegador.', 'pasos/ver'],
      ['No abre en mi celular', 'El archivo para PC y las direcciones 127.0.0.1 o localhost solo funcionan en tu computadora. En el celular usa la dirección web.', 'acceso']
    ],
    avisos: [['ojo', 'No borres los datos del navegador para arreglar un problema: ahí están tus cuentas.']]
  }
];

const GRUPOS = [...new Set(TEMAS.map((t) => t.grupo))];
const textoDe = (t) => plain([t.titulo, t.resumen, ...Object.entries(t.origenes || { '': t.pasos }).flatMap(([n, ps]) => [n, ...ps.flatMap((p) => p.slice(0, 2))]), ...t.avisos.map((a) => a[1])].join(' '));

const ruta = (nombre) => `./assets/ayuda/${nombre}.webp`;
const dibujo = (id, clase) => crear('img', { class: clase, src: ruta(id), alt: '', width: 360, height: 360 });

export function initHelp({ onGo, hayAcceso, crearAcceso }) {
  const modal = $('helpModal');
  const cuerpo = $('helpBody');
  const buscador = $('helpSearch');
  let regreso = null;

  const tarjeta = (t) =>
    crear(
      'button',
      { type: 'button', class: 'ayuda-tema', 'data-tema': t.id, onclick: () => verTema(t.id) },
      dibujo(t.id, 'ayuda-dibujo'),
      crear('span', {}, crear('strong', {}, t.titulo), crear('span', { class: 'ui-nota' }, t.resumen))
    );

  function pintar(...piezas) {
    cuerpo.replaceChildren(...piezas);
    cuerpo.scrollTop = 0;
  }

  function verInicio() {
    $('btnHelpBack').hidden = true;
    $('helpTitle').textContent = '¿En qué te ayudamos?';
    pintar(
      crear(
        'div',
        { class: 'ayuda-grupos' },
        GRUPOS.map((g) =>
          crear('div', { class: 'ayuda-grupo' }, crear('h3', {}, g), TEMAS.filter((t) => t.grupo === g).map(tarjeta))
        )
      )
    );
  }

  function verBusqueda() {
    const palabras = plain(buscador.value).split(/\s+/).filter(Boolean);
    if (!palabras.length) return verInicio();
    const hallados = TEMAS.filter((t) => palabras.every((p) => textoDe(t).includes(p)));
    // Primero los que coinciden en el título
    const enTitulo = (t) => palabras.some((p) => plain(t.titulo).includes(p));
    hallados.sort((a, b) => enTitulo(b) - enTitulo(a));
    $('btnHelpBack').hidden = false;
    $('helpTitle').textContent = hallados.length ? 'Resultados' : 'Sin resultados';
    pintar(
      hallados.length
        ? crear('div', { class: 'ayuda-resultados' }, hallados.map(tarjeta))
        : crear('p', { class: 'ui-nota' }, 'Prueba con otra palabra, por ejemplo: copia, borrar, Chrome u olvidé.')
    );
  }

  // Una imagen grande y los pasos al lado: al tocar un paso cambia la imagen.
  // Con varios orígenes (Chrome, Excel...), unos botones cambian los pasos.
  function guiaConOrigenes(t) {
    const zona = crear('div', {});
    const botones = Object.entries(t.origenes).map(([nombre, pasos]) =>
      crear('button', { type: 'button', onclick: (e) => elegir(e.currentTarget, pasos) }, nombre)
    );
    function elegir(boton, pasos) {
      botones.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
      zona.replaceChildren(guia({ pasos, ir: t.ir }));
    }
    elegir(botones[0], t.pasos);
    return [crear('div', { class: 'ayuda-origen', role: 'group', 'aria-label': '¿Dónde las tienes?' }, crear('strong', {}, '¿Dónde las tienes?'), botones), zona];
  }

  function guia(t) {
    let actual = 0;
    const foto = crear('img', { width: 960, height: 540, alt: '' });
    const cuenta = crear('span', { class: 'ui-nota', role: 'status' });
    const atras = crear('button', { type: 'button', class: 'ui-boton ui-borde', onclick: () => ver(actual - 1) }, 'Anterior');
    const sigue = crear('button', { type: 'button', class: 'ui-boton', onclick: () => ver(actual + 1) }, 'Siguiente');
    const botones = t.pasos.map(([titulo, texto], i) =>
      crear(
        'button',
        { type: 'button', class: 'ayuda-paso', onclick: () => ver(i) },
        crear('span', { class: 'ayuda-num', 'aria-hidden': 'true' }, String(i + 1)),
        crear('span', {}, crear('strong', {}, titulo), crear('span', { class: 'ui-nota' }, texto))
      )
    );
    const marco = crear('div', { class: 'ayuda-marco' }, foto);

    function ver(i) {
      actual = i;
      const [titulo, , imagen] = t.pasos[i];
      foto.src = ruta(imagen);
      foto.alt = imagen.startsWith('pasos/') ? `Dónde tocar: ${titulo}` : '';
      marco.classList.toggle('es-dibujo', !imagen.startsWith('pasos/'));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        foto.animate(
          [{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }],
          { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
      }
      botones.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      cuenta.textContent = `Paso ${i + 1} de ${t.pasos.length}`;
      atras.disabled = i === 0;
      sigue.disabled = i === t.pasos.length - 1;
    }
    t.pasos.forEach((p) => {
      new Image().src = ruta(p[2]);
    });
    ver(0);
    return crear(
      'div',
      { class: 'ayuda-guia' },
      crear('div', { class: 'ayuda-visor' }, marco, crear('div', { class: 'ayuda-control' }, atras, cuenta, sigue)),
      crear(
        'div',
        { class: 'ayuda-lado' },
        crear('ol', { class: 'ayuda-pasos' }, botones.map((b) => crear('li', {}, b))),
        t.ir
          ? crear(
              'button',
              {
                type: 'button',
                class: 'ui-boton ui-borde ayuda-ir',
                onclick: () => {
                  cerrar(false);
                  onGo(t.ir[0]);
                }
              },
              `${t.ir[1]} →`
            )
          : null
      )
    );
  }

  function verTema(id) {
    const t = TEMAS.find((x) => x.id === id);
    if (!t) return verInicio();
    buscador.value = '';
    $('btnHelpBack').hidden = false;
    $('helpTitle').textContent = t.titulo;
    pintar(
      ...(t.visual ? vistaAcceso({ hayAcceso, crearAcceso, cerrar }) : t.origenes ? guiaConOrigenes(t) : [guia(t)]),
      ...t.avisos.map(([tipo, texto]) =>
        crear(
          'p',
          { class: `ayuda-aviso es-${tipo}` },
          crear('strong', {}, tipo === 'ojo' ? 'Ten cuidado: ' : 'Consejo: '),
          texto
        )
      )
    );
    $('helpTitle').focus({ preventScroll: true });
  }

  function verNovedades() {
    buscador.value = '';
    $('btnHelpBack').hidden = false;
    $('helpTitle').textContent = 'Novedades';
    pintar(
      crear(
        'ul',
        { class: 'ayuda-novedades' },
        NOVEDADES.map(([fecha, texto]) => crear('li', {}, crear('span', { class: 'ui-nota' }, fecha), crear('p', {}, texto)))
      )
    );
    $('helpTitle').focus({ preventScroll: true });
  }

  function abrir(tema = '') {
    if (modal.hidden) regreso = document.activeElement;
    modal.hidden = false;
    buscador.value = '';
    if (tema) return verTema(tema);
    verInicio();
    buscador.focus({ preventScroll: true });
  }

  function cerrar(devolverFoco = true) {
    if (modal.hidden) return;
    modal.hidden = true;
    if (devolverFoco && regreso?.isConnected) regreso.focus({ preventScroll: true });
    regreso = null;
  }

  $('helpUpdated').textContent = `Guía actualizada el ${ACTUALIZADA}`;
  buscador.addEventListener('input', verBusqueda);
  $('btnHelpBack').addEventListener('click', () => {
    buscador.value = '';
    verInicio();
    buscador.focus({ preventScroll: true });
  });
  $('btnHelpNews').addEventListener('click', verNovedades);
  $('btnCloseHelp').addEventListener('click', () => cerrar());
  onBackdropClick(modal, () => cerrar());
  document.querySelectorAll('[data-ayuda]').forEach((btn) => {
    btn.addEventListener('click', () => abrir(btn.dataset.ayuda));
  });

  // El tabulador no se sale del diálogo
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const foco = [...modal.querySelectorAll('button:enabled, input')].filter((x) => x.offsetWidth > 0);
    const orilla = e.shiftKey ? foco[0] : foco[foco.length - 1];
    if (document.activeElement !== orilla) return;
    e.preventDefault();
    (e.shiftKey ? foco[foco.length - 1] : foco[0]).focus();
  });

  return { abrir, cerrar, abierta: () => !modal.hidden };
}
