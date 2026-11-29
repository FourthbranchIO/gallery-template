/* ==========================================================================
   VALENCE — qr.js
   A small, self-contained QR code generator (no outside library).
   Used so a visitor in a VR headset can scan a creator's support link with a phone.

   Usage:   const grid = VALENCE_QR.encode('https://example.com');
            grid is a list of rows; grid[y][x] is true for a dark square.
   Handles text up to about 210 bytes (plenty for a payment link).
   Returns null if the text is too long.
   ========================================================================== */

(function (root) {
  // Error-correction level M. For each version (1–10):
  // [error-correction codewords per block, [number of data codewords in each block]]
  const TABLE = {
    1: [10, [16]],
    2: [16, [28]],
    3: [26, [44]],
    4: [18, [32, 32]],
    5: [24, [43, 43]],
    6: [16, [27, 27, 27, 27]],
    7: [18, [31, 31, 31, 31]],
    8: [22, [38, 38, 39, 39]],
    9: [22, [36, 36, 36, 37, 37]],
    10: [26, [43, 43, 43, 43, 44]],
  };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };

  // ---- Reed–Solomon error correction over GF(256) ----
  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function rsDivisor(degree) {
    const result = new Array(degree).fill(0);
    result[degree - 1] = 1;
    let rootPow = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < result.length; j++) {
        result[j] = gfMul(result[j], rootPow);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      rootPow = gfMul(rootPow, 2);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    const result = new Array(divisor.length).fill(0);
    for (const b of data) {
      const factor = b ^ result.shift();
      result.push(0);
      divisor.forEach((coef, i) => { result[i] ^= gfMul(coef, factor); });
    }
    return result;
  }

  function utf8Bytes(text) {
    if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(text));
    const out = [], s = unescape(encodeURIComponent(text));
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  function encode(text) {
    const bytes = utf8Bytes(String(text));

    // 1. Choose the smallest version that fits.
    let ver = 0;
    for (let v = 1; v <= 10; v++) {
      const dataCw = TABLE[v][1].reduce((a, b) => a + b, 0);
      const countBits = v < 10 ? 8 : 16;
      if (4 + countBits + bytes.length * 8 <= dataCw * 8) { ver = v; break; }
    }
    if (!ver) return null;
    const [eccLen, blockSizes] = TABLE[ver];
    const dataCw = blockSizes.reduce((a, b) => a + b, 0);

    // 2. Build the bit stream: mode (byte), length, data, terminator, padding.
    const bits = [];
    const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(0x4, 4);
    push(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(b => push(b, 8));
    push(0, Math.min(4, dataCw * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v);
    }
    for (let pad = 0xec; data.length < dataCw; pad ^= 0xec ^ 0x11) data.push(pad);

    // 3. Split into blocks, add error correction, interleave.
    const divisor = rsDivisor(eccLen);
    const dataBlocks = [], eccBlocks = [];
    let k = 0;
    blockSizes.forEach(n => {
      const blk = data.slice(k, k + n); k += n;
      dataBlocks.push(blk); eccBlocks.push(rsRemainder(blk, divisor));
    });
    const codewords = [];
    const maxLen = Math.max(...blockSizes);
    for (let i = 0; i < maxLen; i++) dataBlocks.forEach(b => { if (i < b.length) codewords.push(b[i]); });
    for (let i = 0; i < eccLen; i++) eccBlocks.forEach(b => codewords.push(b[i]));

    // 4. Draw the grid.
    const size = ver * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };

    for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); } // timing lines
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, dist !== 2 && dist !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = ALIGN[ver];
    al.forEach((cy, i) => al.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));

    const formatBits = mask => { // error-correction level M has format code 0
      const d = (0 << 3) | mask;
      let rem = d;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bitsv = ((d << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, bit(bitsv, i));
      setFn(8, 7, bit(bitsv, 6)); setFn(8, 8, bit(bitsv, 7)); setFn(7, 8, bit(bitsv, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bitsv, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bitsv, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bitsv, i));
      setFn(8, size - 8, true);
    };
    formatBits(0);
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const vb = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const c = bit(vb, i), a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFn(a, b, c); setFn(b, a, c);
      }
    }

    // 5. Place the data bits in the zig-zag pattern.
    let n = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
          if (!fn[y][x] && n < codewords.length * 8) { mod[y][x] = bit(codewords[n >>> 3], 7 - (n & 7)); n++; }
        }
      }
    }

    // 6. Try all 8 masks, keep the one with the lowest penalty.
    const maskFn = [
      (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ];
    const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && maskFn[m](x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0;
      const line = get => { // runs of 5+ same color, and the finder-like 1:1:3:1:1 pattern
        let run = 1;
        for (let i = 1; i < size; i++) {
          if (get(i) === get(i - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
        }
        for (let i = 0; i + 11 <= size; i++) {
          const w = [];
          for (let j = 0; j < 11; j++) w.push(get(i + j) ? 1 : 0);
          const s = w.join('');
          if (s.startsWith('10111010000') || s.endsWith('00001011101')) p += 40;
        }
      };
      for (let y = 0; y < size; y++) line(i => mod[y][i]);
      for (let x = 0; x < size; x++) line(i => mod[i][x]);
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
        const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
      }
      let dark = 0; mod.forEach(r => r.forEach(c => { if (c) dark++; }));
      const k2 = Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1;
      return p + Math.max(0, k2) * 10;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(m); formatBits(m);
      const p = penalty();
      if (p < bestP) { bestP = p; best = m; }
      applyMask(m); // undo
    }
    applyMask(best); formatBits(best);
    return mod;
  }

  root.VALENCE_QR = { encode };
  if (typeof module !== 'undefined' && module.exports) module.exports = { encode };
})(typeof window !== 'undefined' ? window : globalThis);
