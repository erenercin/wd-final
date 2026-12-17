// Kampüs krokisi: GERÇEK harita (mapdata.js, OpenStreetMap). Burada yalnızca oyunun kullandığı
// önemli noktalar, oyun alanı sınırı ve bölge çitleri var. x = doğu, z = güney (kuzey = -z).
import { surfaceY, byTag, gates, roads, inPoly } from './mapdata.js';

// Bina 3 (AMF) iç mekanı haritanın çok dışında, havada (y≈300) ayrı bir oda
export const INTERIOR = { x: 0, z: 1500, w: 22, d: 14 };
const IN_INTERIOR = (z) => z > 1000;
/** Zemin yüksekliği (yol/kaldırım/merdiven dahil) */
export const H = (x, z) => (IN_INTERIOR(z) ? 300 : surfaceY(x, z));

// ---------- önemli noktalar ----------
const nz = gates.find((g) => g.no === 1);                    // nizamiye (batı, Şile yolu tarafı)
export const GATE = { x: nz.x, z: nz.z, dir: nz.ic };        // dir: içeri doğru birim vektör
export const START = { x: nz.x - nz.ic[0] * 20, z: nz.z - nz.ic[1] * 20 + 2 };
/** Nizamiyenin yerel koordinatı -> dünya. lx: yana (+ kuzey kanadı), lz: içeri doğru */
export const GATE_ROT = Math.atan2(nz.ic[0], nz.ic[1]);
export const gateLocal = (lx, lz) => [nz.x + lx * Math.cos(GATE_ROT) + lz * Math.sin(GATE_ROT), nz.z - lx * Math.sin(GATE_ROT) + lz * Math.cos(GATE_ROT)];
const [axeX, axeZ] = gateLocal(-1.6, -5.5);
export const AXE = { x: axeX, z: axeZ };                     // balta: araç girişinin hemen önünde, kırık bariyerin dibinde
export const JUNCTION = { x: -92, z: 84 };                   // üst / orta / alt yolların ayrıldığı yer

/** Bir binanın giriş kapısı: binalar.json'daki giriş kenarının ortası, dışa doğru `out` metre */
export function doorOf(tag, edge, t = 0.5, out = 1.6) {
  const b = byTag(tag), p = b.poly, n = p.length;
  const i = edge ?? b.look.giris?.kenar ?? 0, k = edge == null ? b.look.giris?.konum ?? t : t;
  const a = p[i], c = p[(i + 1) % n];
  const x = a[0] + (c[0] - a[0]) * k, z = a[1] + (c[1] - a[1]) * k;
  // dış normal: çokgenin dışına bakan yön
  let nx = c[1] - a[1], nzz = -(c[0] - a[0]); const L = Math.hypot(nx, nzz); nx /= L; nzz /= L;
  if (inPoly(x + nx * 0.5, z + nzz * 0.5, p)) { nx = -nx; nzz = -nzz; }
  return { x: x + nx * out, z: z + nzz * out, nx, nz: nzz, yaw: Math.atan2(-nx, -nzz) };
}

export const SFL = byTag('SFL');                             // hazırlık binası
export const PLAZA_HAZ = { x: 152, z: 172, r: 16 };          // SFL önü üç havuzlu tuğla meydan
export const BINA3 = byTag('AMF');                           // hoca burada
export const BINA3_DOOR = doorOf('AMF');
export const DK = byTag('DK');
// DK girişi: güney yüzdeki içe gömülü girinti (kenar 13). Binanın kapı paneli de buraya çizilsin.
DK.look.giris = { ...DK.look.giris, kenar: 13, konum: 0.5 };
export const DK_DOOR = doorOf('DK');
export const KAHVE = byTag('KAFE');                          // orta-üst bağlantı köşesindeki kafe
export const DK_PARK = { x: 140, z: 8 };                     // DK'nın doğusundaki otopark

// ---------- Oyun alanı ----------
// Güney sınırı Şile yolu: yol okulun DIŞINDA kalır. Sınır, yolun kuzey kenarı ile kampüs yollarının (alt yol,
// SFL halkası) arasından geçen duvar-çittir. Diğer yönler düz.
const segs = (pred) => roads.filter(pred).flatMap((r) => r.pts.slice(0, -1).map((p, i) => [p, r.pts[i + 1], r]));
const highway = segs((r) => r.cizgi && r.gen >= 7);
const campusRoads = segs((r) => !r.cizgi && (r.tur === 'asfalt' || r.tur === 'kaldirim'));
const zAt = (list, x, filter) => {
  const out = [];
  for (const [a, b, r] of list) {
    if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue;
    const z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    if (filter(a, b, z)) out.push([z, r.gen / 2]);
  }
  return out;
};
function southEdge(x) {
  const hw = zAt(highway, x, (a, b, z) => z > 20).sort((p, q) => p[0] - q[0])[0];
  if (!hw) return 246;
  const [zH, hH] = hw;
  let z = zH - hH - 2.4;                                     // yol kenarından 2.4 m içeride
  for (const [zN, hN] of zAt(campusRoads, x, (a, b, zz) => Math.abs(b[1] - a[1]) < 1.2 * Math.abs(b[0] - a[0]) && zz < zH && zz > zH - 16)) {
    if (zN + hN + 0.4 > z) z = Math.max((zN + hN + zH - hH) / 2, Math.min(zH - hH - 0.3, zN + hN + 0.4));
  }
  return z;
}
const south = [];
for (let x = 268; x >= -215; x -= 3) south.push([x, southEdge(x)]);
south.push([-215, southEdge(-215)]);
export const PLAY = [[-215, -62], [268, -62], ...south];
export const BOUNDS = { minX: -215, maxX: 268, minZ: -62, maxZ: Math.max(...south.map((p) => p[1])) };

// ---------- Bölge çitleri ----------
// Her çit bir çizgi; yolun kestiği yerlerde otomatik bariyer olur (aynı anahtarlı bariyerler birlikte açılır).
//  sinir:   oyun alanı kenarı (Şile yolu tarafı duvar-çit) — hiç açılmaz
//  kapi:    nizamiyenin güney kanadından Şile yolu duvarına kısa çit (kapıdan başka giriş yok)
//  ust:     nizamiye yolunun kuzeyindeki sarmaşıklı istinat duvarı (Bordo yurtlar yukarıda) + kavşakta üst yol ağzı — hiç açılmaz
//  orta:    alt (yurtlar, SFL) | orta (DMF-LMF-AMF + üst iç yol + Kafe) — Bekçi'nin kumandasıyla açılır
//  dk:      orta | DK katı (istinat duvarının üstü, DK, otopark) — hocanın DK kartıyla açılır (doğu ucu)
export const BORDERS = [
  { key: 'sinir', style: 'duvarcit', pts: [...PLAY, PLAY[0]] },
  { key: 'kapi', style: 'duvarcit', pts: [gateLocal(-13, 0), gateLocal(-13, 0).map((v, i) => v + [-1.4, 7][i])] },
  { key: 'ust', style: 'sarmasik', pts: [[-215, 28.6], [-200.4, 30.6], [-186.8, 33.0], [-162.6, 43.5], gateLocal(13, 0), [-148.4, 49.2], [-115, 65], [-106, 63.5], [-90.7, 60.9]] },
  { key: 'orta', style: 'duvarcit', pts: [[-90.7, 60.9], [-75, 72], [-62, 80], [-60, 112], [-20, 114], [20, 117], [60, 119], [100, 116], [140, 110], [175, 104], [215, 100], [268, 98]] },
  { key: 'dk', style: 'duvarcit', pts: [[-100, -62], [-98, 44], [-92, 38.5], [-86, 35.8], [-80, 32.4], [-70, 30.5], [-62, 31.4], [-58, 33], [-34, 42.4], [-26, 45.6], [-16, 47.1], [-2, 47.4], [26, 48.9], [50, 50.4], [64, 51], [90, 44], [120, 38], [139.8, 33.8], [161, 8.6], [181.8, -16.2], [190, -30], [180, -45], [175, -62]] },
];
export const BARRIER_MAIN = { ust: [-98, 57.5], orta: [-61, 95.6], dk: [187, -34] }; // etkileşim noktası (en yakın bariyer)

// Yolun (merkez çizgisinin) çiti kestiği yerde bariyer, gerisi çit. Çitin yanından paralel geçen yol bariyer yapmaz.
const allSegs = segs(() => true);
export function borderPieces(border) {
  const P = border.pts, acc = [0];
  for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = acc[acc.length - 1], gaps = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    for (const [p, q, r] of allSegs) {
      if (Math.max(p[0], q[0]) < Math.min(ax, bx) - 8 || Math.min(p[0], q[0]) > Math.max(ax, bx) + 8) continue;
      if (Math.max(p[1], q[1]) < Math.min(az, bz) - 8 || Math.min(p[1], q[1]) > Math.max(az, bz) + 8) continue;
      const ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((p[0] - ax) * ez - (p[1] - az) * ex) / den, u = ((p[0] - ax) * dz - (p[1] - az) * dx) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const sin = Math.abs(den) / (L * (Math.hypot(ex, ez) || 1));
      const half = (r.gen / 2 + 0.7) / Math.max(0.35, sin), s0 = acc[i] + t * L;
      gaps.push([Math.max(0, s0 - half), Math.min(total, s0 + half)]);
    }
  }
  gaps.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const g of gaps) { const m = merged[merged.length - 1]; if (m && g[0] <= m[1] + 1.5) m[1] = Math.max(m[1], g[1]); else merged.push([...g]); }
  const at = (sv) => { let i = 0; while (i < P.length - 2 && acc[i + 1] < sv) i++; const t = (sv - acc[i]) / ((acc[i + 1] - acc[i]) || 1); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; };
  const span = (s0, s1, kind) => {
    if (s1 - s0 < 0.3) return null;
    const pts = [];
    for (let sv = s0; sv < s1; sv += 1) pts.push(at(sv));
    pts.push(at(s1));
    return { kind, pts };
  };
  const out = [];
  let cur = 0;
  for (const [g0, g1] of merged) { out.push(span(cur, g0, 'fence'), span(g0, g1, 'barrier')); cur = g1; }
  out.push(span(cur, total, 'fence'));
  return out.filter(Boolean);
}

// Harita sınırı. Bölge ayrımını çitler/bariyerler yapar.
export function allowed(x, z) {
  if (IN_INTERIOR(z)) return Math.abs(x - INTERIOR.x) < INTERIOR.w / 2 - 0.3 && Math.abs(z - INTERIOR.z) < INTERIOR.d / 2 - 0.3;
  return inPoly(x, z, PLAY);
}

/** Polyline'a en yakın mesafe */
export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
    best = Math.min(best, Math.hypot(x - (ax + vx * t), z - (az + vz * t)));
  }
  return best;
}

export const roadList = roads;
