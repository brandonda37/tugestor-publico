// Código QR pequeño, hecho aquí mismo: la dirección no se manda a ningún servicio.
// Modo bytes, corrección L, versiones 1 a 5 (hasta 106 letras), máscara 0.
const DATOS = [19, 34, 55, 80, 108];
const CORRECCION = [7, 10, 15, 20, 26];
const FORMATO = '111011111000100'; // L con máscara 0

const por = (a, b) => {
  let r = 0;
  for (let i = 7; i >= 0; i--) {
    r = (r << 1) ^ ((r >> 7) * 0x11d);
    r ^= ((b >> i) & 1) * a;
  }
  return r;
};

function correccion(datos, grado) {
  const divisor = Array(grado - 1).fill(0).concat(1);
  let raiz = 1;
  for (let i = 0; i < grado; i++) {
    for (let j = 0; j < grado; j++) divisor[j] = por(divisor[j], raiz) ^ (divisor[j + 1] || 0);
    raiz = por(raiz, 2);
  }
  const resto = Array(grado).fill(0);
  datos.forEach((b) => {
    const f = b ^ resto.shift();
    resto.push(0);
    divisor.forEach((d, i) => {
      resto[i] ^= por(d, f);
    });
  });
  return resto;
}

// Devuelve filas de true/false, o null si el texto es demasiado largo
export function matrizQr(texto) {
  const bytes = [...new TextEncoder().encode(texto)];
  const v = DATOS.findIndex((n) => bytes.length + 2 <= n);
  if (v < 0) return null;

  const bin = (n, largo) => n.toString(2).padStart(largo, '0');
  let bits = `0100${bin(bytes.length, 8)}${bytes.map((b) => bin(b, 8)).join('')}0000`;
  const datos = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; datos.length < DATOS[v]; i++) datos.push(i % 2 ? 0x11 : 0xec);
  bits = [...datos, ...correccion(datos, CORRECCION[v])].map((b) => bin(b, 8)).join('');

  const lado = 21 + v * 4;
  const m = Array.from({ length: lado }, () => Array(lado).fill(null));
  const pon = (x, y, valor) => {
    if (m[y]?.[x] !== undefined) m[y][x] = valor;
  };
  const marco = (cx, cy, radio, claros) => {
    for (let dy = -radio; dy <= radio; dy++) {
      for (let dx = -radio; dx <= radio; dx++) pon(cx + dx, cy + dy, !claros.includes(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  };
  for (let i = 0; i < lado; i++) {
    pon(6, i, i % 2 === 0);
    pon(i, 6, i % 2 === 0);
  }
  marco(3, 3, 4, [2, 4]);
  marco(lado - 4, 3, 4, [2, 4]);
  marco(3, lado - 4, 4, [2, 4]);
  if (v) marco(lado - 7, lado - 7, 2, [1]);

  const f = (i) => FORMATO[14 - i] === '1';
  for (let i = 0; i < 15; i++) {
    if (i < 6) pon(8, i, f(i));
    else if (i < 8) pon(8, i + 1, f(i));
    else if (i === 8) pon(7, 8, f(i));
    else pon(14 - i, 8, f(i));
    if (i < 8) pon(lado - 1 - i, 8, f(i));
    else pon(8, lado - 15 + i, f(i));
  }
  pon(8, lado - 8, true);

  let n = 0;
  for (let derecha = lado - 1; derecha > 0; derecha -= 2) {
    if (derecha === 6) derecha = 5;
    for (let paso = 0; paso < lado; paso++) {
      const y = ((derecha + 1) & 2) === 0 ? lado - 1 - paso : paso;
      for (let x = derecha; x > derecha - 2; x--) {
        if (m[y][x] === null) m[y][x] = (bits[n++] === '1') !== ((x + y) % 2 === 0);
      }
    }
  }
  return m;
}
