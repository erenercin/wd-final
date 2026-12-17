// Hocanın gerçek kampüs haritası (src/world/data, OSM/ODbL + Mapzen) -> karo ızgarası.
// 1 karo = M metre. x = doğu, z = güney; karo (tx, ty) = (doğu, güney).
import { buildings, roads, areas, plazas, retaining, inPoly } from '../../src/world/mapdata.js';
import { START, GATE, PLAY, BORDERS, gateLocal } from '../../src/world/layout.js';

// Harita döndürülür: nizamiyeden içeri giden yol ekranda tam sağa (doğuya) baksın. Kampüsün ana yolları
// aşağı yukarı bu yönde, böylece karolar düz ve düzenli çıkar. Döndürme mesafeleri korur.
// ölçek: karo başına metre. Varsayılan 1.5 (2'de kampüs sıkışık duruyordu). Karşılaştırma için ?m=2
export const M = Number(new URLSearchParams(location.search).get('m')) || 1.5;
const K = 2 / M, OLD = (t) => (t + 0.5) * K - 0.5; // eski (2 m) karo koordinatlarını bu ölçeğe çevir
const ROT = Math.atan2(GATE.dir[1], GATE.dir[0]), RC = Math.cos(ROT), RS = Math.sin(ROT), GX = GATE.x, GZ = GATE.z;
const toLocal = (x, z) => [(x - GX) * RC + (z - GZ) * RS, -(x - GX) * RS + (z - GZ) * RC];
const fromLocal = (u, v) => [GX + u * RC - v * RS, GZ + u * RS + v * RC];
let U0 = 1e9, V0 = 1e9, U1 = -1e9, V1 = -1e9;
for (const p of [...buildings.flatMap((b) => b.poly), ...areas.flatMap((a) => a.poly)]) {
  const [u, v] = toLocal(p[0], p[1]); U0 = Math.min(U0, u); V0 = Math.min(V0, v); U1 = Math.max(U1, u); V1 = Math.max(V1, v);
}
U0 -= 50; V0 -= 50; U1 += 50; V1 += 50;
// HD: dış harita yüksekliği. Altına iç mekanlar için bir bant eklenir (IC_H satır): editör, çarpışma, çizim aynen çalışır.
const IC_H = 28;
export const W = Math.ceil((U1 - U0) / M), HD = Math.ceil((V1 - V0) / M), H = HD + IC_H;
export const toTile = (x, z) => { const [u, v] = toLocal(x, z); return [Math.floor((u - U0) / M), Math.floor((v - V0) / M)]; };
export const toWorld = (tx, ty) => fromLocal(U0 + (tx + 0.5) * M, V0 + (ty + 0.5) * M);
export const ROT_DEG = ROT * 180 / Math.PI;
export const idx = (x, y) => y * W + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export const T = { CIM: 0, UZUN: 1, ASFALT: 2, KALDIRIM: 3, TOPRAK: 4, MERDIVEN: 5, MEYDAN: 6, OTOPARK: 7, SAHA: 8, SU: 9, BINA: 10, DUVAR: 11, ORMAN: 12, CIT: 13, SARMASIK: 14, BARIYER: 15, ISTINAT: 16,
  // malzemeler (editör + iç mekanlar)
  MERMER: 17, PARKE: 18, HALI: 19, SERAMIK: 20, ICDUVAR: 21, KARANLIK: 22, CAM: 23, TUGLA: 24, BETON: 25 };
// deko: 11+ eşyalar. GECER: üstünden yürünür (kapı, sandalye, çıkış)
export const D = { KAPI: 11, SIRA: 12, SANDALYE: 13, KURSU: 14, TAHTA: 15, SAKSI: 16, BANK: 17, FISKIYE: 18, KORKULUK: 19, KITAPLIK: 20, LAMBA: 21, COP: 22, KOLON: 23, DANISMA: 24, CIKIS: 25, MASA: 26, MOLOZ: 27, CATLAK: 28 };
export const GECER = new Set([D.KAPI, D.SANDALYE, D.CIKIS, D.CATLAK]);
export const ter = new Uint8Array(W * H);          // zemin türü
export const bina = new Int16Array(W * H).fill(-1); // hangi bina
export const deko = new Uint8Array(W * H);          // 0 yok, 1 çiçek, 2 çalı (katı), 3 ağaç sol-üst (2x2, katı), 4 ağacın diğer karoları
export const solid = new Uint8Array(W * H);

const feat = new Uint8Array(W * H);         // harita verisinde bir şey var mı (orman olmasın)
const tget = (x, y) => (inside(x, y) ? ter[idx(x, y)] : T.ORMAN);
export { tget as terAt };

// çokgeni karolara dök
function tileBox(pts, pad = 0) {
  let a = [1e9, 1e9, -1e9, -1e9];
  for (const [x, z] of pts) { const [tx, ty] = toTile(x, z); a = [Math.min(a[0], tx), Math.min(a[1], ty), Math.max(a[2], tx), Math.max(a[3], ty)]; }
  const k = Math.ceil(pad / M) + 1;
  return [a[0] - k, a[1] - k, a[2] + k, a[3] + k];
}
function fillPoly(poly, fn) {
  const [tx0, ty0, tx1, ty1] = tileBox(poly);
  for (let y = Math.max(0, ty0); y <= Math.min(H - 1, ty1); y++)
    for (let x = Math.max(0, tx0); x <= Math.min(W - 1, tx1); x++) {
      const [wx, wz] = toWorld(x, y);
      if (inPoly(wx, wz, poly)) fn(idx(x, y), x, y);
    }
}
// kalın çizgiyi karolara dök
function fillLine(pts, hw, fn) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const [tx0, ty0, tx1, ty1] = tileBox([pts[i], pts[i + 1]], hw);
    for (let y = Math.max(0, ty0); y <= Math.min(H - 1, ty1); y++)
      for (let x = Math.max(0, tx0); x <= Math.min(W - 1, tx1); x++) {
        const [wx, wz] = toWorld(x, y), t = Math.max(0, Math.min(1, ((wx - ax) * dx + (wz - az) * dz) / L2));
        if (Math.hypot(wx - ax - t * dx, wz - az - t * dz) <= hw) fn(idx(x, y), x, y);
      }
  }
}

// 1) alanlar
const AREA = { cim: T.CIM, cayir: T.UZUN, saha: T.SAHA, otopark: T.OTOPARK, su: T.SU };
for (const a of areas) fillPoly(a.poly, (i) => { ter[i] = AREA[a.tur] ?? T.CIM; feat[i] = 1; });
for (const p of plazas) fillPoly(p.poly, (i) => { if (ter[i] !== T.SU) ter[i] = T.MEYDAN; feat[i] = 1; });
// 2) yollar (öncelik sırasıyla: toprak < kaldırım < asfalt < merdiven)
const ROAD = { toprak: T.TOPRAK, kaldirim: T.KALDIRIM, asfalt: T.ASFALT, merdiven: T.MERDIVEN };
// Okul düzenli: kampüs içi asfalt yollar biraz genişletilir (en az 3 karo) ve iki yanına 1 karo kaldırım eklenir.
const asfaltHW = (r) => (r.cizgi ? Math.max(r.gen / 2, 2.2) : Math.max(r.gen / 2 * 1.2, 2.6));
const SOFT = new Set([T.CIM, T.UZUN, T.TOPRAK]);
for (const r of roads) if (r.tur === 'toprak') fillLine(r.pts, Math.max(r.gen / 2, 1.05), (i) => { ter[i] = T.TOPRAK; feat[i] = 1; });
for (const r of roads) if (r.tur === 'kaldirim') fillLine(r.pts, Math.max(r.gen / 2, 1.2), (i) => { ter[i] = T.KALDIRIM; feat[i] = 1; });
for (const r of roads) if (r.tur === 'asfalt') fillLine(r.pts, asfaltHW(r) + 2.1, (i) => { if (SOFT.has(ter[i])) { ter[i] = T.KALDIRIM; feat[i] = 1; } });
for (const r of roads) if (r.tur === 'asfalt') fillLine(r.pts, asfaltHW(r), (i) => { ter[i] = T.ASFALT; feat[i] = 1; });
for (const r of roads) if (r.tur === 'merdiven') fillLine(r.pts, Math.max(r.gen / 2, 1.2), (i) => { ter[i] = T.MERDIVEN; feat[i] = 1; });
// 3) binalar
// Nizamiye 3D'de bir yapı; 2D'de kapının kendisi (geçilir), sütunları ayrıca çiziliyor.
// Çapraz duran basit (dikdörtgene yakın) binalar karoya dökülünce merdiven gibi oluyor: onları aynı alanlı,
// eksene oturmuş dikdörtgen yapıyoruz (yollar her zaman önce gelir).
const PAVED = new Set([T.ASFALT, T.KALDIRIM, T.MERDIVEN, T.TOPRAK, T.MEYDAN, T.OTOPARK]);
function polyArea(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); }
function obb(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], th = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(th), s = Math.sin(th);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of p) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) { const um = (u0 + u1) / 2, vm = (v0 + v1) / 2; best = { area, th, a: u1 - u0, b: v1 - v0, cx: um * c - vm * s, cz: um * s + vm * c }; }
  }
  return best;
}
export const BINALAR = buildings.map((b, bi) => {
  let n = 0;
  if (b.ad === 'Nizamiye') return { ...b, bi, tiles: 0 };
  if (b.etiket === 'KAFE') b = { ...b, look: { ...b.look, duvar: '#1f1e24', cati: { ...(b.look.cati || {}), renk: '#3a3640', bicim: 'kirma' }, kafe: true } }; // siyah kafe
  // binanın ana kenar yönünü en yakın eksene oturt: çokgeni kendi merkezi etrafında döndür (L/U şekilli binalar da düz kenarlı çıkar)
  const o = obb(b.poly), rel = o.th - ROT, q90 = Math.PI / 2, off = rel - Math.round(rel / q90) * q90;
  if (Math.abs(off) > 0.05 && b.tur !== 'sundurma') {
    const c = Math.cos(-off), sn = Math.sin(-off), k = 0.94;
    const poly = b.poly.map(([x, z]) => { const dx = x - o.cx, dz = z - o.cz; return [o.cx + (dx * c - dz * sn) * k, o.cz + (dx * sn + dz * c) * k]; });
    fillPoly(poly, (i) => { if (!PAVED.has(ter[i]) && ter[i] !== T.BINA) { ter[i] = T.BINA; bina[i] = bi; feat[i] = 1; n++; } });
  } else fillPoly(b.poly, (i) => { ter[i] = T.BINA; bina[i] = bi; feat[i] = 1; n++; });
  return { ...b, bi, tiles: n };
});
// 4) istinat duvarları: yol/merdiven olmayan yerde kayalık duvar
for (const w of retaining) {
  const pts = w.map((p) => [p[0], p[1]]);
  fillLine(pts, 0.9, (i) => { if (ter[i] === T.CIM || ter[i] === T.UZUN || ter[i] === T.TOPRAK) ter[i] = T.DUVAR; });
}

// 4b) duvarlar ve çitler. Yolu kestiği yerde bariyer (kapalı).
//  sarmaşıklı duvar: nizamiye yolunun kuzeyi (girişten yurtlara atlanmasın)
//  duvar-çit: Şile yolu tarafı (PLAY'in güney kenarı) + kampüsün doğu/kuzey çevresi (kullanıcı krokisi)
const fromMapPx = (px, py) => [-300 + px * 0.9407, -430 + py * 0.9407]; // M haritası ekran görüntüsünden ölçüldü
const south = PLAY.slice(2).reverse();                                       // batıdan doğuya
const CEVRE = [
  [606, 706], [650, 712], [690, 708], [708, 670], [712, 610], [704, 560], [692, 515], [688, 470], [688, 430], [678, 395],
  [662, 345], [640, 305], [610, 275], [575, 258], [540, 250], [505, 238], [478, 210], [445, 178], [405, 158], [372, 148], [340, 145],
].map(([x, y]) => fromMapPx(x, y));
// OYUN ALANI (kullanıcının M haritasına kırmızıyla çizdiği bölge, karo koordinatı): nizamiye -> DK'nın üstü ->
// Kafe -> SFL -> Turuncu yurtlar -> alt yol. Dışarısı haritada görünür ama sınırda duvar-çit/bariyer var.
const ARAC_X = Math.round(OLD(85)); // Tesla sütunu = oyun alanının batı ucu
export const OYUN_ALANI = [[84.5,261.5],[88.5,261.5],[88.5,260.5],[98.5,260.5],[98.5,261.5],[120.5,261.5],[120.5,231.5],[137,224],[151,218],[154,203],[175,189],[205,169],[229,154],[249,143],[252,159],[252,175],[252,191],[257,209],[272,223],[287,237],[294,254],[272,270],[238,281],[200,286],[160,285],[124,278],[96,270],[70,266],[84.5,266],[84.5,261.5]].map(([x, y]) => [x === 84.5 ? ARAC_X - 0.5 : OLD(x), OLD(y)]);
const GATE_TX = toTile(GATE.x, GATE.z)[0];
const LINES = [
  { st: T.SARMASIK, side: -1, pts: BORDERS.find((b) => b.key === 'ust').pts },
  { st: T.CIT, side: 1, pts: south, force: true }, // Şile yolu ile alt yol yan yana: arada kesintisiz duvar-çit
  { st: T.CIT, side: 0, pts: [south[south.length - 1], ...CEVRE] },
];
// Çizgi yolun kenarına denk gelirse duvarı yolun dışına (side yönüne) kaydır; yol çizgiyi gerçekten kesiyorsa bariyer.
for (const L of LINES) {
  const cells = [];
  fillLine(L.pts, L.hw ?? M * 0.48, (i, x, y) => cells.push([i, x, y]));
  for (const [i, x, y] of cells) {
    const t = ter[i];
    if (t === T.BINA || t === T.SU || t === T.SARMASIK || t === T.CIT) continue;
    if (L.force && x < GATE_TX + 3) continue; // kapının batısı: Tesla zaten kapatıyor, çit kalabalık yapmasın
    if (L.force) { ter[i] = L.st; deko[i] = 0; feat[i] = 1; continue; }
    if (t === T.BARIYER) continue;
    if (!PAVED.has(t)) { ter[i] = L.st; feat[i] = 1; continue; }
    let put = -1;
    if (L.side) for (let k = 1; k <= 3; k++) { const yy = y + L.side * k; if (!inside(x, yy)) break; const u = ter[idx(x, yy)]; if (!PAVED.has(u)) { if (u !== T.BINA && u !== T.SU) put = idx(x, yy); break; } }
    if (put >= 0) { if (ter[put] !== T.BARIYER) { ter[put] = L.st; feat[put] = 1; } }
    else if (!L.side || PAVED.has(ter[idx(x, y + L.side * 3)] ?? 99)) { ter[i] = t === T.ASFALT ? T.BARIYER : L.st; feat[i] = 1; }
  }
}
// 4c) orta binaların (DMF-LMF-AMF) önündeki büyük istinat duvarı: orta yolun (veride yol 94) kuzey kaldırımının dibinde.
// Yukarı yan merdivenlerden çıkılır (veride duvarı kesen patika/merdivenler basamak olur), asfalt rampalar açık kalır.
{
  const r = roads[94], off = asfaltHW(r) + 3.1, pts = [];
  for (let k = 0; k < r.pts.length; k++) {
    const p = r.pts[k], a = r.pts[Math.max(0, k - 1)], b = r.pts[Math.min(r.pts.length - 1, k + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let nx = dz, nz = -dx;
    if (toLocal(p[0] + nx, p[1] + nz)[1] > toLocal(p[0], p[1])[1]) { nx = -nx; nz = -nz; } // kuzey (ekranda yukarı)
    const q = [p[0] + nx * off, p[1] + nz * off], [tx] = toTile(q[0], q[1]);
    if (tx >= OLD(128) && tx <= OLD(232)) pts.push(q);
  }
  const cells = [], on = new Set();
  fillLine(pts, M * 0.55, (i, x, y) => { cells.push([i, x, y]); on.add(i); });
  const HARDP = new Set([T.KALDIRIM, T.MERDIVEN, T.MEYDAN]);
  const upPath = (x, y) => { for (let k = 1; k <= 2; k++) { const j = idx(x, y - k); if (on.has(j)) continue; return HARDP.has(ter[j]); } return false; };
  const put = cells.map(([i, x, y]) => {
    const t = ter[i];
    if (t === T.BINA || t === T.SU || t === T.ASFALT || t === T.OTOPARK) return null;
    if (t === T.MERDIVEN || (HARDP.has(t) && upPath(x, y))) return T.MERDIVEN; // duvarı kesip binaya çıkan patika: basamak
    return T.ISTINAT;
  });
  cells.forEach(([i], k) => { if (put[k] != null) { ter[i] = put[k]; deko[i] = 0; feat[i] = 1; } });
}
// köşegen adımlarda duvar parçaları yalnızca köşeden değiyor: arayı doldur ki düz bir duvar gibi görünsün
{
  const isW = (x, y) => inside(x, y) && (ter[idx(x, y)] === T.CIT || ter[idx(x, y)] === T.SARMASIK || ter[idx(x, y)] === T.ISTINAT);
  const add = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isW(x, y))
    for (const dx of [-1, 1]) if (isW(x + dx, y + 1) && !isW(x + dx, y) && !isW(x, y + 1)) {
      for (const [ax, ay] of [[x + dx, y], [x, y + 1]]) { const u = ter[idx(ax, ay)]; if (!PAVED.has(u) && u !== T.BINA && u !== T.SU) { add.push([idx(ax, ay), ter[idx(x, y)]]); break; } }
    }
  for (const [i, t] of add) { ter[i] = t; feat[i] = 1; }
}
// nizamiye: kapı çizgisi ekranda dikey (yol yatay). Yolun üst ve alt kenarında kule, alt tarafta güvenlik kulübesi,
// çıkış şeridinde (kuzey yarı) kapalı bariyer kolu; giriş şeridi açık. Görseli oyun.js çiziyor.
const SOLIDISH = (t) => t === T.ISTINAT || t === T.BINA || t === T.SU || t === T.CIT || t === T.SARMASIK || t === T.ORMAN || t === T.DUVAR;
export const NIZAMIYE = (() => {
  const [gx, gy] = toTile(GATE.x, GATE.z), pav = (y) => inside(gx, y) && (PAVED.has(ter[idx(gx, y)]) || ter[idx(gx, y)] === T.BARIYER);
  let top = gy, bot = gy;
  while (pav(top - 1) && gy - top < 12) top--;
  while (pav(bot + 1) && bot - gy < 12) bot++;
  const mid = Math.floor((top + bot) / 2);
  const set = (x, y, t, d = 0) => { if (inside(x, y)) { const i = idx(x, y); ter[i] = t; deko[i] = d; feat[i] = 1; } };
  for (const y of [top - 1, top - 2, bot + 1, bot + 2]) set(gx, y, T.DUVAR, 5);          // kuleler
  for (let y = top; y < mid; y++) set(gx, y, T.BARIYER, 6);                             // çıkış şeridi kolu
  const kx = gx + 1, ky = top - 1;                                                       // kulübe (2x2): kuzey kaldırımı, yüzü yola
  for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(kx + a, ky + c, T.DUVAR, 7);
  // Tesla: nizamiyenin dışında, yolun ortasına çapraz park edilmiş; arkaya dönüş yok (yanlar duba + bariyer)
  const ax = ARAC_X, arac = [ax, mid - 2], kapat = [];
  let y0 = mid, y1 = mid;
  while (inside(ax, y0 - 1) && PAVED.has(ter[idx(ax, y0 - 1)]) && mid - y0 < 14) y0--;
  while (inside(ax, y1 + 1) && PAVED.has(ter[idx(ax, y1 + 1)]) && y1 - mid < 14) y1++;
  y0 = Math.max(y0, top - 2); y1 = Math.min(y1, bot + 2);
  for (let y = y0; y <= y1; y++) for (const a of [0, 1]) {
    const inCar = y >= mid - 2 && y <= mid + 1;
    if (inCar) set(ax + a, y, T.DUVAR, 8);
    else if (a === 0) kapat.push(idx(ax, y));                                                                                // görünmez duvar (aşağıda)
  }
  return { x: gx, top, bot, mid, kulube: [kx, ky], orta: [gx, mid], arac, kapat, basla: [ax + 4, mid] };
})();

// 5) orman: her şeyden uzak boş çim -> ağaç (çok kaynaklı BFS)
const dist = new Uint8Array(W * H).fill(255), q = [];
for (let i = 0; i < W * H; i++) if (feat[i] || ter[i] !== T.CIM) { dist[i] = 0; q.push(i); }
for (let h = 0; h < q.length; h++) {
  const i = q[h], x = i % W, y = (i / W) | 0, d = dist[i] + 1;
  if (d > 8) continue;
  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + ax, ny = y + ay;
    if (inside(nx, ny) && dist[idx(nx, ny)] > d) { dist[idx(nx, ny)] = d; q.push(idx(nx, ny)); }
  }
}
let seed = 1234;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = idx(x, y);
  if (ter[i] === T.CIM && (dist[i] > 6 * K || x < 3 || y < 3 || x >= W - 3 || y >= H - 3)) ter[i] = T.ORMAN;
}
// ormanı 2x2 ağaçlarla doldur, artanlar çalı
for (let y = 0; y < H - 1; y += 2) for (let x = 0; x < W - 1; x += 2) {
  const all = [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => ter[idx(x + a, y + b)] === T.ORMAN);
  if (all) { deko[idx(x, y)] = 3; deko[idx(x + 1, y)] = deko[idx(x, y + 1)] = deko[idx(x + 1, y + 1)] = 4; }
}
for (let i = 0; i < W * H; i++) {
  if (ter[i] === T.ORMAN && !deko[i]) deko[i] = 2;
  else if (ter[i] === T.CIM && !deko[i]) { const r = rnd(); if (dist[i] >= 3 && r < 0.025) deko[i] = 2; else if (r < 0.06) deko[i] = 1; }
}

// 5b) oyun alanı dışı: görünür ama girilmez. Sınırda iki tarafı da yürünür olan yere çit (yol ise bariyer).
export const disari = new Uint8Array(W * H);
{
  const P = OYUN_ALANI, inA = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) c = !c; } return c; };
  // kullanıcının açtırdığı yollar (oyun alanı dışında kalan yol karoları da girilir): Sosyal Merkez'in batısındaki kuzey-güney yolu
  const ACIK_YOL = M === 1.5 ? [[329, 186, 360, 285]] : [], YOLT = new Set([T.ASFALT, T.KALDIRIM, T.MERDIVEN, T.TOPRAK]);
  const acik = (x, y) => YOLT.has(ter[idx(x, y)]) && ACIK_YOL.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!inA(x, y) && !acik(x, y)) disari[idx(x, y)] = 1;
  const BLOK = new Set([T.ISTINAT, T.BINA, T.SU, T.DUVAR, T.ORMAN, T.CIT, T.SARMASIK, T.BARIYER]), walk = (i) => !BLOK.has(ter[i]) && deko[i] < 2;
  const sinir = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = idx(x, y); if (!disari[i] || !walk(i)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const j = idx(x + a, y + b); return !disari[j] && walk(j); })) sinir.push(i);
  }
  const WALL = new Set([T.CIT, T.SARMASIK, T.ISTINAT]), nearWall = (i) => { const x = i % W, y = (i / W) | 0; for (let k = -2; k <= 2; k++) if (k && inside(x, y + k) && WALL.has(ter[idx(x, y + k)])) return true; return false; };
  for (const i of sinir) { if (nearWall(i) || i % W < GATE_TX + 3) continue; /* kapı önü sade: orada sınır görünmez */ ter[i] = ter[i] === T.ASFALT || ter[i] === T.OTOPARK ? T.BARIYER : T.CIT; deko[i] = 0; feat[i] = 1; }
}

// kapının dışı (Tesla'nın arkası) sade kalsın: oradaki bariyerler asfalta döner
for (let i = 0; i < W * H; i++) if (disari[i] && ter[i] === T.BARIYER && i % W < ARAC_X && Math.abs(((i / W) | 0) - NIZAMIYE.mid) < 20) ter[i] = T.ASFALT;

function KAPILAR_ON(b) { // KAPILAR hesaplanmadan önce: binanın alt kenarının orta sütunu
  if (!b) return null; let x0 = 1e9, x1 = -1;
  for (let i = 0; i < W * HD; i++) if (bina[i] === b.bi) { const x = i % W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const [gx] = b.look.giris ? (() => { const p = b.poly, n = p.length, g = b.look.giris, a = p[g.kenar % n], c = p[(g.kenar + 1) % n]; return toTile(a[0] + (c[0] - a[0]) * (g.konum ?? .5), a[1] + (c[1] - a[1]) * (g.konum ?? .5)); })() : [Math.round((x0 + x1) / 2)];
  return [Math.max(x0 + 2, Math.min(x1 - 2, gx))];
}
export const gizli = new Uint8Array(W * H); // görünmez duvar: çizilmez ama geçilmez
export const FISKIYE = []; // yuvarlak havuz çizimleri: {x, y, R} karo
// 5b2) Hazırlık (SFL) önü: yuvarlak tuğla meydan, ortada fıskiyeli havuz, iki yanda hilal havuzlar, binaya basamaklı yol (yukarı eğim)
{
  const sfl = BINALAR.find((b) => b.etiket === 'SFL'), kp = KAPILAR_ON(sfl);
  if (sfl && kp) {
    const cx = kp[0]; let y1 = -1; for (let y = 0; y < HD; y++) if (bina[idx(cx, y)] === sfl.bi) y1 = y;
    const top = y1 + 1; let yol = top; while (yol < top + 30 && ter[idx(cx, yol)] !== T.ASFALT) yol++;
    const R = 6.8, cy = Math.min(top + 9, yol - 9);
    // havuzlar çizimde yuvarlak çizilir (oyun.js drawFiskiye); altındaki karolar meydan + görünmez duvar
    const set = (x, y, t, d = 0, gz = 0) => { if (inside(x, y) && ter[idx(x, y)] !== T.BINA) { const i = idx(x, y); ter[i] = t; deko[i] = d; feat[i] = 1; disari[i] = 0; gizli[i] = gz; } };
    for (let y = top; y < yol; y++) for (let x = cx - 17; x <= cx + 17; x++) {
      const i = idx(x, y), dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), t = ter[i];
      const apron = dy > 0 && Math.abs(dx) <= R + dy * 0.8, kres = d > R + 0.4 && d <= R + 2.1 && Math.abs(dx) > 3.2 && dy < 3;
      if (d <= 2.9) set(x, y, T.MEYDAN, dx === 0 && dy === 0 ? D.FISKIYE : 0, 1);
      else if (kres) set(x, y, T.MEYDAN, 0, 1);
      else if (d <= R + 0.4 || apron) set(x, y, dy > 0 && Math.round(dy) === Math.round(R + 3) ? T.MERDIVEN : T.MEYDAN);
      else if (Math.abs(dx) <= 1 && dy < 0) set(x, y, T.MERDIVEN);
      else if (t === T.MEYDAN || t === T.SU || t === T.KALDIRIM) set(x, y, T.CIM);
    }
    FISKIYE.push({ x: cx, y: cy, R });
    for (const [x, y, d] of [[cx - 4, cy + 5, D.BANK], [cx + 4, cy + 5, D.BANK], [cx - 10, cy + 6, D.LAMBA], [cx + 10, cy + 6, D.LAMBA], [cx - 2, top, D.SAKSI], [cx + 2, top, D.SAKSI]]) if (inside(x, y) && !gizli[idx(x, y)]) deko[idx(x, y)] = d;
  }
}
// 5b3) iç mekan bandı: dış haritanın altı. Boş yer karanlık; odalar ASCII planlardan.
export const IC = {};
{
  for (let y = HD; y < H; y++) for (let x = 0; x < W; x++) { const i = idx(x, y); ter[i] = T.KARANLIK; deko[i] = 0; disari[i] = 0; }
  // AMF: girince solda lobi (mermer, kırmızı halı, danışma), sağda derslik (amfi sıraları, kürsü, tahta). Web Design hocası kürsüde.
  //  # duvar, c cam, m mermer, p parke, h halı, S merdiven, o kolon, R danışma, b saksı, B bank, s sıra, k kürsü, t tahta, L kitaplık, D kapı, E çıkış
  const LOBI = ['SSmmmmmmmmmmmmmmb', 'SSmmmmmmmmmmmmmmm', 'mmmmmmmmmmmmmmmmm', 'mmmmRRRRRRRRmmmmm', 'mmmmmmmmmmmmmmmmm', 'mmmommmmmmmmmommm', 'mmmmmmmhhhmmmmmmm', 'bmmmmmmhhhmmmmmmb', 'mmmmmmmhhhmmmmmmm', 'mmmommmhhhmmmommm',
    'mmmmmmmhhhmmmmmmm', 'BBmmmmmhhhmmmmmmm', 'mmmmmmmhhhmmmmmmm', 'mmmmmmmhhhmmmmmmm', 'mmmmmmmhhhmmmmmmm', 'mmmmmmmhhhmmmmmmm', 'mmmmmmmhhhmmmmmmm', 'bmmmmmmhhhmmmmmmb', 'mmmmmmmhhhmmmmmmm'];
  const DERS = ['pppppppppppppppppppp', 'pppppppppppppppppppp', 'pppppppkkkpppppppppp', 'pppppppppppppppppppp', 'pppppppppppppppppppp', 'psssssspppssssssssLL', 'pppppppppppppppppppp', 'psssssspppsssssssspp', 'pppppppppppppppppppp', 'psssssspppsssssssspp',
    'pppppppppppppppppppp', 'psssssspppsssssssspp', 'pppppppppppppppppppp', 'psssssspppsssssssspp', 'pppppppppppppppppppp', 'pppppppppppppppppppp', 'pppppppppppppppppppp', 'pppppppppppppppppppp', 'bppppppppppppppppppb'];
  const plan = ['#'.repeat(23) + 't'.repeat(12) + '#'.repeat(5)];
  for (let r = 0; r < 19; r++) plan.push('#' + LOBI[r] + (r === 16 ? 'D' : '#') + DERS[r] + ([2, 3, 6, 7, 10, 11, 14, 15].includes(r) ? 'c' : '#'));
  plan.push('#'.repeat(8) + 'EEE' + '#'.repeat(29));
  const X0 = 20, Y0 = HD + 3, MAP = { '#': [T.ICDUVAR], c: [T.CAM], m: [T.MERMER], p: [T.PARKE], h: [T.HALI], S: [T.MERDIVEN], o: [T.MERMER, D.KOLON], R: [T.MERMER, D.DANISMA], b: [T.MERMER, D.SAKSI], B: [T.MERMER, D.BANK],
    s: [T.PARKE, D.SIRA], k: [T.PARKE, D.KURSU], t: [T.ICDUVAR, D.TAHTA], L: [T.PARKE, D.KITAPLIK], D: [T.PARKE, D.KAPI], E: [T.MERMER, D.CIKIS] };
  plan.forEach((row, y) => [...row].forEach((ch, x) => { const [t, d = 0] = MAP[ch] || [T.KARANLIK]; const i = idx(X0 + x, Y0 + y); ter[i] = t; deko[i] = d; }));
  IC.amf = { ad: 'AMF içi', x0: X0, y0: Y0, w: 40, h: plan.length, giris: [X0 + 9, Y0 + 19], hoca: [X0 + 29, Y0 + 3] };
  // DK: yıkık dökük. Moloz, çatlak beton, çökmüş zemin (karanlık), devrilmiş sıralar, titreyen lambalar. En üstte final.
  //  x moloz, c çatlak, K çökmüş zemin, l lamba (oyun.js'te titreyen ışık), T tahta, k kürsü, L kitaplık, s sıra, o kolon, b kurumuş saksı, E çıkış
  const DKP = [
    '##########TTTTTTTTTTTTTT#########', '#L.....l.......kk.......l......L#', '#L..o.......................o..L#', '#.........c.........c...........#', '#..xx....................xx.....#',
    '#..o.....s.s..s.s..s.s.....o....#', '#...........c...........c.......#', '##########.......#####......#####', '#KKKK#xx......c..#KKK#......x...#', '#KKKK#...........#KKK#..........#',
    '#....#..l....xx..#...#....l.....#', '#.c..#...........#...#..........#', '#....#####...#####...####...#####', '#......................c........#', '#..o....x.....l.........o....x..#',
    '#...........c.......s...........#', '#..xx.........................b.#', '#......o.......c.......o........#', '#...............................#', '###############EEE###############'];
  const DX = 66, DY = HD + 4, DMAP = { '#': [T.ICDUVAR], '.': [T.BETON], x: [T.BETON, D.MOLOZ], c: [T.BETON, D.CATLAK], K: [T.KARANLIK], l: [T.BETON, D.LAMBA], T: [T.ICDUVAR, D.TAHTA], k: [T.BETON, D.KURSU],
    L: [T.BETON, D.KITAPLIK], s: [T.BETON, D.SIRA], o: [T.BETON, D.KOLON], b: [T.BETON, D.SAKSI], E: [T.BETON, D.CIKIS] };
  const lambalar = [];
  DKP.forEach((row, y) => [...row].forEach((ch, x) => { const [t, d = 0] = DMAP[ch] || [T.KARANLIK]; const i = idx(DX + x, DY + y); ter[i] = t; deko[i] = d; if (ch === 'l') lambalar.push([DX + x, DY + y]); }));
  IC.dk = { ad: 'DK içi', x0: DX, y0: DY, w: 33, h: DKP.length, giris: [DX + 16, DY + 18], boss: [DX + 16, DY + 2], asistan: [DX + 12, DY + 7], lambalar };
}
// 5c) elle düzenlemeler (oyun içi editör, F2). Kayıt: kampus2d/data/duzenleme.json = { "<ölçek>": { "x,y": {t, d, a, g} } } (g: görünmez duvar)
//  t zemin türü, d deko, a oyun alanı (1 içeride, 0 dışarıda). Ölçek değişince o ölçeğin kendi düzenlemeleri kullanılır.
let kayit = {};
try { const r = await fetch(new URL('../data/duzenleme.json', import.meta.url), { cache: 'no-store' }); if (r.ok) kayit = await r.json(); } catch { /* kayıt yoksa boş */ }
export const DUZEN = kayit && typeof kayit === 'object' ? kayit : {};
const ED = (DUZEN[String(M)] ??= {});
for (const i of NIZAMIYE.kapat) gizli[i] = 1; // arabanın iki yanı: yol kapalı, duba yok
export const renk = new Map(); // editör renklendirmesi: karo -> '#rrggbb' (çarpma karışımıyla boyanır)
// DK yıkık: beton ve duvarlar lekeli, isli (sabit tohumlu rastgele; editör renkleri bunun üstüne yazar)
{ const D_ = IC.dk; let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let y = D_.y0; y < D_.y0 + D_.h; y++) for (let x = D_.x0; x < D_.x0 + D_.w; x++) { const i = idx(x, y), q = rnd();
    if (ter[i] === T.BETON) renk.set(i, q < .3 ? '#6e675e' : q < .6 ? '#857c70' : q < .8 ? '#978d7f' : '#5c574f');
    else if (ter[i] === T.ICDUVAR) renk.set(i, q < .5 ? '#7a7068' : '#968a7c'); } }
function uygula(i, e) { if (e.r != null) { if (e.r) renk.set(i, e.r); else renk.delete(i); } if (e.t != null) ter[i] = e.t; if (e.d != null) deko[i] = e.d; if (e.a != null) disari[i] = e.a ? 0 : 1; if (e.g != null) gizli[i] = e.g ? 1 : 0; }
for (const [k, e] of Object.entries(ED)) { const [x, y] = k.split(',').map(Number); if (inside(x, y)) uygula(idx(x, y), e); }

// 6) katılık
const SOLID_T = new Set([T.ISTINAT, T.BINA, T.SU, T.DUVAR, T.ORMAN, T.CIT, T.SARMASIK, T.BARIYER, T.ICDUVAR, T.KARANLIK, T.CAM, T.TUGLA]);
export const solidOf = (i) => (disari[i] || gizli[i] ? 1 : GECER.has(deko[i]) ? 0 : SOLID_T.has(ter[i]) || deko[i] >= 2 ? 1 : 0);
for (let i = 0; i < W * H; i++) solid[i] = solidOf(i);
// editör: bir karoyu değiştir ve kayda geçir
export function setTile(x, y, e) {
  if (!inside(x, y)) return;
  const i = idx(x, y), k = x + ',' + y;
  ED[k] = { ...(ED[k] || {}), ...e }; uygula(i, e); solid[i] = solidOf(i);
}
export const getTile = (x, y) => { const i = idx(x, y); return { t: ter[i], d: deko[i], a: disari[i] ? 0 : 1, g: gizli[i], r: renk.get(i) || '' }; };
export const duzenSayisi = () => Object.keys(ED).length;

// 7) bina cepheleri (her sütunda binanın en alt 2 karosu cephe), kapılar
export const cephe = new Uint8Array(W * H); // 0 çatı, 1 üst cephe, 2 alt cephe
for (let i = 0; i < W * H; i++) if (bina[i] >= 0) {
  const x = i % W, y = (i / W) | 0, b = bina[i];
  const below = (k) => inside(x, y + k) && bina[idx(x, y + k)] === b;
  cephe[i] = !below(1) ? 2 : !below(2) ? 1 : 0;
}
// çatı: her sütunda çatı karolarının üst yarısı aydınlık, ortası mahya, alt yarısı gölge
export const cati = new Uint8Array(W * H); // 1 üst, 2 mahya, 3 alt
for (let x = 0; x < W; x++) {
  let y = 0;
  while (y < H) {
    const i = idx(x, y);
    if (bina[i] >= 0 && cephe[i] === 0) {
      const b = bina[i]; let e = y;
      while (e + 1 < H && bina[idx(x, e + 1)] === b && cephe[idx(x, e + 1)] === 0) e++;
      const mid = Math.floor((y + e) / 2);
      for (let k = y; k <= e; k++) cati[idx(x, k)] = e - y < 2 ? 1 : k < mid ? 1 : k === mid ? 2 : 3;
      y = e + 1;
    } else y++;
  }
}
export const KAPILAR = [];
for (const b of BINALAR) {
  if (b.tiles < 4) continue;
  const p = b.poly, n = p.length, g = b.look.giris;
  let dx, dz;
  if (g) { const a = p[g.kenar % n], c = p[(g.kenar + 1) % n]; dx = a[0] + (c[0] - a[0]) * (g.konum ?? 0.5); dz = a[1] + (c[1] - a[1]) * (g.konum ?? 0.5); }
  let [tx, ty] = g ? toTile(dx, dz) : toTile(b.cx, b.cz);
  if (!g) ty += 1000;
  let best = null, bd = 1e9;
  for (let i = 0; i < W * H; i++) if (bina[i] === b.bi && cephe[i] === 2) {
    const x = i % W, y = (i / W) | 0;
    if (!inside(x, y + 1) || solid[idx(x, y + 1)]) continue;
    const d = Math.hypot(x - tx, (y - ty) * 0.6);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  if (best) KAPILAR.push({ x: best[0], y: best[1], b });
}
// AMF'nin kapısı güney (alt) cepheye: binanın en alt cephe sırasında, ortaya en yakın karo. Önüne küçük kaldırım.
{
  const k = KAPILAR.find((k) => k.b.etiket === 'AMF');
  if (k) {
    let best = null, bd = 1e9; const [mx] = toTile(k.b.cx, k.b.cz);
    for (let i = 0; i < W * HD; i++) if (bina[i] === k.b.bi && cephe[i] === 2) {
      const x = i % W, y = (i / W) | 0; if (!inside(x, y + 1) || solid[idx(x, y + 1)]) continue;
      const d = -y * 1000 + Math.abs(x - mx); if (d < bd) { bd = d; best = [x, y]; }
    }
    if (best) {
      [k.x, k.y] = best;
      for (let y = best[1] + 1; y <= best[1] + 2; y++) for (let x = best[0] - 1; x <= best[0] + 1; x++) if (inside(x, y) && !solid[idx(x, y)]) { const i = idx(x, y); ter[i] = T.KALDIRIM; deko[i] = 0; }
    }
  }
}
export const kapiAt = (x, y) => KAPILAR.find((k) => k.x === x && k.y === y);

// yürünebilir en yakın karo
export function nearestFree(tx, ty) {
  for (let r = 0; r < 40; r++)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = tx + dx, y = ty + dy;
      if (inside(x, y) && !solid[idx(x, y)]) return [x, y];
    }
  return [tx, ty];
}
export const BASLA = nearestFree(...NIZAMIYE.basla);
export const KAPI_NIZAMIYE = toTile(GATE.x, GATE.z);
