// Karo çizimi: Ninja Adventure (CC0) karoları + kampüse özel boyanmış bina/yol karoları. 16 px karolar.
import { W, H, T, D, ter, bina, deko, cephe, cati, idx, inside, BINALAR, KAPILAR, renk } from './harita.js';

export const TS = 16;
const ROOT = new URL('../../assets/2d/ninja/', import.meta.url);
export function img(path) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error('yüklenemedi: ' + path));
    i.src = new URL(path.split('/').map(encodeURIComponent).join('/'), ROOT).href;
  });
}
const mk = (w = TS, h = TS) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };

const [FLOOR, WATER, NATURE] = await Promise.all([
  img('Backgrounds/Tilesets/TilesetFloor.png'), img('Backgrounds/Tilesets/TilesetWater.png'), img('Backgrounds/Tilesets/TilesetNature.png'),
]);
function cut(im, cx, cy, w = 1, h = 1) { const [c, g] = mk(w * TS, h * TS); g.drawImage(im, cx * TS, cy * TS, w * TS, h * TS, 0, 0, w * TS, h * TS); return c; }

// toprak (kahverengi) pikselleri hedef renge boya: asfalt, kaldırım, tuğla meydan...
function recolor(src, fn) {
  const [c, g] = mk(src.width, src.height); g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gg = p[i + 1], b = p[i + 2];
    if (p[i + 3] && r > gg + 8) { const L = (r * .3 + gg * .5 + b * .2) / 130; const [R, G, B] = fn(L, i / 4 % c.width, (i / 4 / c.width) | 0); p[i] = R; p[i + 1] = G; p[i + 2] = B; }
  }
  g.putImageData(d, 0, 0); return c;
}
const tone = (rgb) => (L) => rgb.map((v) => Math.max(0, Math.min(255, v * L)));

// 3x3 + şeritler + tek düzen (Ninja zemin blokları): 4 komşu maskesine göre karo
// maske bitleri: 1 kuzey, 2 doğu, 4 güney, 8 batı (komşu aynı türse 1)
const AUTO = {
  15: [1, 1], 14: [1, 0], 11: [1, 2], 7: [0, 1], 13: [2, 1],
  6: [0, 0], 12: [2, 0], 3: [0, 2], 9: [2, 2],
  5: [3, 1], 4: [3, 0], 1: [3, 2], 10: [1, 3], 2: [0, 3], 8: [2, 3], 0: [3, 3],
};
function autoSet(im, ox, oy, fn) {
  const set = {};
  for (const [m, [cx, cy]] of Object.entries(AUTO)) { const c = cut(im, ox + cx, oy + cy); set[m] = fn ? recolor(c, fn) : c; }
  return set;
}
const GRASS = [cut(FLOOR, 0, 12), cut(FLOOR, 1, 12), cut(FLOOR, 2, 12), cut(FLOOR, 3, 12), cut(FLOOR, 4, 12)];
const SETS = {
  [T.TOPRAK]: autoSet(FLOOR, 0, 7),
  [T.SU]: autoSet(WATER, 0, 6),
};
const PAVED = new Set([T.ASFALT, T.OTOPARK, T.KALDIRIM, T.MERDIVEN, T.MEYDAN, T.TOPRAK]);
const groupOf = (t) => (PAVED.has(t) ? 'p' : t);
const TALL = cut(NATURE, 7, 10), FLOWERS = [cut(NATURE, 0, 11), cut(NATURE, 1, 11), cut(NATURE, 3, 11)], BUSH = [cut(NATURE, 0, 10), cut(NATURE, 1, 10), cut(NATURE, 2, 10)];
const TREES = [cut(NATURE, 0, 0, 2, 2), cut(NATURE, 16, 0, 2, 2), cut(NATURE, 18, 0, 2, 2), cut(NATURE, 2, 0, 2, 2)];

// boyanmış karolar
function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, v * k | 0))).join(',')})`; };
const OUT = '#2b1d24';
const memo = new Map();
const cached = (k, f) => { let c = memo.get(k); if (!c) { c = f(); memo.set(k, c); } return c; };
function wallTile(b, row, edgeL, edgeR, door, tug) { return cached(['w', b.bi, row, edgeL, edgeR, door, tug].join(), () => wallTile0(b, row, edgeL, edgeR, door, tug)); }
function wallTile0(b, row, edgeL, edgeR, door, tug) {
  const [c, g] = mk(), wall = b.look.duvar || '#f3efe6';
  if (b.look.kafe) { // siyah cephe, sıcak ışıklı büyük camlar, siyah-beyaz tente
    px(g, wall, 0, 0, 16, 16);
    if (row === 1) { px(g, OUT, 0, 0, 16, 1); for (let x = 0; x < 16; x += 4) { px(g, '#f4f0e6', x, 1, 2, 5); px(g, '#151418', x + 2, 1, 2, 5); } px(g, '#151418', 0, 6, 16, 1); for (let x = 1; x < 16; x += 4) px(g, '#f4f0e6', x, 6, 2, 1); }
    if (door) { px(g, OUT, 3, row === 1 ? 7 : 2, 10, 14); px(g, '#ffcf7a', 4, row === 1 ? 8 : 3, 8, 13); px(g, '#151418', 8, row === 1 ? 8 : 3, 1, 13); px(g, '#c9a46a', 6, 10, 1, 2); }
    else { const wy = row === 1 ? 8 : 2; px(g, '#151418', 1, wy, 14, row === 1 ? 8 : 11); px(g, '#ffcf7a', 2, wy + 1, 12, row === 1 ? 6 : 9); px(g, '#ffe5a8', 3, wy + 2, 3, 2); px(g, '#151418', 8, wy + 1, 1, row === 1 ? 6 : 9); if (row === 2) { px(g, '#6b4226', 2, wy + 7, 12, 2); px(g, '#e9e6df', 4, wy + 6, 2, 1); px(g, '#e9e6df', 10, wy + 6, 2, 1); } }
    if (edgeL) px(g, OUT, 0, 0, 1, 16); if (edgeR) px(g, OUT, 15, 0, 1, 16);
    if (row === 2) px(g, 'rgba(0,0,0,.35)', 0, 15, 16, 1);
    return c;
  }
  px(g, wall, 0, 0, 16, 16);
  if (row === 1) { px(g, shade(wall, .78), 0, 0, 16, 2); px(g, OUT, 0, 0, 16, 1); }
  if (row === 2 && tug) { px(g, '#a5432f', 0, 9, 16, 7); for (let y = 10; y < 16; y += 2) px(g, '#8a3626', 0, y, 16, 1); for (let y = 9; y < 16; y += 4) for (let x = (y % 8 ? 0 : 3); x < 16; x += 6) px(g, '#8a3626', x, y, 1, 2); }
  if (door) {
    px(g, OUT, 3, 3, 10, 13); px(g, '#6b4226', 4, 4, 8, 12); px(g, '#4f2f1a', 8, 4, 1, 12); px(g, '#9fd0ea', 5, 5, 2, 4); px(g, '#9fd0ea', 9, 5, 2, 4); px(g, '#ffd23f', 7, 10, 1, 1); px(g, '#ffd23f', 9, 10, 1, 1);
  } else {
    const wy = row === 1 ? 4 : 2;
    px(g, OUT, 3, wy, 10, 7); px(g, '#36506e', 4, wy + 1, 8, 5); px(g, '#7fa8d6', 5, wy + 2, 2, 1); px(g, '#7fa8d6', 5, wy + 3, 1, 1); px(g, OUT, 8, wy + 1, 1, 5);
    px(g, shade(wall, .8), 3, wy + 7, 10, 1);
  }
  if (edgeL) px(g, OUT, 0, 0, 1, 16); if (edgeR) px(g, OUT, 15, 0, 1, 16);
  if (row === 2) px(g, 'rgba(0,0,0,.25)', 0, 15, 16, 1);
  return c;
}
function roofTile(b, top, left, right, eave, ty, part) { return cached(['r', b.bi, top, left, right, eave, part].join(), () => roofTile0(b, top, left, right, eave, ty, part)); }
function roofTile0(b, top, left, right, eave, ty, part) {
  const [c, g] = mk(), duz = b.look.cati?.bicim === 'duz', base0 = duz ? '#9a958c' : (b.look.cati?.renk || '#c2603b');
  const base = duz ? base0 : shade(base0, part === 3 ? 0.86 : 1.04);
  px(g, base, 0, 0, 16, 16);
  if (duz) { for (let y = 0; y < 16; y += 8) px(g, shade(base, .9), 0, y, 16, 1); px(g, shade(base, 1.1), 2, 3, 3, 2); }
  else for (let y = 0; y < 16; y += 4) { px(g, shade(base, .72), 0, y + 3, 16, 1); for (let x = ((y + ty * 16) / 4 % 2) * 4; x < 16; x += 8) px(g, shade(base, .82), x, y, 1, 3); px(g, shade(base, 1.12), 0, y, 16, 1); }
  if (top) { px(g, OUT, 0, 0, 16, 1); px(g, shade(base, 1.25), 0, 1, 16, 1); }
  if (left) { px(g, OUT, 0, 0, 1, 16); px(g, shade(base, .65), 1, 0, 1, 16); }
  if (right) { px(g, OUT, 15, 0, 1, 16); px(g, shade(base, .65), 14, 0, 1, 16); }
  if (part === 2 && !duz) { px(g, shade(base0, .6), 0, 6, 16, 4); px(g, shade(base0, 1.3), 0, 6, 16, 1); for (let x = 1; x < 16; x += 4) px(g, shade(base0, .45), x, 7, 2, 2); }
  if (eave) { px(g, shade(base, .55), 0, 13, 16, 2); px(g, OUT, 0, 15, 16, 1); }
  return c;
}
const cliffTile = (() => {
  const [c, g] = mk(); px(g, '#7d7468', 0, 0, 16, 16);
  for (let y = 0; y < 16; y += 5) for (let x = (y % 10 ? 3 : 0); x < 16; x += 6) { px(g, '#968c7e', x, y, 5, 4); px(g, '#5f574d', x, y + 4, 5, 1); }
  px(g, '#4b443c', 0, 0, 16, 1); px(g, '#6a8f3a', 0, 0, 16, 2); return c;
})();
// çitler: duvar-çit (alçak beton duvar + tel), sarmaşıklı duvar, kırmızı-beyaz bariyer
function fenceTile(t, L, R, U, D) { return cached(['f', t, L, R, U, D].join(), () => {
  const [c, g] = mk();
  if (t === T.BARIYER && (U || D) && !(L || R)) {
    px(g, 'rgba(0,0,0,.25)', 9, 0, 3, 16);
    for (let y = 0; y < 16; y += 4) { px(g, '#d33', 6, y, 3, 2); px(g, '#fff', 6, y + 2, 3, 2); }
    px(g, OUT, 5, 0, 1, 16); px(g, OUT, 9, 0, 1, 16); return c;
  }
  if (t === T.BARIYER) {
    px(g, '#333', 2, 4, 2, 11); px(g, '#333', 12, 4, 2, 11);
    for (let x = 0; x < 16; x += 4) { px(g, '#d33', x, 6, 2, 3); px(g, '#fff', x + 2, 6, 2, 3); }
    px(g, OUT, 0, 5, 16, 1); px(g, OUT, 0, 9, 16, 1); return c;
  }
  return c; // duvar-çit ve sarmaşıklı duvar yüksek çizilir: tallFence (ikinci geçiş)
}); }
// istinat duvarı: taş bloklu yüksek yüz (üst taraf yüksek zemin), altına gölge düşer
const ISTH = 36, ISTUP = 14;
function istinatTile(L, R, U) { return cached(['ist', L, R, U].join(), () => {
  const [c, g] = mk(16, ISTH + 6), B = ISTH;
  px(g, 'rgba(0,0,0,.32)', 0, B, 16, 6); px(g, 'rgba(0,0,0,.18)', 0, B + 6 - 2, 16, 2);
  px(g, '#9c9282', 0, 4, 16, B - 4);
  for (let y = 8, r = 0; y < B; y += 6, r++) { px(g, '#7a7264', 0, y, 16, 1); for (let x = (r % 2) * 4; x < 16; x += 8) px(g, '#7a7264', x, y - 5, 1, 5); }
  for (let k = 0; k < 7; k++) px(g, '#b0a796', (k * 5) % 14, 9 + (k * 13) % (B - 12), 3, 1);
  px(g, '#6b6458', 0, B - 3, 16, 3);
  if (!U) { px(g, '#d8d2c4', 0, 0, 16, 4); px(g, OUT, 0, 0, 16, 1); px(g, '#8d8676', 0, 4, 16, 1); }
  if (!L) px(g, OUT, 0, 0, 1, B); if (!R) px(g, OUT, 15, 0, 1, B);
  return c;
}); }
// yüksek duvarlar: 16x28, karonun 12 px üstüne taşar
const TALLH = 28, TALLUP = 12;
function tallFence(t, L, R) { return cached(['tf', t, L, R].join(), () => {
  const [c, g] = mk(16, TALLH), ivy = t === T.SARMASIK, B = TALLH - 2;
  px(g, 'rgba(0,0,0,.28)', 0, B, 16, 2);
  if (ivy) {
    px(g, '#8d8a83', 0, 4, 16, B - 4); for (let y = 8; y < B; y += 5) px(g, '#77746e', 0, y, 16, 1);
    for (let i = 0; i < 46; i++) { const x = (i * 37) % 15, y = 6 + (i * 53) % (B - 8); px(g, i % 3 ? '#4d8c3f' : '#2f6b34', x, y, 2, 2); }
    px(g, '#b5b1a8', 0, 2, 16, 3); px(g, OUT, 0, 2, 16, 1); px(g, OUT, 0, B - 1, 16, 1);
  } else {
    px(g, '#b9b4aa', 0, B - 9, 16, 9); px(g, '#a19c92', 0, B - 3, 16, 3); px(g, OUT, 0, B - 9, 16, 1);
    px(g, '#5c5f66', 2, 2, 2, B - 10); px(g, '#5c5f66', 10, 2, 2, B - 10); px(g, '#8d9198', 2, 2, 1, B - 10);
    for (let y = 3; y < B - 9; y += 4) for (let x = (y % 8 ? 0 : 2); x < 16; x += 4) px(g, 'rgba(160,170,180,.7)', x, y, 1, 1);
    px(g, '#9aa3ad', 0, 2, 16, 1); px(g, '#9aa3ad', 0, B - 11, 16, 1);
    for (let x = 0; x < 16; x += 3) px(g, '#777', x, 0, 1, 2);
  }
  if (!L) px(g, OUT, 0, 2, 1, B - 2); if (!R) px(g, OUT, 15, 2, 1, B - 2);
  return c;
}); }
const pillarTile = (() => { const [c, g] = mk(); px(g, '#a5432f', 2, 0, 12, 16); for (let y = 2; y < 16; y += 3) px(g, '#8a3626', 2, y, 12, 1); px(g, '#f1ede4', 1, 0, 14, 3); px(g, OUT, 1, 0, 1, 16); px(g, OUT, 14, 0, 1, 16); return c; })();
// düzenli kaplamalar: düz kenarlı asfalt (kaldırım taşı bordürlü), parke kaldırım, basamak, tuğla meydan
const ROADISH = new Set([T.ASFALT, T.OTOPARK, T.BARIYER]);
const HARD = new Set([T.ASFALT, T.OTOPARK, T.KALDIRIM, T.MERDIVEN, T.MEYDAN, T.BARIYER, T.BINA]);
function paveTile(t, n, e, so, w, hn, he, hs, hw, v) { return cached(['p', t, n, e, so, w, hn, he, hs, hw, v].join(), () => {
  const [c, g] = mk();
  if (t === T.ASFALT || t === T.OTOPARK) {
    px(g, t === T.OTOPARK ? '#5a5862' : '#5f5d66', 0, 0, 16, 16);
    for (let k = 0; k < 9; k++) px(g, (k + v) % 3 ? '#57555e' : '#686670', (k * 7 + v * 5) % 16, (k * 11 + v * 3) % 16);
    // bordür: komşu yol değilse kenarda açık gri taş + koyu çizgi
    const curb = (x, y, w2, h2, ix, iy, iw, ih) => { px(g, '#c9c2b2', x, y, w2, h2); px(g, '#3e3b44', ix, iy, iw, ih); };
    if (!n) curb(0, 0, 16, 2, 0, 2, 16, 1); if (!so) curb(0, 14, 16, 2, 0, 13, 16, 1);
    if (!w) curb(0, 0, 2, 16, 2, 0, 1, 16); if (!e) curb(14, 0, 2, 16, 13, 0, 1, 16);
  } else if (t === T.KALDIRIM) {
    px(g, '#d3cbb9', 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 8) px(g, '#b4ab97', 0, y + 7, 16, 1);
    for (let y = 0; y < 16; y += 8) for (let x = (y ? 4 : 0); x < 16; x += 8) px(g, '#b4ab97', x + 7, y, 1, 7);
    px(g, '#e2dccc', 1, 1, 3, 1); px(g, '#e2dccc', 9, 9, 3, 1);
    if (!hn) px(g, '#8f877a', 0, 0, 16, 1); if (!hs) px(g, '#8f877a', 0, 15, 16, 1);
    if (!hw) px(g, '#8f877a', 0, 0, 1, 16); if (!he) px(g, '#8f877a', 15, 0, 1, 16);
  } else if (t === T.MERDIVEN) {
    px(g, '#dcd4c2', 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) { px(g, '#a39b8a', 0, y + 3, 16, 1); px(g, '#eee8da', 0, y, 16, 1); }
    if (!hw) px(g, '#7d766a', 0, 0, 2, 16); if (!he) px(g, '#7d766a', 14, 0, 2, 16);
  } else if (t === T.MEYDAN) {
    px(g, '#b8583b', 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) { px(g, '#8f3f2a', 0, y + 3, 16, 1); for (let x = ((y / 4) % 2) * 4; x < 16; x += 8) px(g, '#8f3f2a', x, y, 1, 3); }
    if (!hn) px(g, '#6e3020', 0, 0, 16, 1); if (!hs) px(g, '#6e3020', 0, 15, 16, 1);
    if (!hw) px(g, '#6e3020', 0, 0, 1, 16); if (!he) px(g, '#6e3020', 15, 0, 1, 16);
  }
  return c;
}); }
const fieldTile = (x, y) => {
  const [c, g] = mk(); g.drawImage(GRASS[0], 0, 0); g.fillStyle = 'rgba(40,120,40,.35)'; g.fillRect(0, 0, 16, 16);
  if ((x + y) % 2) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, 16, 16); }
  return c;
};
const FIELD = [fieldTile(0, 0), fieldTile(0, 1)];

// ---------- malzemeler (iç mekan + editör) ----------
const WALLISH = new Set([T.ICDUVAR, T.CAM, T.KARANLIK, T.TUGLA]);
function malzeme(t, n, e, s, w, v, alt) { return cached(['m', t, n, e, s, w, v, alt].join(), () => {
  const [c, g] = mk();
  if (t === T.MERMER) {
    px(g, '#e9e6df', 0, 0, 16, 16); px(g, '#d6d2c8', 0, 15, 16, 1); px(g, '#d6d2c8', 15, 0, 1, 16);
    const k = v % 4; for (let i = 0; i < 6; i++) px(g, '#c9c3b6', (i * 3 + k * 5) % 15, (i * 2 + k * 3) % 15 + (i % 2), 2, 1);
    px(g, '#f7f5f0', 2, 2, 3, 1);
  } else if (t === T.PARKE) {
    px(g, '#a8743f', 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) { px(g, '#8a5a2c', 0, y + 3, 16, 1); px(g, '#8a5a2c', ((y / 4 + v) % 2) * 8 + 3, y, 1, 3); px(g, '#ba8550', 0, y, 16, 1); }
  } else if (t === T.HALI) {
    px(g, '#a3262e', 0, 0, 16, 16); for (let i = 0; i < 4; i++) px(g, '#8a1d24', (i * 5 + v) % 16, (i * 7) % 16, 2, 2);
    if (!n) { px(g, '#d9a52b', 0, 1, 16, 1); px(g, '#6e151a', 0, 0, 16, 1); } if (!s) { px(g, '#d9a52b', 0, 14, 16, 1); px(g, '#6e151a', 0, 15, 16, 1); }
    if (!w) { px(g, '#d9a52b', 1, 0, 1, 16); px(g, '#6e151a', 0, 0, 1, 16); } if (!e) { px(g, '#d9a52b', 14, 0, 1, 16); px(g, '#6e151a', 15, 0, 1, 16); }
  } else if (t === T.SERAMIK) {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) px(g, (x + y) % 2 ? '#3b4a63' : '#e8e6e0', x * 8, y * 8, 8, 8);
  } else if (t === T.BETON) {
    px(g, '#9a9894', 0, 0, 16, 16); for (let i = 0; i < 5; i++) px(g, '#8a8884', (i * 7 + v * 3) % 16, (i * 5 + v) % 16); px(g, '#86837e', 0, 15, 16, 1); px(g, '#86837e', 15, 0, 1, 16);
  } else if (t === T.KARANLIK) px(g, '#0b0910', 0, 0, 16, 16);
  else if (t === T.ICDUVAR || t === T.CAM || t === T.TUGLA) {
    if (alt) { // üst kısım (altında da duvar var): koyu tavan çizgisi
      px(g, t === T.TUGLA ? '#7a3324' : '#4a3b4a', 0, 0, 16, 16); px(g, t === T.TUGLA ? '#8f3f2a' : '#5a4a5a', 0, 0, 16, 2);
    } else if (t === T.ICDUVAR) {
      px(g, '#e6dcc6', 0, 0, 16, 16); px(g, '#4a3b4a', 0, 0, 16, 3); px(g, '#cfc3aa', 0, 3, 16, 1); px(g, '#7a5a3a', 0, 13, 16, 3); px(g, '#5e4329', 0, 13, 16, 1);
    } else if (t === T.CAM) {
      px(g, '#4a3b4a', 0, 0, 16, 3); px(g, '#8fc7e8', 0, 3, 16, 11); px(g, '#c8e6f6', 2, 4, 3, 6); px(g, '#5f8fb0', 7, 3, 2, 11); px(g, '#7a7f88', 0, 13, 16, 3);
    } else {
      px(g, '#a5432f', 0, 0, 16, 16); for (let y = 3; y < 16; y += 4) { px(g, '#7e3122', 0, y, 16, 1); for (let x = (y % 8 === 3 ? 0 : 4); x < 16; x += 8) px(g, '#7e3122', x, y - 3, 1, 3); }
      px(g, '#f1ede4', 0, 0, 16, 2);
    }
    if (!w && !alt) px(g, OUT, 0, 0, 1, 16); if (!e && !alt) px(g, OUT, 15, 0, 1, 16);
  }
  return c;
}); }
// eşyalar (deko 11+): kapı, sıra, kürsü, tahta, saksı, bank, fıskiye, korkuluk, kitaplık, lamba, çöp, kolon, danışma, çıkış
export function dekoTile(d) { return cached(['d', d].join(), () => {
  const [c, g] = mk();
  if (d === D.KAPI) { px(g, OUT, 2, 0, 12, 16); px(g, '#7a4a26', 3, 1, 10, 15); px(g, '#5e3519', 8, 1, 1, 15); px(g, '#ffd23f', 6, 8, 1, 2); px(g, '#ffd23f', 10, 8, 1, 2); px(g, '#9a6a3e', 4, 2, 3, 5); px(g, '#9a6a3e', 9, 2, 3, 5); }
  else if (d === D.SIRA) { px(g, 'rgba(0,0,0,.25)', 1, 12, 15, 3); px(g, '#6b4226', 0, 3, 16, 7); px(g, '#8a5a34', 0, 3, 16, 2); px(g, OUT, 0, 10, 16, 1); px(g, '#3a3a44', 2, 11, 2, 3); px(g, '#3a3a44', 12, 11, 2, 3); px(g, '#f4f0e6', 4, 4, 4, 2); }
  else if (d === D.SANDALYE) { px(g, '#3a3a44', 4, 3, 8, 2); px(g, '#2c5aa0', 4, 7, 8, 4); px(g, '#3a3a44', 4, 11, 1, 4); px(g, '#3a3a44', 11, 11, 1, 4); }
  else if (d === D.KURSU) { px(g, 'rgba(0,0,0,.25)', 2, 13, 13, 3); px(g, OUT, 2, 2, 12, 12); px(g, '#5e3519', 3, 3, 10, 10); px(g, '#7a4a26', 3, 3, 10, 3); px(g, '#d9a52b', 6, 8, 4, 2); }
  else if (d === D.TAHTA) { px(g, '#4a3b4a', 0, 0, 16, 3); px(g, '#7a5a3a', 0, 3, 16, 12); px(g, '#2f4a3a', 1, 4, 14, 10); for (let k = 0; k < 3; k++) px(g, '#dfe8d8', 3 + k * 2, 6 + k * 2, 6 - k, 1); px(g, '#cfc3aa', 1, 14, 14, 1); }
  else if (d === D.SAKSI) { px(g, '#2f6b34', 3, 1, 10, 8); px(g, '#4d8c3f', 4, 2, 4, 4); px(g, '#6fb24f', 9, 3, 2, 3); px(g, OUT, 4, 9, 8, 1); px(g, '#b5583b', 5, 10, 6, 5); px(g, '#8f3f2a', 5, 14, 6, 1); }
  else if (d === D.BANK) { px(g, 'rgba(0,0,0,.25)', 1, 12, 15, 3); px(g, '#5e3519', 0, 4, 16, 2); px(g, '#7a4a26', 0, 7, 16, 3); px(g, '#2a2230', 1, 6, 1, 8); px(g, '#2a2230', 14, 6, 1, 8); }
  else if (d === D.FISKIYE) { px(g, '#c8c4bc', 5, 9, 6, 5); px(g, '#e8f6ff', 7, 1, 2, 9); px(g, '#bfe6fa', 5, 3, 2, 4); px(g, '#bfe6fa', 9, 3, 2, 4); px(g, '#fff', 7, 0, 2, 2); }
  else if (d === D.KORKULUK) { px(g, '#c9ccd2', 0, 5, 16, 2); px(g, '#c9ccd2', 0, 10, 16, 1); for (let x = 1; x < 16; x += 5) px(g, '#9aa0aa', x, 5, 1, 9); px(g, OUT, 0, 7, 16, 1); }
  else if (d === D.KITAPLIK) { px(g, OUT, 0, 0, 16, 16); px(g, '#6b4226', 1, 1, 14, 14); const K = ['#c94f3c', '#3d7fd6', '#3f9a43', '#e0b13a', '#7d5bc4']; for (let r = 0; r < 3; r++) { px(g, '#4f2f1a', 1, 5 + r * 5, 14, 1); for (let k = 0; k < 6; k++) px(g, K[(k + r) % 5], 2 + k * 2, 1 + r * 5, 2, 4); } }
  else if (d === D.LAMBA) { px(g, 'rgba(0,0,0,.25)', 5, 14, 7, 2); px(g, '#3a3a44', 7, 3, 2, 12); px(g, '#2a2230', 5, 14, 6, 2); px(g, '#3a3a44', 4, 1, 8, 2); px(g, '#ffe08a', 5, 3, 6, 2); }
  else if (d === D.COP) { px(g, 'rgba(0,0,0,.25)', 4, 13, 9, 2); px(g, OUT, 4, 4, 8, 11); px(g, '#3f7a4a', 5, 5, 6, 9); px(g, '#2f5a36', 5, 4, 6, 2); px(g, '#e8e4da', 6, 8, 4, 2); }
  else if (d === D.KOLON) { px(g, 'rgba(0,0,0,.25)', 3, 13, 12, 3); px(g, OUT, 3, 0, 10, 15); px(g, '#f1ede4', 4, 0, 8, 15); px(g, '#d6d0c2', 10, 0, 2, 15); px(g, '#c9c3b6', 4, 12, 8, 3); }
  else if (d === D.DANISMA) { px(g, 'rgba(0,0,0,.25)', 0, 13, 16, 3); px(g, OUT, 0, 2, 16, 12); px(g, '#4f6a8a', 0, 3, 16, 10); px(g, '#e9e6df', 0, 3, 16, 3); px(g, '#3a4f6a', 0, 11, 16, 2); }
  else if (d === D.MASA) { px(g, 'rgba(0,0,0,.3)', 3, 12, 11, 3); px(g, '#151418', 7, 8, 2, 6); px(g, '#151418', 4, 13, 8, 1); px(g, OUT, 2, 3, 12, 6); px(g, '#2a2830', 3, 4, 10, 4); px(g, '#46424e', 3, 4, 10, 1); px(g, '#f4f0e6', 5, 4, 2, 2); px(g, '#6b4226', 5, 4, 2, 1); px(g, '#f4f0e6', 9, 5, 2, 2); }
  else if (d === D.MOLOZ) { px(g, 'rgba(0,0,0,.35)', 1, 12, 15, 4); px(g, '#6a6670', 1, 7, 9, 7); px(g, '#8a8690', 2, 7, 6, 2); px(g, '#57535c', 7, 4, 8, 9); px(g, '#7a7680', 8, 4, 5, 2); px(g, '#4a4650', 4, 11, 9, 3); px(g, '#9a7a5a', 11, 2, 1, 6); px(g, '#9a7a5a', 3, 5, 5, 1); px(g, OUT, 1, 14, 14, 1); }
  else if (d === D.CATLAK) { px(g, 'rgba(10,8,14,.55)', 2, 3, 1, 3); px(g, 'rgba(10,8,14,.55)', 3, 6, 3, 1); px(g, 'rgba(10,8,14,.55)', 6, 7, 1, 4); px(g, 'rgba(10,8,14,.55)', 7, 11, 5, 1); px(g, 'rgba(10,8,14,.55)', 12, 9, 1, 2); px(g, 'rgba(10,8,14,.45)', 9, 4, 4, 1); px(g, 'rgba(10,8,14,.45)', 8, 4, 1, 3); px(g, 'rgba(255,255,255,.12)', 3, 7, 3, 1); }
  else if (d === D.CIKIS) { px(g, '#3b7a3f', 4, 2, 8, 5); px(g, '#fff', 5, 3, 1, 3); px(g, '#fff', 6, 3, 2, 1); px(g, '#fff', 6, 5, 2, 1); px(g, '#fff', 6, 4, 1, 1); for (let y = 9; y < 16; y += 3) px(g, 'rgba(255,255,255,.35)', 6, y, 4, 1); }
  return c;
}); }

// ---------- parça (chunk) önbelleği ----------
const CH = 16, cache = new Map();
const tt = (x, y) => (inside(x, y) ? ter[idx(x, y)] : T.ORMAN);
function maskOf(x, y, t) {
  const gt = groupOf(t), ok = (a, b) => groupOf(tt(a, b)) === gt || tt(a, b) === T.BINA;
  return (ok(x, y - 1) ? 1 : 0) | (ok(x + 1, y) ? 2 : 0) | (ok(x, y + 1) ? 4 : 0) | (ok(x - 1, y) ? 8 : 0);
}
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
function drawTile(g, x, y, px0, py0) {
  const i = idx(x, y), t = ter[i], h = hash(x, y);
  // zemin
  g.drawImage(h % 9 === 0 ? GRASS[1 + (h >>> 4) % 4] : GRASS[0], px0, py0);
  if (t === T.ASFALT || t === T.OTOPARK || t === T.KALDIRIM || t === T.MERDIVEN || t === T.MEYDAN || (t === T.DUVAR && deko[i] >= 5)) {
    const arac = (a, b) => tt(a, b) === T.DUVAR && (deko[idx(a, b)] === 8 || deko[idx(a, b)] === 9); // Tesla karoları asfalt sayılır
    const r = (a, b) => ROADISH.has(tt(a, b)) || arac(a, b), hd = (a, b) => HARD.has(tt(a, b)) || arac(a, b);
    const tt2 = t === T.DUVAR ? (deko[i] === 8 || deko[i] === 9 ? T.ASFALT : T.KALDIRIM) : t;
    g.drawImage(paveTile(tt2, r(x, y - 1), r(x + 1, y), r(x, y + 1), r(x - 1, y), hd(x, y - 1), hd(x + 1, y), hd(x, y + 1), hd(x - 1, y), h % 4), px0, py0);
    if (t === T.OTOPARK && x % 3 === 0) { g.fillStyle = '#e8e4da'; g.fillRect(px0, py0 + 2, 1, 12); }
  } else if (SETS[t]) {
    const set = SETS[t];
    g.drawImage(set[maskOf(x, y, t)], px0, py0);
    if (t === T.OTOPARK && x % 3 === 0) { g.fillStyle = '#e8e4da'; g.fillRect(px0, py0 + 2, 1, 12); }
  } else if (t >= T.MERMER) {
    const same = (a, b) => tt(a, b) === t;
    g.drawImage(malzeme(t, same(x, y - 1), same(x + 1, y), same(x, y + 1), same(x - 1, y), h % 4, WALLISH.has(t) && WALLISH.has(tt(x, y + 1)) && tt(x, y + 1) !== T.KARANLIK), px0, py0);
  } else if (t === T.SAHA) g.drawImage(FIELD[(x + y) & 1], px0, py0);
  else if (t === T.UZUN) g.drawImage(TALL, px0, py0);
  else if (t === T.DUVAR && deko[i] < 5) g.drawImage(cliffTile, px0, py0);
  else if (t === T.BINA) {
    const b = BINALAR[bina[i]], same = (a, c) => inside(a, c) && bina[idx(a, c)] === b.bi, row = cephe[i];
    if (row) {
      const door = KAPILAR.some((k) => k.x === x && k.y === y);
      const tug = /Tugla|bant|dk/i.test(b.look.cephe?.alt || '');
      g.drawImage(wallTile(b, row, !same(x - 1, y), !same(x + 1, y), door, tug), px0, py0);
    } else g.drawImage(roofTile(b, !same(x, y - 1), !same(x - 1, y), !same(x + 1, y), inside(x, y + 1) && cephe[idx(x, y + 1)] === 1, y, cati[i]), px0, py0);
  } else if (t === T.ISTINAT) {
  } else if (t === T.CIT || t === T.SARMASIK || t === T.BARIYER) {
    const hor = (a, b) => { const u = tt(a, b); return u === T.CIT || u === T.SARMASIK || u === T.BARIYER; };
    if (t === T.BARIYER) g.drawImage(paveTile(T.ASFALT, 1, 1, 1, 1, 1, 1, 1, 1, 0), px0, py0);
    if (t === T.BARIYER) g.drawImage(fenceTile(t, hor(x - 1, y), hor(x + 1, y), hor(x, y - 1), hor(x, y + 1)), px0, py0);
  }
  const rk = renk.get(i); // editör renklendirmesi: çarpma karışımı (beyaz yer rengi alır, koyular koyulaşır)
  if (rk) { g.globalCompositeOperation = 'multiply'; g.fillStyle = rk; g.fillRect(px0, py0, TS, TS); g.globalCompositeOperation = 'source-over'; }
  const d = deko[i];
  if (d >= 11) g.drawImage(dekoTile(d), px0, py0);
  if (d === 1) g.drawImage(FLOWERS[h % 3], px0, py0);
  else if (d === 2) g.drawImage(BUSH[h % 3], px0, py0);
}
function buildChunk(cx, cy) {
  const [c, g] = mk(CH * TS, CH * TS);
  const x0 = cx * CH, y0 = cy * CH;
  for (let y = y0; y < y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) if (inside(x, y)) drawTile(g, x, y, (x - x0) * TS, (y - y0) * TS);
  // yüksek duvarlar (bir alttaki parçanın ilk satırı da bu parçaya taşar)
  const isF = (a, b) => { const u = tt(a, b); return u === T.CIT || u === T.SARMASIK || u === T.BARIYER; };
  for (let y = y0; y <= y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) {
    if (!inside(x, y)) continue; const u = ter[idx(x, y)];
    if (u === T.CIT || u === T.SARMASIK) g.drawImage(tallFence(u, isF(x - 1, y), isF(x + 1, y)), (x - x0) * TS, (y - y0) * TS - TALLUP);
  }
  const isI = (a, b) => tt(a, b) === T.ISTINAT;
  for (let y = y0 - 1; y <= y0 + CH + 1; y++) for (let x = x0; x < x0 + CH; x++)
    if (isI(x, y) && !isI(x, y + 1)) { // sütunun en alt duvar karosundan yukarı doğru tek parça yüz
      let k = y; while (isI(x, k - 1) && y - k < 3) k--;
      for (let yy = k; yy <= y; yy++) g.drawImage(istinatTile(isI(x - 1, yy), isI(x + 1, yy), yy > k), (x - x0) * TS, (yy - y0) * TS - ISTUP);
    }
  // ağaçlar (2x2) üst üste, aşağı doğru sırayla; parçanın soluna/üstüne taşanları da çiz
  for (let y = y0 - 1; y < y0 + CH; y++) for (let x = x0 - 1; x < x0 + CH; x++)
    if (inside(x, y) && deko[idx(x, y)] === 3) g.drawImage(TREES[hash(x, y) % 7 === 0 ? 3 : hash(x, y) % 3], (x - x0) * TS, (y - y0) * TS);
  return c;
}
export function chunk(cx, cy) {
  const k = cx + ',' + cy;
  let c = cache.get(k);
  if (!c) { c = buildChunk(cx, cy); cache.set(k, c); if (cache.size > 160) cache.delete(cache.keys().next().value); }
  return c;
}
export const CHUNK = CH;
// editör: değişen karonun çevresindeki parçaları yeniden çizdir (komşu bağlantılar + yüksek duvar taşmaları)
export function yenile(x, y) {
  for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) cache.delete(Math.floor(xx / CH) + ',' + Math.floor(yy / CH));
}
export { TALL };
