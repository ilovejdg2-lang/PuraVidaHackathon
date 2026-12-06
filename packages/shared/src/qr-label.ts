/**
 * QR Code Model 2, version 1, error correction L, mask 0.
 * Enough for a public label such as PV-AB2C-DE3F (alphanumeric, ≤ 25 chars).
 * The quiet zone is added by the SVG, not by the matrix.
 */

const ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
const VERSION = 1;
const SIZE = 21;
const DATA_CODEWORDS = 19;
const ECC_CODEWORDS = 7;
const ECC_LEVEL_L = 1;
const MASK = 0;

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

function buildField() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255]!;
}

buildField();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a]! + LOG[b]!]!;
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]!;
      next[j + 1] ^= gfMul(poly[j]!, EXP[i]!);
    }
    poly = next;
  }
  if (poly[0] !== 1) throw new Error("Generador Reed-Solomon inválido");
  return poly;
}

function rsRemainder(data: Uint8Array, degree: number): Uint8Array {
  const gen = rsGenerator(degree);
  const res = new Uint8Array(data.length + degree);
  res.set(data);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i]!;
    if (coef === 0) continue;
    for (let j = 0; j < gen.length; j += 1) {
      res[i + j] ^= gfMul(gen[j]!, coef);
    }
  }
  return res.slice(data.length);
}

function pushBits(out: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i -= 1) {
    out.push((value >>> i) & 1);
  }
}

function encodeAlphanumeric(text: string): Uint8Array {
  const bits: number[] = [];
  pushBits(bits, 0b0010, 4);
  pushBits(bits, text.length, 9);
  for (let i = 0; i < text.length; i += 2) {
    const a = ALPHANUMERIC.indexOf(text[i]!);
    if (a < 0) throw new Error("El código QR solo admite texto alfanumérico");
    if (i + 1 < text.length) {
      const b = ALPHANUMERIC.indexOf(text[i + 1]!);
      if (b < 0) throw new Error("El código QR solo admite texto alfanumérico");
      pushBits(bits, a * 45 + b, 11);
    } else {
      pushBits(bits, a, 6);
    }
  }
  const capacity = DATA_CODEWORDS * 8;
  const terminator = Math.min(4, capacity - bits.length);
  if (terminator > 0) pushBits(bits, 0, terminator);
  while (bits.length % 8 !== 0) bits.push(0);
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let b = 0; b < 8; b += 1) value = (value << 1) | bits[i + b]!;
    bytes.push(value);
  }
  let pad = 0xec;
  while (bytes.length < DATA_CODEWORDS) {
    bytes.push(pad);
    pad = pad === 0xec ? 0x11 : 0xec;
  }
  if (bytes.length !== DATA_CODEWORDS) {
    throw new Error("El texto no cabe en la etiqueta QR");
  }
  const data = Uint8Array.from(bytes);
  const ecc = rsRemainder(data, ECC_CODEWORDS);
  const all = new Uint8Array(data.length + ecc.length);
  all.set(data);
  all.set(ecc, data.length);
  const stream: number[] = [];
  for (const byte of all) pushBits(stream, byte, 8);
  return Uint8Array.from(stream);
}

function formatBits(eccLevel: number, mask: number): number {
  const data = (eccLevel << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

type Cell = { dark: boolean; func: boolean };

function empty(): Cell[][] {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ dark: false, func: false })),
  );
}

function setFunc(matrix: Cell[][], x: number, y: number, dark: boolean) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  matrix[y]![x] = { dark, func: true };
}

function drawFinder(matrix: Cell[][], ox: number, oy: number) {
  for (let y = -1; y <= 7; y += 1) {
    for (let x = -1; x <= 7; x += 1) {
      const onBorder = x === 0 || x === 6 || y === 0 || y === 6;
      const inCore = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      const inside = x >= 0 && x <= 6 && y >= 0 && y <= 6;
      setFunc(matrix, ox + x, oy + y, inside && (onBorder || inCore));
    }
  }
}

function drawFunctionPatterns(matrix: Cell[][]) {
  drawFinder(matrix, 0, 0);
  drawFinder(matrix, SIZE - 7, 0);
  drawFinder(matrix, 0, SIZE - 7);
  for (let i = 8; i < SIZE - 8; i += 1) {
    const dark = i % 2 === 0;
    setFunc(matrix, i, 6, dark);
    setFunc(matrix, 6, i, dark);
  }
  setFunc(matrix, 8, 4 * VERSION + 9, true);
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) setFunc(matrix, i, 8, false);
    if (i !== 6) setFunc(matrix, 8, i, false);
  }
  for (let i = 0; i < 8; i += 1) setFunc(matrix, SIZE - 1 - i, 8, false);
  for (let i = 0; i < 7; i += 1) setFunc(matrix, 8, SIZE - 1 - i, false);
}

function placeData(matrix: Cell[][], bits: Uint8Array) {
  let index = 0;
  let upward = true;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < SIZE; vert += 1) {
      const y = upward ? SIZE - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        const cell = matrix[y]![x]!;
        if (cell.func) continue;
        const bit = index < bits.length ? bits[index]! : 0;
        index += 1;
        const flip = (x + y) % 2 === 0;
        cell.dark = flip ? bit === 0 : bit === 1;
      }
    }
    upward = !upward;
  }
  if (index !== bits.length) {
    throw new Error("QR: módulos de datos incorrectos");
  }
}

function drawFormat(matrix: Cell[][], bits: number) {
  const bit = (i: number) => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i += 1) setFunc(matrix, 8, i, bit(i));
  setFunc(matrix, 8, 7, bit(6));
  setFunc(matrix, 8, 8, bit(7));
  setFunc(matrix, 7, 8, bit(8));
  for (let i = 9; i < 15; i += 1) setFunc(matrix, 14 - i, 8, bit(i));
  for (let i = 0; i < 8; i += 1) setFunc(matrix, SIZE - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i += 1) {
    setFunc(matrix, 8, SIZE - 15 + i, bit(i));
  }
}

/** Boolean matrix, row-major, true = dark module. */
export function qrMatrix(text: string): boolean[][] {
  const normalized = text.trim().toUpperCase();
  if (!normalized || normalized.length > 25) {
    throw new Error("El texto de la etiqueta QR no es válido");
  }
  const bits = encodeAlphanumeric(normalized);
  const matrix = empty();
  drawFunctionPatterns(matrix);
  placeData(matrix, bits);
  drawFormat(matrix, formatBits(ECC_LEVEL_L, MASK) & 0x7fff);
  return matrix.map((row) => row.map((cell) => cell.dark));
}
