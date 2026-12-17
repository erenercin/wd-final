// Oyuncu karakteri: seçeneklerden kodla piksel piksel çizilen 16x16 karakter (4 yön x 4 kare, Ninja Adventure düzeni:
// sütun = yön (aşağı, yukarı, sol, sağ), satır = yürüme karesi). Dış hat otomatik eklenir.
export const SECENEK = {
  cins: [['erkek', 'Erkek'], ['kiz', 'Kız']],
  vucut: [['normal', 'Normal'], ['kasli', 'Kaslı'], ['ince', 'İnce']],
  ten: [['#f6d3b3', 'Açık'], ['#e9b98f', 'Buğday'], ['#c98f62', 'Esmer'], ['#8d5a3b', 'Koyu']],
  sac: [['kisa', 'Kısa'], ['dagnik', 'Dağınık'], ['uzun', 'Uzun'], ['atkuyrugu', 'At kuyruğu'], ['topuz', 'Topuz'], ['kivircik', 'Kıvırcık'], ['kel', 'Kazıtılmış'], ['mohikan', 'Mohikan'], ['kakul', 'Kâkül'], ['yana', 'Yana taralı']],
  sacRenk: [['#2a1c16', 'Siyah'], ['#5b3520', 'Kahve'], ['#9a5a2c', 'Kestane'], ['#e0b450', 'Sarı'], ['#c2452f', 'Kızıl'], ['#d8d8e0', 'Beyaz'], ['#5d7be0', 'Mavi'], ['#e070b0', 'Pembe']],
  ust: [['tisort', 'Tişört'], ['kapusonlu', 'Kapüşonlu'], ['ceket', 'Ceket'], ['atlet', 'Atlet'], ['gomlek', 'Gömlek'], ['forma', 'Forma']],
  ustRenk: [['#c94f3c', 'Kırmızı'], ['#3d7fd6', 'Mavi'], ['#3f9a43', 'Yeşil'], ['#e0b13a', 'Sarı'], ['#7d5bc4', 'Mor'], ['#f0eee8', 'Beyaz'], ['#3a3a44', 'Siyah'], ['#e47a2e', 'Turuncu']],
  alt: [['pantolon', 'Pantolon'], ['sort', 'Şort'], ['etek', 'Etek']],
  altRenk: [['#2e3f6e', 'Kot'], ['#3a3a44', 'Siyah'], ['#7a6248', 'Kahve'], ['#9aa0aa', 'Gri'], ['#c94f3c', 'Kırmızı'], ['#e8e2d0', 'Bej']],
  sapka: [['yok', 'Yok'], ['kep', 'Kep'], ['bere', 'Bere']],
  gozluk: [['yok', 'Yok'], ['var', 'Gözlük'], ['gunes', 'Güneş gözlüğü']],
  sakal: [['yok', 'Yok'], ['biyik', 'Bıyık'], ['sakal', 'Sakal'], ['kirli', 'Kirli sakal']],
  aksesuar: [['yok', 'Yok'], ['kulaklik', 'Kulaklık'], ['canta', 'Sırt çantası'], ['atki', 'Atkı']],
  boy: [['normal', 'Normal'], ['kisa', 'Kısa']],
  sapkaRenk: [['#c94f3c', 'Kırmızı'], ['#3d7fd6', 'Mavi'], ['#3a3a44', 'Siyah'], ['#3f9a43', 'Yeşil'], ['#f0eee8', 'Beyaz'], ['#e0b13a', 'Sarı']],
};
export const VARSAYILAN = { erkek: { cins: 0, ten: 1, sac: 0, sacRenk: 0, ust: 1, ustRenk: 1, alt: 0, altRenk: 0, sapka: 0, sapkaRenk: 0 }, kiz: { cins: 1, ten: 1, sac: 2, sacRenk: 1, ust: 0, ustRenk: 4, alt: 2, altRenk: 1, sapka: 0, sapkaRenk: 0 } };
const OUT = '#22182a', SHOE = '#2a2230', EYE = '#22182a';
function ton(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

// tek bir 16x16 kare: dir 0 aşağı, 1 yukarı, 2 sol (sağ = sol aynası), f yürüme karesi 0-3
function kare(L, dir, f) {
  const G = Array.from({ length: 16 }, () => Array(16).fill(null));
  const p = (x, y, c) => { if (x >= 0 && y >= 0 && x < 16 && y < 16 && c) G[y][x] = c; };
  const r = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p(x, y, c); };
  const v = (k) => (SECENEK[k][L[k] || 0] || SECENEK[k][0])[0]; // eski kayıtlarda yeni seçenekler yok: ilki
  const ten = v('ten'), sac = v('sacRenk'), ust = v('ustRenk'), alt = v('altRenk'), sp = v('sapkaRenk');
  const sacT = v('sac'), ustT = v('ust'), altT = v('alt'), sapT = v('sapka'), kiz = v('cins') === 'kiz', gozT = v('gozluk'), vuc = v('vucut'), sakT = v('sakal'), aks = v('aksesuar');
  const kas = vuc === 'kasli', ince = vuc === 'ince';
  const yan = dir === 2, arka = dir === 1, ad = f === 1 || f === 3, b = ad ? 1 : 0; // adım karelerinde gövde 1 px aşağı
  // bacaklar + ayakkabı
  const bacak = (x0, x1, uz) => {
    if (altT === 'pantolon') r(x0, 13, x1, 13 + uz, alt); else r(x0, 13, x1, 13 + uz, ten);
    if (altT === 'sort') r(x0, 13, x1, 13, alt);
    r(x0, 14 + uz, x1, 14 + uz, SHOE);
  };
  if (yan) {
    if (ad) { bacak(5, 6, f === 1 ? 1 : 0); bacak(9, 10, f === 1 ? 0 : 1); } else bacak(6, 9, 1);
  } else {
    bacak(5, 7, f === 1 ? 0 : 1); bacak(8, 10, f === 3 ? 0 : 1);
  }
  // gövde
  const gx0 = yan ? (kas ? 5 : 6) : kas ? 4 : ince ? 6 : 5, gx1 = yan ? (kas ? 10 : 9) : kas ? 11 : ince ? 9 : 10;
  r(gx0, 8 + b, gx1, 12, ust); r(gx1, 8 + b, gx1, 12, ton(ust, -.18));
  if (altT === 'etek') r(gx0 - 1, 11, gx1 + 1, 13, alt), r(gx1 + 1, 11, gx1 + 1, 13, ton(alt, -.2));
  else if (altT !== 'etek') r(gx0, 12, gx1, 12, alt);
  if (ustT === 'kapusonlu') { r(gx0, 8 + b, gx1, 8 + b, ton(ust, -.25)); if (!arka && !yan) r(7, 11, 8, 11, ton(ust, -.15)); if (arka) r(6, 8 + b, 9, 10 + b, ton(ust, -.25)); }
  if (ustT === 'ceket' && !arka) { if (yan) r(6, 9 + b, 6, 11, '#f4f0e6'); else r(7, 8 + b, 8, 11, '#f4f0e6'); }
  if (ustT === 'atlet') { if (!yan) { r(gx0, 8 + b, gx0, 9 + b, ten); r(gx1, 8 + b, gx1, 9 + b, ten); if (!arka) p(7, 8 + b, ten), p(8, 8 + b, ten); } }
  if (ustT === 'gomlek' && !arka) { if (yan) p(6, 8 + b, '#f4f0e6'); else { p(6, 8 + b, '#f4f0e6'); p(9, 8 + b, '#f4f0e6'); p(7, 9 + b, ton(ust, -.35)); p(7, 11, ton(ust, -.35)); } }
  if (ustT === 'forma') { const n = arka ? '#f4f0e6' : null; r(gx0, 8 + b, gx1, 8 + b, '#f4f0e6'); if (arka) { r(7, 9 + b, 8, 11, n); } else if (!yan) p(9, 9 + b, '#f4f0e6'); }
  if (kas && !arka && !yan && ustT !== 'atlet') r(7, 10 + b, 8, 10 + b, ton(ust, -.2)); // göğüs çizgisi
  if (kas && !arka && !yan && ustT === 'atlet') { p(6, 10 + b, ton(ust, -.25)); p(9, 10 + b, ton(ust, -.25)); }
  if (aks === 'canta') { if (arka) { r(5, 9 + b, 10, 12, '#6b4a2a'); r(5, 9 + b, 10, 9 + b, '#8a6238'); p(7, 11, '#d9a52b'); } else if (yan) r(10, 9 + b, 11, 12, '#6b4a2a'); else { p(gx0, 9 + b, '#4a3220'); p(gx1, 9 + b, '#4a3220'); } }
  if (aks === 'atki') { r(gx0, 8 + b, gx1, 8 + b, '#c94f3c'); if (!arka && !yan) r(9, 9 + b, 9, 11, '#c94f3c'); }
  // kollar (adımda sallanır)
  const kol = (x, dy, w = 0) => {
    const kisa = ustT === 'tisort' || ustT === 'forma', ciplak = ustT === 'atlet';
    r(x, 8 + b + dy, x + w, 9 + b + dy, ciplak ? ten : ust);
    r(x, 10 + b + dy, x + w, 10 + b + dy, kisa || ciplak ? ten : ust); r(x, 11 + b + dy, x + w, 11 + b + dy, ten);
    if (ciplak && w) p(x, 9 + b + dy, ton(ten, -.15)); // pazı
  };
  if (yan) kol(f === 1 ? 6 : f === 3 ? 8 : 7, 0, kas ? 1 : 0);
  else if (kas) { kol(2, f === 1 ? -1 : 0, 1); kol(12, f === 3 ? -1 : 0, 1); }
  else { kol(ince ? 5 : 4, f === 1 ? -1 : 0); kol(ince ? 10 : 11, f === 3 ? -1 : 0); }
  // kafa
  const hy = 2 + b;
  r(5, hy, 10, hy + 5, ten); r(6, hy + 6, 9, hy + 6, ten);
  r(10, hy + 1, 10, hy + 5, ton(ten, -.1));
  // yüz
  if (!arka) {
    if (yan) { p(6, hy + 3, EYE); if (kiz) p(6, hy + 2, EYE); p(5, hy + 4, ton(ten, -.12)); }
    else { p(6, hy + 3, EYE); p(9, hy + 3, EYE); if (kiz) { p(6, hy + 2, EYE); p(9, hy + 2, EYE); p(5, hy + 4, '#f0a0a0'); p(10, hy + 4, '#f0a0a0'); } }
  }
  // saç
  const S = sac, ust1 = hy - 1;
  if (sacT === 'mohikan') { r(7, ust1 - 2, 8, hy + (arka ? 4 : 0), S); r(5, hy, 6, hy, ton(ten, -.12)); r(9, hy, 10, hy, ton(ten, -.12)); }
  else if (sacT !== 'kel') {
    r(5, ust1, 10, ust1, S); r(4, hy, 11, hy + 1, S);
    if (arka) r(4, hy, 11, hy + 4, S);
    else if (yan) { r(7, hy, 11, hy + 3, S); r(5, hy, 6, hy + 1, S); }
    else { r(4, hy + 2, 4, hy + 3, S); r(11, hy + 2, 11, hy + 3, S); p(6, hy + 2, S); p(7, hy + 2, S); }
    if (sacT === 'dagnik') { p(4, ust1, S); p(11, ust1, S); p(7, ust1 - 1, S); p(9, ust1 - 1, S); }
    if (sacT === 'uzun') { if (arka) r(4, hy, 11, hy + 8, S); else if (yan) r(8, hy, 11, hy + 7, S); else { r(4, hy + 2, 4, hy + 7, S); r(11, hy + 2, 11, hy + 7, S); } }
    if (sacT === 'atkuyrugu') { if (arka) r(7, hy + 4, 8, hy + 8, S); else if (yan) { r(11, hy + 1, 12, hy + 5, S); } else { r(11, hy + 3, 12, hy + 6, S); } }
    if (sacT === 'topuz') { r(6, ust1 - 2, 9, ust1 - 1, S); }
    if (sacT === 'kakul' && !arka) { if (yan) r(4, hy + 2, 6, hy + 2, S); else r(5, hy + 2, 10, hy + 2, S); }
    if (sacT === 'yana') { r(4, ust1, 9, ust1, S); p(10, ust1 - 1, S); p(11, ust1, S); if (!arka && !yan) { G[hy + 2][6] = ten; G[hy + 2][7] = ten; p(9, hy + 2, S); p(10, hy + 2, S); } }
    if (sacT === 'kivircik') { r(3, hy, 12, hy + 2, S); r(4, ust1 - 1, 11, ust1, S); if (!yan && !arka) { p(3, hy + 3, S); p(12, hy + 3, S); } if (arka) r(3, hy, 12, hy + 5, S); }
  } else if (arka) r(5, hy, 10, hy + 1, ton(ten, -.15));
  // sakal / bıyık
  if (!arka) {
    const SK = sac;
    if (sakT === 'biyik') { if (yan) r(4, hy + 4, 6, hy + 4, SK); else r(6, hy + 4, 9, hy + 4, SK); }
    if (sakT === 'sakal') { if (yan) { r(5, hy + 4, 8, hy + 6, SK); p(5, hy + 4, ton(ten, -.12)); } else { r(5, hy + 4, 5, hy + 5, SK); r(10, hy + 4, 10, hy + 5, SK); r(6, hy + 5, 9, hy + 6, SK); p(7, hy + 5, ton(ten, -.25)); p(8, hy + 5, ton(ten, -.25)); } }
    if (sakT === 'kirli') { const k = ton(ten, -.28); if (yan) { p(5, hy + 5, k); p(6, hy + 6, k); p(7, hy + 5, k); } else { p(5, hy + 5, k); p(10, hy + 5, k); p(6, hy + 6, k); p(8, hy + 6, k); p(7, hy + 5, k); p(9, hy + 6, k); } }
  }
  // gözlük: tek satır. Gri çerçeve, gözlerin yerinde beyaz cam parlaması (saçla karışmasın diye çerçeve açık renk)
  if (gozT !== 'yok' && !arka) {
    const gun = gozT === 'gunes', F = gun ? '#14141c' : '#6a6a80', CAM = gun ? '#2a2a3a' : '#e8f6ff';
    if (yan) { p(5, hy + 3, F); p(6, hy + 3, CAM); p(7, hy + 3, F); r(8, hy + 3, 10, hy + 3, F); }
    else { r(5, hy + 3, 10, hy + 3, F); p(6, hy + 3, CAM); p(9, hy + 3, CAM); if (!gun) { p(6, hy + 4, ton(ten, -.08)); p(9, hy + 4, ton(ten, -.08)); } }
  }
  // şapka
  if (sapT === 'kep') {
    r(4, ust1 - 1, 11, hy, sp); r(4, hy, 11, hy, ton(sp, -.2));
    if (dir === 0) r(4, hy + 1, 11, hy + 1, ton(sp, -.3));
    else if (yan) r(2, hy + 1, 6, hy + 1, ton(sp, -.3));
    p(7, ust1 - 1, '#fff');
  } else if (sapT === 'bere') { r(4, ust1 - 1, 11, hy, sp); r(4, hy, 11, hy, ton(sp, -.25)); p(7, ust1 - 2, sp); p(8, ust1 - 2, sp); }
  if (aks === 'kulaklik') { const K = '#3a3a44'; r(4, ust1 - 1, 11, ust1 - 1, K); r(3, hy + 1, 4, hy + 3, K); r(11, hy + 1, 12, hy + 3, K); p(3, hy + 2, '#c94f3c'); p(12, hy + 2, '#c94f3c'); }
  // kısa boy: gövdenin alt iki satırı çıkar, üstü iki piksel aşağı iner
  if (v('boy') === 'kisa') { const kes = [...G.slice(0, 10), ...G.slice(12)]; G.length = 0; G.push(Array(16).fill(null), Array(16).fill(null), ...kes); }
  // dış hat
  const out = G.map((row) => row.slice());
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (G[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => G[y + dy]?.[x + dx])) out[y][x] = OUT;
  }
  return out;
}

// { sheet: 64x64 canvas, face: 12x12 canvas (diyalog portresi) }
export function karakterCiz(L) {
  const sheet = document.createElement('canvas'); sheet.width = 64; sheet.height = 64; const x = sheet.getContext('2d');
  for (let f = 0; f < 4; f++) for (const [col, dir, ayna] of [[0, 0, 0], [1, 1, 0], [2, 2, 0], [3, 2, 1]]) {
    const G = kare(L, dir, f);
    for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const c = G[yy][ayna ? 15 - xx : xx]; if (c) { x.fillStyle = c; x.fillRect(col * 16 + xx, f * 16 + yy, 1, 1); } }
  }
  const face = document.createElement('canvas'); face.width = 14; face.height = 14; const fx = face.getContext('2d');
  fx.fillStyle = '#d9cfb8'; fx.fillRect(0, 0, 14, 14); fx.drawImage(sheet, 1, 0, 14, 14, 0, 1, 14, 14);
  return { sheet, face };
}
export const rastgele = () => { const L = {}; for (const k of Object.keys(SECENEK)) L[k] = Math.random() * SECENEK[k].length | 0; return L; };
