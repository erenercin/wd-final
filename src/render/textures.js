// Kampüs dokuları: Street View fotoğrafları referans alınarak elle "piksel piksel" çiziliyor.
// Beyaz sıva + kırmızı tuğla bantlar + kiremit çatı + gri parke taşı + tuğla kaldırım.
import * as THREE from 'three';

let seed = 1337;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvasTex(size, draw, { repeat = true } = {}) {
  const c = document.createElement('canvas');
  const [w, h] = Array.isArray(size) ? size : [size, size];
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function noise(g, s, base, amt, px = 1) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += px) for (let x = 0; x < s; x += px) {
    const v = (rnd() - 0.5) * amt;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(x, y, px, px);
  }
}

function bricks(g, x0, y0, w, h, bw, bh, col, mortar) {
  g.fillStyle = mortar; g.fillRect(x0, y0, w, h);
  for (let y = 0, row = 0; y < h; y += bh, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < w; x += bw) {
      const shade = (rnd() - 0.5) * 24;
      g.fillStyle = shadeHex(col, shade);
      const xx = Math.max(x, 0), ww = Math.min(x + bw - 1, w) - xx;
      if (ww > 0) g.fillRect(x0 + xx, y0 + y, ww, bh - 1);
    }
  }
}

function shadeHex(hex, d) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + d));
  const gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + d));
  const b = Math.max(0, Math.min(255, (n & 255) + d));
  return `rgb(${r|0},${gg|0},${b|0})`;
}

// 1 karo = 1 pencere aksı x 1 kat (3.5m x 3.5m)
function facade(g, s, { band = true, glass = '#6f93a6' } = {}) {
  noise(g, s, '#e9e4d9', 0.06, 2);
  // kolon
  g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 7, s);
  g.fillStyle = '#c9c3b6'; g.fillRect(7, 0, 1, s);
  // tuğla bant (pencere altı)
  if (band) bricks(g, 8, 44, s - 8, 14, 8, 4, '#a5432f', '#7c3324');
  // pencere
  g.fillStyle = '#f4f1ea'; g.fillRect(14, 8, 44, 32);
  g.fillStyle = glass; g.fillRect(16, 10, 40, 28);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(17, 11, 10, 26);
  g.fillStyle = '#f4f1ea'; g.fillRect(35, 10, 2, 28); g.fillRect(16, 22, 40, 2);
  // döşeme çizgisi
  g.fillStyle = '#cfc9bc'; g.fillRect(0, 60, s, 4);
}

export function createTextures() {
  const T = {};
  T.facade = canvasTex(64, (g, s) => facade(g, s));
  T.facadeTall = canvasTex(64, (g, s) => facade(g, s, { band: true, glass: '#5f8598' }));
  T.facadeGlass = canvasTex(64, (g, s) => { // hazırlık binası: cam şeritler
    noise(g, s, '#e5e1d6', 0.05, 2);
    g.fillStyle = '#7d9fb0'; g.fillRect(10, 0, 44, s);
    g.fillStyle = '#d9d5ca'; for (let x = 10; x < 54; x += 11) g.fillRect(x, 0, 2, s);
    g.fillStyle = '#d9d5ca'; g.fillRect(10, 30, 44, 3);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(13, 0, 6, s);
  });
  T.brickWall = canvasTex(32, (g, s) => bricks(g, 0, 0, s, s, 8, 4, '#a5432f', '#7c3324'));
  T.roof = canvasTex(32, (g, s) => {
    g.fillStyle = '#8f3a26'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) {
      g.fillStyle = shadeHex('#b9573a', (rnd() - 0.5) * 30);
      g.fillRect(x + ((y / 4) % 2) * 2, y, 3, 3);
    }
  });
  T.parke = canvasTex(32, (g, s) => { // gri parke taşı
    g.fillStyle = '#6d6c68'; g.fillRect(0, 0, s, s);
    for (let y = 0, r = 0; y < s; y += 4, r++) for (let x = -(r % 2) * 4; x < s; x += 8) {
      g.fillStyle = shadeHex('#9a9893', (rnd() - 0.5) * 22);
      g.fillRect(x, y, 7, 3);
    }
  });
  T.parkeRed = canvasTex(32, (g, s) => { // yoldaki kırmızı şerit
    g.fillStyle = '#6b3428'; g.fillRect(0, 0, s, s);
    for (let y = 0, r = 0; y < s; y += 4, r++) for (let x = -(r % 2) * 4; x < s; x += 8) {
      g.fillStyle = shadeHex('#b5533c', (rnd() - 0.5) * 22);
      g.fillRect(x, y, 7, 3);
    }
  });
  T.kaldirim = canvasTex(32, (g, s) => bricks(g, 0, 0, s, s, 8, 4, '#b4573f', '#7e3d2c'));
  T.grass = canvasTex(64, (g, s) => {
    noise(g, s, '#5d8a35', 0.12, 2);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = rnd() > 0.5 ? '#77a344' : '#4a7229';
      g.fillRect((rnd() * s) | 0, (rnd() * s) | 0, 2, 2);
    }
  });
  T.concrete = canvasTex(32, (g, s) => {
    noise(g, s, '#b3b0a7', 0.08, 1);
    g.fillStyle = 'rgba(0,0,0,.12)';
    for (let x = 0; x < s; x += 8) g.fillRect(x, 0, 1, s);
    g.fillStyle = shadeHex('#a8433a', 0); g.fillRect(0, 0, s, 3); // üstte kırmızı kapak taşı
  });
  T.asphalt = canvasTex(32, (g, s) => noise(g, s, '#5a5a5c', 0.1, 1));
  T.hazard = canvasTex(16, (g, s) => {
    g.fillStyle = '#e8b52c'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#1a1714';
    for (let i = -s; i < s; i += 8) { g.beginPath(); g.moveTo(i, s); g.lineTo(i + 4, s); g.lineTo(i + 4 + s, 0); g.lineTo(i + s, 0); g.fill(); }
  });
  T.tape = canvasTex(16, (g, s) => {
    g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#d23b2c'; g.fillRect(0, 0, 8, s);
  });
  T.sign = canvasTex([256, 32], (g) => {
    g.fillStyle = '#1d3a6e'; g.fillRect(0, 0, 256, 32);
    g.fillStyle = '#ffffff'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('I Ş I K   Ü N İ V E R S İ T E S İ', 128, 17);
  }, { repeat: false });
  T.signHaz = canvasTex([256, 64], (g) => {
    g.fillStyle = '#f1ede3'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#1d3a6e'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('HAZIRLIK', 128, 24);
    g.font = '16px Arial'; g.fillText('School of Foreign Languages', 128, 50);
  }, { repeat: false });
  return T;
}
