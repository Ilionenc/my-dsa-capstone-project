// Small dependency-free QR encoder for byte-mode Version 5-L (up to 106 bytes).
// The UI should treat this module as an encoder and call only toCanvas().
const SIZE = 37;
const DATA_CODEWORDS = 108;
const ECC_CODEWORDS = 26;

function multiply(a, b) {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    if ((b >>> bit) & 1) product ^= a;
  }
  return product;
}

function errorCorrection(data) {
  let generator = [1];
  let root = 1;
  for (let i = 0; i < ECC_CODEWORDS; i += 1) {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((coefficient, index) => {
      next[index] ^= coefficient;
      next[index + 1] ^= multiply(coefficient, root);
    });
    generator = next;
    root = multiply(root, 2);
  }
  const remainder = Array(ECC_CODEWORDS).fill(0);
  for (const byte of data) {
    const factor = byte ^ remainder[0];
    remainder.shift();
    remainder.push(0);
    for (let i = 0; i < ECC_CODEWORDS; i += 1) remainder[i] ^= multiply(generator[i + 1], factor);
  }
  return remainder;
}

function appendBits(bits, value, length) {
  for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
}

function makeCodewords(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 106) throw new RangeError('Ticket code is too long for this QR encoder.');
  const bits = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, bytes.length, 8);
  for (const byte of bytes) appendBits(bits, byte, 8);
  const capacity = DATA_CODEWORDS * 8;
  for (let i = 0, n = Math.min(4, capacity - bits.length); i < n; i += 1) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  for (let pad = 0; data.length < DATA_CODEWORDS; pad += 1) data.push(pad % 2 === 0 ? 0xec : 0x11);
  return [...data, ...errorCorrection(data)];
}

function makeMatrix(text) {
  const matrix = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const set = (x, y, value) => { if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) matrix[y][x] = value; };
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) {
      const edge = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, edge !== 2 && edge <= 3);
    }
  };
  finder(3, 3); finder(SIZE - 4, 3); finder(3, SIZE - 4);
  for (let i = 8; i < SIZE - 8; i += 1) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  for (const [cx, cy] of [[30, 30]]) {
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  // Reserve the format-information cells before filling data.
  const format = (mask) => {
    const data = (0b01 << 3) | mask; // Error-correction level L.
    let rem = data;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    const value = ((data << 10) | rem) ^ 0x5412;
    const bit = (i) => ((value >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) set(SIZE - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) set(8, SIZE - 15 + i, bit(i));
    set(8, SIZE - 8, true);
  };
  // Temporarily reserve format cells with false; format 0 will replace them.
  for (const [x, y] of [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
    ...Array.from({ length: 8 }, (_, i) => [SIZE - 1 - i, 8]), ...Array.from({ length: 7 }, (_, i) => [8, SIZE - 7 + i]), [8, SIZE - 8]]) set(x, y, false);
  const codewords = makeCodewords(text);
  const dataBits = codewords.flatMap((byte) => Array.from({ length: 8 }, (_, i) => (byte >>> (7 - i)) & 1));
  let bitIndex = 0;
  let upward = true;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right -= 1;
    for (let vert = 0; vert < SIZE; vert += 1) {
      const y = upward ? SIZE - 1 - vert : vert;
      for (let offset = 0; offset < 2; offset += 1) {
        const x = right - offset;
        if (matrix[y][x] !== null) continue;
        const raw = dataBits[bitIndex++] ?? 0;
        set(x, y, (raw ^ ((x + y) % 2 === 0 ? 1 : 0)) !== 0); // mask pattern 0
      }
    }
    upward = !upward;
  }
  format(0);
  return matrix;
}

export function toCanvas(canvas, text) {
  if (!(canvas instanceof HTMLCanvasElement) || typeof text !== 'string') {
    throw new TypeError('toCanvas expects a canvas and text.');
  }
  const matrix = makeMatrix(text);
  const quietZone = 4;
  const modules = SIZE + quietZone * 2;
  const scale = Math.max(1, Math.floor(320 / modules));
  const dimension = modules * scale;
  canvas.width = dimension;
  canvas.height = dimension;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, dimension, dimension);
  context.fillStyle = '#111';
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) context.fillRect((x + quietZone) * scale, (y + quietZone) * scale, scale, scale);
  }));
}
