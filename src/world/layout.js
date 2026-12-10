// Kampüs krokisi (dünya birimi ≈ metre). x = doğu, z = güney (yukarısı kuzey = -z).
// Kaynak: kullanıcının renkli uydu haritası. Gerçek oranlar oyun için sıkıştırıldı.

// Kampüs eğimli: güney (hazırlık) en alçak, kuzey (DK) en yüksek. Zemin yüksekliği:
export const SLOPE = 0.08;
// Bina 3 iç mekanı haritanın dışında (z=300), zemini düz
export const INTERIOR = { x: 0, z: 300, w: 22, d: 14 };
export const H = (x, z) => (z > 250 ? 60 : SLOPE * (100 - z)) // iç mekan havada, dış zeminle çakışmasın;

export const GATE = { x: -128, z: -4 };          // giriş kapısı (batı, Şile Yolu tarafı)
export const START = { x: -142, z: -4 };          // oyuncu başlangıcı (kapının dışı)
export const JUNCTION = { x: -100, z: -4 };       // üç yolun ayrıldığı kavşak

// Yollar: renkler kullanıcının haritasıyla aynı mantıkta
export const ROADS = {
  giris: { pts: [[-160, -4], [-100, -4]], w: 9 },
  ust:   { pts: [[-100, -4], [-72, -24], [-16, -38], [112, -60]], w: 8 },              // kırmızı
  orta:  { pts: [[-100, -4], [-78, 20], [92, 20], [114, -14], [114, -60]], w: 8 },     // pembe (düz iç)
  alt:   { pts: [[-100, -4], [-100, 40], [-74, 72], [84, 72], [130, 62]], w: 8 },                 // yeşil
  ara:   { pts: [[-92, 46], [46, 46], [52, 70]], w: 4 },                                // sarı (binalar arası)
  ustIc: { pts: [[-100, -4], [-84, -4], [-72, -12], [-20, -13], [30, -14], [64, -16], [80, -26], [100, -38], [112, -42]], w: 5 }, // kahverengi (üst iç yol)
};

// Binalar: x,z merkez; w,d taban; h yükseklik; tex facade tipi
export const BUILDINGS = [
  { id: 'dk',     x: 12,  z: -73, w: 56, d: 20, h: 24, tex: 'facadeTall', roof: 'flat' },
  { id: 'bina1',  x: -51, z: 0,   w: 40, d: 15, h: 14, tex: 'facade' },
  { id: 'bina2',  x: 1,   z: 0,   w: 40, d: 15, h: 14, tex: 'facade' },
  { id: 'bina3',  x: 54,  z: -1,  w: 42, d: 17, h: 17, tex: 'facade' },
  { id: 'hazirlik', x: 80, z: 50, w: 40, d: 18, h: 12, tex: 'facadeGlass', roof: 'flat', rot: 0 },
  // küçük binalar (yurt tipi, dekor)
  { x: -48, z: 33, w: 18, d: 8, h: 9, tex: 'facade' },
  { x: -20, z: 33, w: 18, d: 8, h: 9, tex: 'facade' },
  { x: 8,   z: 33, w: 18, d: 8, h: 9, tex: 'facade' },
  { x: -40, z: 59, w: 18, d: 8, h: 9, tex: 'facade' },
  { x: -12, z: 59, w: 18, d: 8, h: 9, tex: 'facade' },
  // giriş yanındaki yüksek yurt binası (fotoğraftaki)
  { x: -138, z: -22, w: 30, d: 12, h: 20, tex: 'facadeTall' },
];

// Kahve: orta yol ile üst iç yolun bağlandığı köşe (kahve-orta-üst-baglantıyeri.png)
export const KAHVE = { x: 98, z: -20, w: 12, d: 8, rot: -0.5 };

// Hazırlık önündeki meydan
export const PLAZA_HAZ = { x: 80, z: 66, r: 10 };

// Oyun alanı sınırları
export const BOUNDS = { minX: -158, maxX: 134, minZ: -96, maxZ: 100 };

// Bölüm bariyerleri. a,b = iki uç noktası (yolu enine keser)
export const BARRIERS = {
  orta:    { a: [-95.6, 8.2],  b: [-87.3, -6.9] },   // kavşakta orta + üst iç yol ağzı (tek uzun bariyer)
  ust:     { a: [-93.1, -15.1], b: [-87.3, -6.9] },  // kavşakta üst (kırmızı) yol ağzı
  ustDogu: { a: [108.5, -50],  b: [119.5, -50] },    // doğuda orta yoldan üst yola çıkış
};

// Bölgeleri ayıran istinat duvarları (fotoğraflardaki beton duvarlar). [x1,z1,x2,z2]
export const WALLS = [
  // alt bölge | orta bölge
  [-95.6, 8.2, -95.6, 27], [-95.6, 27, 134, 27],
  // orta bölge | üst bölge (üst yolun güney kenarı)
  [-87.3, -6.9, -70, -19.7], [-70, -19.7, -15, -33.3], [-15, -33.3, 104.8, -53.9], [104.8, -53.9, 108.5, -50],
  [119.5, -50, 134, -50],
  // kavşağın kuzeyi
  [-106.5, -15.1, -93.1, -15.1],
];

// Polyline üzerindeki en yakın nokta mesafesi
export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    best = Math.min(best, Math.hypot(x - (ax + vx * t), z - (az + vz * t)));
  }
  return best;
}

// Harita sınırı + kapı dışında sadece giriş koridoru. Bölüm ayrımını duvar/bariyerler yapar.
export function allowed(x, z) {
  if (z > 250) return Math.abs(x - INTERIOR.x) < INTERIOR.w / 2 - 0.3 && Math.abs(z - INTERIOR.z) < INTERIOR.d / 2 - 0.3;
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return false;
  if (x < -106.5) return Math.abs(z - GATE.z) < 6.5;
  return true;
}

// Bir nokta hangi bölgede? 1 alt, 2 orta, 3 üst (kabaca; zombi yerleşimi ve minimap için)
export function zoneOf(x, z) {
  if (z > 27 || x < -95.6) return 1;
  const wz = x < -70 ? -6.9 + (x + 87.3) * (-12.8 / 17.3) : x < -15 ? -19.7 + (x + 70) * (-13.6 / 55) : -33.3 + (x + 15) * (-20.6 / 119.8);
  return z < wz ? 3 : 2;
}