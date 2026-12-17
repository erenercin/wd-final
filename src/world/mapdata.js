// Gerçek kampüs verisi: "Şile Hikâyeleri" açık kaynak projesinden (kod MIT, harita © OpenStreetMap katkıda
// bulunanlar ODbL, yükseklik Mapzen Terrain Tiles). Veri dosyaları src/world/data/ altında, olduğu gibi kopyalandı.
// Koordinatlar metre: x = doğu, z = güney. Yükseklik gerçek (≈19 m SFL meydanı ... ≈52 m DK).

const load = (f) => fetch(new URL(`./data/${f}`, import.meta.url)).then((r) => r.json());
const [kampus, arazi, binalarJson] = await Promise.all([load('kampus.json'), load('arazi.json'), load('binalar.json')]);

// ---------- Arazi ızgarası ----------
function decode(g) {
  const bin = atob(g.veri), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const d = new Int16Array(bytes.buffer), v = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) v[i] = d[i] / 100;
  return { n: g.n, cell: g.hucre, start: g.bas, v };
}
export const grid = decode(arazi.ic);       // 3 m, ±630 m
const outer = decode(arazi.dis);             // 30 m, ±2400 m
function sample(g, x, z) {
  const gx = (x - g.start) / g.cell, gz = (z - g.start) / g.cell;
  const ix = Math.max(0, Math.min(g.n - 2, Math.floor(gx))), iz = Math.max(0, Math.min(g.n - 2, Math.floor(gz)));
  const fx = Math.max(0, Math.min(1, gx - ix)), fz = Math.max(0, Math.min(1, gz - iz));
  const i = iz * g.n + ix, p = g.v[i], q = g.v[i + 1], r = g.v[i + g.n], s = g.v[i + g.n + 1];
  // çizilen üçgenlerle aynı bölme (a,c,b / b,c,d)
  return fx + fz <= 1 ? p + (q - p) * fx + (r - p) * fz : s + (r - s) * (1 - fx) + (q - s) * (1 - fz);
}
const IC = -grid.start;
/** Çıplak arazi yüksekliği */
export const groundY = (x, z) => (Math.abs(x) <= IC && Math.abs(z) <= IC ? sample(grid, x, z) : sample(outer, x, z));

// ---------- Yollar (araziye oturtulmuş, [x,z,y]) ----------
export const LIFT = { asfalt: 0.05, toprak: 0.04, kaldirim: 0.09, merdiven: 0.02 };
export const roads = arazi.yollar; // { tur, gen, cizgi, pts:[[x,z,y]] }

// Haritada olmayan, bizim eklediğimiz kaldırımlar: nizamiyeye giden yolun iki yanı (kullanıcı isteği)
function sidewalk(pts, off, side) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (Math.sign(nz) !== side) { nx = -nx; nz = -nz; }  // side: -1 kuzey, +1 güney
    const x = pts[i][0] + nx * off, z = pts[i][1] + nz * off;
    out.push([x, z, groundY(x, z) + 0.05]);
  }
  return { tur: 'kaldirim', gen: 2, cizgi: false, ek: true, pts: out };
}
roads.push(
  sidewalk([[-200.66, 36.36], [-186.33, 38.74], [-159.75, 50.23], [-150.56, 54.3]], 4.2, -1),
  sidewalk([[-200.66, 36.36], [-162.08, 54.57], [-152.7, 58.58]], 4.2, 1),
);

// yürüme yüzeyi araması: 10 m hücrelere bölünmüş yol parçaları
const CELL = 10, cells = new Map(), SEG = [];
const key = (ix, iz) => (ix + 512) * 4096 + (iz + 512);
roads.forEach((r) => {
  const hw = r.gen / 2, k = LIFT[r.tur] ?? 0.05;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const p = r.pts[i], q = r.pts[i + 1], no = SEG.length;
    SEG.push([p[0], p[1], p[2] + k, q[0], q[1], q[2] + k, hw]);
    for (let ix = Math.floor((Math.min(p[0], q[0]) - hw) / CELL); ix <= Math.floor((Math.max(p[0], q[0]) + hw) / CELL); ix++)
      for (let iz = Math.floor((Math.min(p[1], q[1]) - hw) / CELL); iz <= Math.floor((Math.max(p[1], q[1]) + hw) / CELL); iz++) {
        const kk = key(ix, iz);
        if (!cells.has(kk)) cells.set(kk, []);
        cells.get(kk).push(no);
      }
  }
});
/** (x,z) bir yol şeridinin üstündeyse yüzey yüksekliği, değilse NaN */
export function roadY(x, z, pad = 0) {
  const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!l) return NaN;
  let h = NaN;
  for (const no of l) {
    const [ax, az, ay, bx, bz, by, hw] = SEG[no], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= hw + pad) { const y = ay + (by - ay) * t; if (!(y <= h)) h = y; }
  }
  return h;
}
/** Yürünen yüzey: yol varsa yol, yoksa arazi */
export function surfaceY(x, z) {
  const s = roadY(x, z);
  return Number.isNaN(s) ? groundY(x, z) : s;
}

// ---------- Binalar ----------
const KAT = 3.3;
const looks = binalarJson.gorunumler, info = binalarJson.binalar;
export const buildings = kampus.binalar.map((b) => {
  const i = info[b.id] ?? { ad: '', tur: 'diger', kat: 2, renk: '#cdc5b3', etiket: '' };
  const g = { ...(looks[i.gorunum ?? i.tur] ?? looks.diger), ...i };
  let cx = 0, cz = 0;
  for (const [x, z] of b.poly) { cx += x; cz += z; }
  cx /= b.poly.length; cz /= b.poly.length;
  const zb = arazi.binalar[b.id] ?? { zemin: surfaceY(cx, cz), taban: surfaceY(cx, cz) - 0.5 };
  return {
    id: b.id, poly: b.poly, ad: i.ad, tur: i.tur, kat: i.kat, renk: i.renk, etiket: i.etiket, look: g,
    cx, cz, floor: zb.zemin, base: zb.taban, height: i.kat * KAT, bodrum: g.bodrum ?? Math.max(0, Math.floor((zb.zemin - zb.taban) / KAT)),
  };
});
export const byTag = (etiket) => buildings.find((b) => b.etiket === etiket);

export const areas = kampus.alanlar;           // { tur: otopark|saha|su|cim|cayir, poly }
export const gates = kampus.kapilar;
export const plazas = arazi.meydanlar;         // { ad, kaplama, poly, y }
export const flats = arazi.duzAlanlar.map((d) => ({ ...areas[d.i], y: d.y })); // düzlenmiş alanlar (otopark, saha)
/** istinat duvarları: her nokta [önX, önZ, altY, üstY, arkaX, arkaZ, arkaY] */
export const retaining = arazi.duvarlar;

export function inPoly(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
export function distToEdges(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], dx = poly[i][0] - ax, dz = poly[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
