// Yaratıklar, hareketler, durum etkileri ve savaş hesapları (çizimden bağımsız saf veri + kurallar).
import { tr, tf, DIL } from './dil.js';

export const TYPE_COL = { 'ATEŞ': '#e8542f', 'SU': '#3d8fd6', 'BİTKİ': '#3f9a43', 'ELEKTRİK': '#c99a00', 'NORMAL': '#8d8a83', 'KARANLIK': '#4a1466' };
const CHART = { 'SU>ATEŞ': 2, 'ATEŞ>BİTKİ': 2, 'BİTKİ>SU': 2, 'ELEKTRİK>SU': 2, 'ATEŞ>SU': .5, 'BİTKİ>ATEŞ': .5, 'SU>BİTKİ': .5, 'ELEKTRİK>BİTKİ': .5, 'ATEŞ>ATEŞ': .5, 'SU>SU': .5, 'BİTKİ>BİTKİ': .5, 'ELEKTRİK>ELEKTRİK': .5 };
export const etki = (mt, dt) => CHART[mt + '>' + dt] ?? 1;

// Durum etkileri: savaştan sonra da kalır, çaycı ya da yenilgi temizler.
export const DURUM = {
  yan: { ad: 'YAN', renk: '#e8542f', oldu: 'yanmaya başladı!', tur: 'yanıktan' },
  zeh: { ad: 'ZEH', renk: '#8a4fb8', oldu: 'zehirlendi!', tur: 'zehirden' },
  uyu: { ad: 'UYU', renk: '#6d7a8c', oldu: 'uykuya daldı!' },
  fel: { ad: 'FEL', renk: '#c99a00', oldu: 'felç oldu! Kıpırdamakta zorlanabilir.' },
};
export const STAT_AD = { atk: 'saldırısı', def: 'savunması', satk: 'özel saldırısı', sdef: 'özel savunması', spd: 'hızı', acc: 'isabeti' };
const STAT_KISA = { atk: 'saldırı', def: 'savunma', satk: 'özel saldırı', sdef: 'özel savunma', spd: 'hız', acc: 'isabet' };

// k: F fiziksel (saldırı/savunma), O özel (özel saldırı/özel savunma), D durum hareketi (hasar yok)
// st+sp: durum verme (sp şans, D'de her zaman), o: rakibin statı (op şans), ben: kendi statı,
// iyi: canın şu kadarını doldurur, geri: verilen hasarın şu kadarı kendine, kr: kritik şansı, not: çeşni mesajı
export const MOVES = {
  // ateş
  kor: { ad: 'Kor Atışı', tip: 'ATEŞ', k: 'F', g: 40 },
  kivilcim: { ad: 'Kıvılcım', tip: 'ATEŞ', k: 'O', g: 35, st: 'yan', sp: .1 },
  duman: { ad: 'Duman', tip: 'NORMAL', k: 'D', o: { acc: -1 } },
  alevtopu: { ad: 'Alev Topu', tip: 'ATEŞ', k: 'O', g: 55 },
  komur: { ad: 'Kömür Zırhı', tip: 'ATEŞ', k: 'D', ben: { def: 2 } },
  harla: { ad: 'Harla', tip: 'ATEŞ', k: 'D', ben: { atk: 2 } },
  firtina: { ad: 'Alev Fırtınası', tip: 'ATEŞ', k: 'O', g: 85, acc: 90, st: 'yan', sp: .1 },
  sonkor: { ad: 'Son Kor', tip: 'ATEŞ', k: 'F', g: 120, geri: 1 / 3 },
  isik: { ad: 'Göz Alıcı Işık', tip: 'NORMAL', k: 'D', o: { acc: -1 } },
  titrek: { ad: 'Titrek Alev', tip: 'ATEŞ', k: 'O', g: 45, st: 'yan', sp: .2 },
  fitil: { ad: 'Fitili Aç', tip: 'ATEŞ', k: 'D', ben: { satk: 2 } },
  huzme: { ad: 'Işık Huzmesi', tip: 'ATEŞ', k: 'O', g: 70, acc: 95 },
  // su
  kuyruk: { ad: 'Kuyruk Çırp', tip: 'NORMAL', k: 'F', g: 40 },
  fiskiye: { ad: 'Fıskiye', tip: 'SU', k: 'O', g: 40 },
  kaygan: { ad: 'Kaygan Zemin', tip: 'SU', k: 'D', o: { spd: -2 } },
  dalga: { ad: 'Havuz Dalgası', tip: 'SU', k: 'O', g: 55 },
  klor: { ad: 'Klor Bulutu', tip: 'SU', k: 'D', acc: 85, st: 'zeh' },
  yenilen: { ad: 'Rejenerasyon', tip: 'SU', k: 'D', iyi: .5 },
  tazyik: { ad: 'Tazyikli Su', tip: 'SU', k: 'F', g: 80, acc: 95 },
  sile: { ad: 'Şile Dalgası', tip: 'SU', k: 'O', g: 100, acc: 85 },
  // bitki
  dolan: { ad: 'Dolan', tip: 'NORMAL', k: 'F', g: 35, o: { spd: -1 }, op: .3 },
  yaprak: { ad: 'Yaprak Atış', tip: 'BİTKİ', k: 'O', g: 40 },
  polen: { ad: 'Uyku Poleni', tip: 'BİTKİ', k: 'D', acc: 75, st: 'uyu' },
  kirbac: { ad: 'Sarmaşık Kırbacı', tip: 'BİTKİ', k: 'F', g: 55 },
  foto: { ad: 'Fotosentez', tip: 'BİTKİ', k: 'D', iyi: .5 },
  diken: { ad: 'Dikenli Çit', tip: 'BİTKİ', k: 'D', ben: { def: 2 } },
  yfirtina: { ad: 'Yaprak Fırtınası', tip: 'BİTKİ', k: 'O', g: 85, acc: 90 },
  kok: { ad: 'Kök Salma', tip: 'BİTKİ', k: 'F', g: 100, acc: 85 },
  // elektrik
  ping: { ad: 'Ping', tip: 'ELEKTRİK', k: 'O', g: 40, st: 'fel', sp: .1 },
  kopma: { ad: 'Bağlantı Kopması', tip: 'NORMAL', k: 'O', g: 35, o: { acc: -1 }, op: .3, not: 'Sinyal gitti geldi!' },
  sarj: { ad: 'Hızlı Şarj', tip: 'ELEKTRİK', k: 'D', ben: { spd: 2 } },
  statik: { ad: 'Statik Yük', tip: 'ELEKTRİK', k: 'D', acc: 90, st: 'fel' },
  indir: { ad: 'Dosya İndir', tip: 'ELEKTRİK', k: 'O', g: 60 },
  guncel: { ad: 'Zorunlu Güncelleme', tip: 'NORMAL', k: 'D', acc: 70, st: 'uyu', not: 'Güncelleme yükleniyor... %3' },
  yildirim: { ad: '5G Yıldırımı', tip: 'ELEKTRİK', k: 'O', g: 90, acc: 90, st: 'fel', sp: .1 },
  // normal
  yapis: { ad: 'Yapışkan Darbe', tip: 'NORMAL', k: 'F', g: 40 },
  titre: { ad: 'Titreme', tip: 'NORMAL', k: 'D', o: { atk: -1 } },
  jole: { ad: 'Jöle Kalkan', tip: 'NORMAL', k: 'D', ben: { def: 2 } },
  eksi: { ad: 'Ekşi Koku', tip: 'NORMAL', k: 'O', g: 50, st: 'zeh', sp: .3 },
  tabldot: { ad: 'Tabldot Darbesi', tip: 'NORMAL', k: 'F', g: 80 },
  // yemekhane tabldotu
  zam: { ad: 'Zam Yağmuru', tip: 'NORMAL', k: 'D', o: { atk: -1, satk: -1 }, not: 'Fiyatlar yine arttı. Rakibin morali bozuldu.' },
  bayat: { ad: 'Dünden Kalma Ekmek', tip: 'NORMAL', k: 'F', g: 55, acc: 95 },
  corba: { ad: 'Yine Mercimek', tip: 'NORMAL', k: 'D', iyi: .5, not: 'Yine mercimek çorbası. Doyurdu ama mutlu etmedi.' },
  kuyrukf: { ad: 'Fiş Kuyruğu', tip: 'NORMAL', k: 'D', o: { spd: -2 }, not: 'Kuyruk kapıya kadar uzadı.' },
  // FF (gizli)
  cokus: { ad: 'Karanlık Çöküş', tip: 'KARANLIK', k: 'O', g: 110, acc: 95 },
  golge: { ad: 'Gölge Pençe', tip: 'KARANLIK', k: 'F', g: 90, kr: .3 },
  kesinti: { ad: 'Elektrik Kesintisi', tip: 'KARANLIK', k: 'O', g: 80, st: 'fel', sp: .3 },
  korku: { ad: 'Sonsuz Korku', tip: 'KARANLIK', k: 'D', o: { atk: -2, def: -1 }, not: 'Etraftaki bütün ışıklar söndü.' },
  devam: { ad: 'Devamsızlık Listesi', tip: 'NORMAL', k: 'D', o: { spd: -1, def: -1 }, not: 'Yoklama alındı. Senin adın yok!' },
  finalsinav: { ad: 'Final Sınavı', tip: 'KARANLIK', k: 'O', g: 95, acc: 90 },
  kirmizi: { ad: 'Kırmızı Kalem', tip: 'NORMAL', k: 'F', g: 75, kr: .25 },
  blok: { ad: 'Üç Saat Blok Ders', tip: 'KARANLIK', k: 'D', ben: { satk: 2, spd: 1 }, not: 'Teneffüs iptal edildi!' },
  kemir: { ad: 'Kemir', tip: 'NORMAL', k: 'F', g: 40 },
  sayfa: { ad: 'Sayfa Kesiği', tip: 'NORMAL', k: 'F', g: 35, kr: 1 / 4 },
  kafein: { ad: 'Kafein', tip: 'NORMAL', k: 'D', ben: { spd: 2 }, not: 'Üçüncü kahve, eller titriyor!' },
  toz: { ad: 'Kitap Tozu', tip: 'NORMAL', k: 'D', o: { acc: -1 } },
  dipnot: { ad: 'Dipnot', tip: 'NORMAL', k: 'F', g: 60 },
  ansik: { ad: 'Ansiklopedi', tip: 'NORMAL', k: 'F', g: 85, acc: 90 },
  gaga: { ad: 'Gaga', tip: 'NORMAL', k: 'F', g: 40 },
  soru: { ad: 'Zor Soru', tip: 'NORMAL', k: 'O', g: 45, o: { acc: -1 }, op: .3, not: 'Sınav stresi!' },
  mesai: { ad: 'Gece Mesaisi', tip: 'NORMAL', k: 'D', ben: { satk: 2 } },
  sikici: { ad: 'Sıkıcı Ders', tip: 'NORMAL', k: 'D', acc: 75, st: 'uyu', not: 'Slayt 1/248...' },
  kanat: { ad: 'Kanat Rüzgârı', tip: 'NORMAL', k: 'F', g: 60 },
  butunleme: { ad: 'Bütünleme', tip: 'NORMAL', k: 'O', g: 85, acc: 90 },
  spor: { ad: 'Spor Bulutu', tip: 'BİTKİ', k: 'O', g: 40, st: 'zeh', sp: .2 },
  kafa: { ad: 'Kafa Atma', tip: 'NORMAL', k: 'F', g: 40 },
  uykuspor: { ad: 'Uyku Sporu', tip: 'BİTKİ', k: 'D', acc: 75, st: 'uyu' },
  ag: { ad: 'Mantar Ağı', tip: 'BİTKİ', k: 'D', iyi: .5 },
  zspor: { ad: 'Zehirli Spor', tip: 'BİTKİ', k: 'D', acc: 90, st: 'zeh' },
  patlama: { ad: 'Mantar Patlaması', tip: 'BİTKİ', k: 'O', g: 80 },
  // efsanevi + ders notları
  diploma: { ad: 'Diploma Fırlat', tip: 'NORMAL', k: 'F', g: 90 },
  kep: { ad: 'Kep Atma', tip: 'NORMAL', k: 'O', g: 80, acc: 95 },
  staj: { ad: 'Staj Deneyimi', tip: 'NORMAL', k: 'D', ben: { atk: 1, def: 1 } },
  toren: { ad: 'Mezuniyet Töreni', tip: 'NORMAL', k: 'D', iyi: .5 },
  // su (oltayla tutulanlar)
  yuzgec: { ad: 'Yüzgeç Tokadı', tip: 'SU', k: 'F', g: 40 },
  kabarcik: { ad: 'Köpük', tip: 'SU', k: 'O', g: 35, o: { spd: -1 }, op: .3 },
  vantuz: { ad: 'Vantuz', tip: 'NORMAL', k: 'F', g: 50, o: { def: -1 }, op: .3, not: 'Lavabo açıcı gibi yapıştı!' },
  murekkep: { ad: 'Mürekkep Püskürt', tip: 'SU', k: 'D', o: { acc: -1 }, not: 'Ders notları lacivert oldu!' },
  sekiz: { ad: 'Sekiz Kol', tip: 'SU', k: 'F', g: 75, acc: 90 },
  girdap: { ad: 'Girdap', tip: 'SU', k: 'O', g: 60, o: { spd: -1 }, op: .3 },
  kabuk: { ad: 'Kabuk Kalkan', tip: 'NORMAL', k: 'D', ben: { def: 2 } },
  medya: { ad: 'Medya Sorgusu', tip: 'ELEKTRİK', k: 'O', g: 70, o: { spd: -1 }, op: .3, not: '@media (max-width: 0px) {...}' },
};

// taban statlar: hp, atk, def, satk (özel saldırı), sdef (özel savunma), spd; ogren: [seviye, hareket]
export const SPECIES = {
  mangal: { ad: 'Mangal', tip: 'ATEŞ', yol: 'Flam/SpriteSheet.png', b: [58, 52, 43, 60, 50, 65], ogren: [[1, 'kor'], [1, 'kivilcim'], [4, 'duman'], [7, 'alevtopu'], [10, 'komur'], [13, 'harla'], [17, 'firtina'], [22, 'sonkor']] },
  semender: { ad: 'Havuz Semenderi', tip: 'SU', yol: 'Axolot/SpriteSheet.png', b: [64, 48, 55, 50, 54, 48], ogren: [[1, 'kuyruk'], [1, 'fiskiye'], [4, 'kaygan'], [7, 'dalga'], [10, 'klor'], [13, 'yenilen'], [17, 'tazyik'], [22, 'sile']] },
  sarmasik: { ad: 'Sarmaşık', tip: 'BİTKİ', yol: 'Bamboo/SpriteSheet.png', b: [62, 50, 52, 58, 58, 45], ogren: [[1, 'dolan'], [1, 'yaprak'], [4, 'polen'], [7, 'kirbac'], [10, 'foto'], [13, 'diken'], [17, 'yfirtina'], [22, 'kok']] },
  wifi: { ad: 'Wi-Fi Ruhu', tip: 'ELEKTRİK', yol: 'Spirit/SpriteSheet.png', b: [46, 40, 38, 70, 55, 85], ogren: [[1, 'ping'], [1, 'kopma'], [4, 'sarj'], [7, 'statik'], [10, 'indir'], [14, 'guncel'], [18, 'yildirim']] },
  puding: { ad: 'Yemekhane Pudingi', tip: 'NORMAL', yol: 'Slime/Slime.png', b: [75, 45, 55, 40, 50, 25], ogren: [[1, 'yapis'], [1, 'titre'], [4, 'jole'], [8, 'eksi'], [13, 'tabldot']] },
  fare: { ad: 'Kütüphane Faresi', tip: 'NORMAL', yol: 'Mouse/SpriteSheet.png', b: [45, 58, 40, 35, 40, 78], ogren: [[1, 'kemir'], [1, 'sayfa'], [4, 'kafein'], [8, 'toz'], [12, 'dipnot'], [16, 'ansik']] },
  baykus: { ad: 'Sınav Baykuşu', tip: 'NORMAL', yol: 'Owl/Owl.png', b: [56, 48, 46, 60, 58, 55], ogren: [[1, 'gaga'], [1, 'soru'], [5, 'mesai'], [9, 'sikici'], [13, 'kanat'], [17, 'butunleme']] },
  mantar: { ad: 'Kampüs Mantarı', tip: 'BİTKİ', yol: 'Mushroom/mushroom.png', b: [60, 44, 58, 52, 56, 35], ogren: [[1, 'spor'], [1, 'kafa'], [5, 'uykuspor'], [9, 'ag'], [13, 'zspor'], [17, 'patlama']] },
  balik: { ad: 'Klor Balığı', tip: 'SU', yol: 'Fish/SpriteSheet.png', b: [50, 52, 45, 48, 45, 72], ogren: [[1, 'yuzgec'], [1, 'kabarcik'], [5, 'kaygan'], [9, 'dalga'], [13, 'tazyik']] },
  ahtapot: { ad: 'Lavabo Ahtapotu', tip: 'SU', yol: 'Octopus/SpriteSheet.png', b: [62, 60, 52, 55, 52, 48], ogren: [[1, 'vantuz'], [1, 'murekkep'], [6, 'fiskiye'], [10, 'sekiz'], [15, 'dalga']] },
  kappa: { ad: 'Havuz Cini', tip: 'SU', yol: 'KappaGreen/SpriteSheet.png', b: [72, 62, 72, 66, 70, 56], ogren: [[1, 'kuyruk'], [1, 'girdap'], [5, 'kabuk'], [10, 'dalga'], [16, 'sile']] },
  fener: { ad: 'Fener', tip: 'ATEŞ', yol: 'LanternRed/SpriteSheet.png', b: [50, 40, 42, 65, 55, 58], ogren: [[1, 'kivilcim'], [1, 'isik'], [5, 'titrek'], [9, 'fitil'], [13, 'huzme'], [18, 'firtina']] },
};

SPECIES.tabla = { ad: 'Yemekhane Tabldotu', tip: 'NORMAL', yol: 'Slime3/Slime3.png', b: [85, 58, 65, 45, 60, 28], ogren: [[1, 'bayat'], [1, 'zam'], [5, 'kuyrukf'], [9, 'corba'], [14, 'tabldot']] };
// GİZLİ: gizli kodla gelir. Kapkaranlık, en güçlüsü. Arşivde ve başarımlarda sayılmaz.
SPECIES.ff = { ad: 'FF', tip: 'KARANLIK', yol: 'Cyclope2/SpriteSheet.png', b: [140, 140, 115, 140, 115, 125], ogren: [[1, 'golge'], [1, 'cokus'], [1, 'kesinti'], [1, 'korku']], gizli: true, karart: true };
// FİNAL (Habibe Hoca'nın): yakalanmaz, arşivde ve başarımlarda sayılmaz
SPECIES.devamsiz = { ad: 'Devamsızlık', tip: 'NORMAL', yol: 'Skull/SpriteSheet.png', b: [82, 78, 72, 70, 72, 84], ogren: [[1, 'devam'], [1, 'kirmizi'], [1, 'soru'], [1, 'butunleme']], gizli: true };
SPECIES.final = { ad: 'Final Haftası', tip: 'KARANLIK', yol: 'Dragon/SpriteSheet.png', b: [105, 96, 86, 108, 92, 82], ogren: [[1, 'finalsinav'], [1, 'golge'], [1, 'blok'], [1, 'kirmizi']], gizli: true, karart: true };
// efsanevi: kampüsün gizli köşesinde, tek bir tane
SPECIES.mezun = { ad: 'Mezun', tip: 'NORMAL', yol: 'GoldRacoon/SpriteSheet.png', b: [95, 90, 80, 90, 80, 85], ogren: [[1, 'diploma'], [1, 'kep'], [1, 'staj'], [1, 'toren']] };
// evrimleşmiş formlar: aynı hareket listesini taban formdan alır, statlar daha yüksek
const EVO = {
  ocakbasi: ['mangal', 'Ocakbaşı', 'Flam2/SpriteSheet.png', [76, 70, 58, 82, 66, 84]],
  olimpik: ['semender', 'Olimpik Semender', 'AxolotBlue/SpriteSheet.png', [84, 64, 74, 68, 72, 64]],
  asma: ['sarmasik', 'Kampüs Asması', 'BambooYellow/SpriteSheet.png', [82, 66, 70, 78, 78, 58]],
  fiber: ['wifi', 'Fiber Ruhu', 'Spirit2/SpriteSheet.png', [62, 52, 50, 96, 72, 110]],
  eksimis: ['puding', 'Ekşimiş Puding', 'Slime2/Slime2.png', [100, 60, 74, 56, 68, 32]],
  arsiv: ['fare', 'Arşiv Faresi', 'MouseBlack/SpriteSheet.png', [62, 80, 54, 46, 54, 100]],
  profesor: ['baykus', 'Profesör Baykuş', 'Owl2/Owl2.png', [74, 62, 62, 84, 80, 70]],
  devmantar: ['mantar', 'Dev Mantar', 'Mushroom2/mushroom2.png', [80, 58, 78, 72, 76, 44]],
  lobi: ['balik', 'Lobi Japon Balığı', 'FishRed/SpriteSheet.png', [68, 72, 60, 64, 60, 92]],
  kanal: ['ahtapot', 'Kanalizasyon Kralı', 'Octopus2/SpriteSheet.png', [82, 80, 70, 72, 70, 62]],
  lamba: ['fener', 'Sokak Lambası', 'LanternGreen/SpriteSheet.png', [68, 52, 58, 90, 74, 72]],
};
for (const [k, [taban, ad, yol, b]] of Object.entries(EVO)) SPECIES[k] = { ad, tip: SPECIES[taban].tip, yol, b, ogren: SPECIES[taban].ogren, onceki: taban };
// sv: o seviyeye gelince (savaştan sonra), esya: o eşya kullanılınca
Object.assign(SPECIES.mangal, { evrim: { sv: 14, to: 'ocakbasi' } });
Object.assign(SPECIES.semender, { evrim: { sv: 14, to: 'olimpik' } });
Object.assign(SPECIES.sarmasik, { evrim: { sv: 14, to: 'asma' } });
Object.assign(SPECIES.wifi, { evrim: { esya: 'router', to: 'fiber' } });
Object.assign(SPECIES.puding, { evrim: { sv: 12, to: 'eksimis' } });
Object.assign(SPECIES.fare, { evrim: { sv: 12, to: 'arsiv' } });
Object.assign(SPECIES.baykus, { evrim: { sv: 15, to: 'profesor' } });
Object.assign(SPECIES.mantar, { evrim: { sv: 12, to: 'devmantar' } });
Object.assign(SPECIES.fener, { evrim: { sv: 14, to: 'lamba' } });
Object.assign(SPECIES.balik, { evrim: { sv: 13, to: 'lobi' } });
Object.assign(SPECIES.ahtapot, { evrim: { sv: 15, to: 'kanal' } });
export const canEvolve = (c) => { const e = SPECIES[c.sp].evrim; return !!(e && e.sv && c.lvl >= e.sv && c.evIptal !== c.lvl); };
export function evolve(c, to) {
  const oldMax = c.max; c.sp = to; c.name = SPECIES[to].ad;
  Object.assign(c, stats(to, c.lvl)); c.hp = Math.max(1, Math.min(c.max, c.hp + c.max - oldMax));
}

// Kantin eşyaları. can: canı doldurur, cure: durumu giderir, stg: savaşta kademe, yak: yakalama çarpanı, evrim: evrim taşı
export const ESYA = {
  simit: { ad: 'Simit', fiyat: 15, can: 20 },
  tost: { ad: 'Kaşarlı Tost', fiyat: 40, can: 50 },
  pilav: { ad: 'Tavuk Pilav', fiyat: 75, can: 100 },
  cay: { ad: 'Çay', fiyat: 10, cure: 'uyu' },
  ayran: { ad: 'Ayran', fiyat: 20, cure: 'yan' },
  nane: { ad: 'Nane Limon', fiyat: 20, cure: 'zeh' },
  soda: { ad: 'Maden Suyu', fiyat: 20, cure: 'fel' },
  kahve: { ad: 'Kahve', fiyat: 30, stg: { spd: 2 } },
  kart: { ad: 'Öğrenci Kartı', fiyat: 25, yak: 1 },
  akakart: { ad: 'Akademisyen Kartı', fiyat: 75, yak: 1.5 },
  yonkart: { ad: 'Yönetici Kartı', fiyat: 150, yak: 2 },
  router: { ad: 'Router Çekirdeği', fiyat: 300, evrim: true },
  scooter: { ad: 'Elektrikli Scooter', fiyat: 500, arac: true },
  medya: { ad: 'Ders Notu: Medya Sorgusu', fiyat: 0, ogret: 'medya' },
  olta: { ad: 'Çaycının Oltası', fiyat: 0, olta: true },
};
export function esyaDesc(e) {
  if (e.can) return tf("+{0} can", e.can);
  if (e.cure) return tf("{0} giderir", DURUM[e.cure].ad);
  if (e.stg) return tr('savaşta hız +2');
  if (e.yak) return e.yak > 1 ? tf("yakalama ×{0}", e.yak) : tr('yakalama kartı');
  if (e.evrim) return tr('Wi-Fi Ruhu\'nu evrimleştirir');
  if (e.arac) return tr('hızlı gezme (G ile bin)');
  if (e.ogret) return tf("{0} öğretir", MOVES[e.ogret].ad);
  if (e.olta) return tr('suya bakıp Space: balık (ve fazlası) tut');
  return '';
}

const KEYS6 = ['max', 'atk', 'def', 'satk', 'sdef', 'spd'];
export function stats(sp, l) {
  const b = SPECIES[sp].b, s = {};
  KEYS6.forEach((k, i) => (s[k] = i ? Math.floor(b[i] * 2 * l / 100) + 5 : Math.floor(b[0] * 2 * l / 100) + l + 10));
  return s;
}
// seviyeye kadar öğrenilen son dört hareket
export function make(sp, l) {
  const s = stats(sp, l), b = SPECIES[sp];
  const moves = [...new Set(b.ogren.filter(([L]) => L <= l).map(([, k]) => k))].slice(-4);
  return { sp, name: b.ad, tip: b.tip, lvl: l, xp: 0, hp: s.max, ...s, moves, st: null };
}
export const xpNext = (l) => l * 15;
export function levelUp(c, l) { const old = c.max; c.lvl = l; Object.assign(c, stats(c.sp, l)); c.hp = Math.min(c.max, c.hp + c.max - old); }
export const newMoves = (sp, l) => SPECIES[sp].ogren.filter(([L]) => L === l).map(([, k]) => k);

export const resetStg = (c) => (c.stg = { atk: 0, def: 0, satk: 0, sdef: 0, spd: 0, acc: 0 });
export const stageMul = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
export const accMul = (s) => (s >= 0 ? (3 + s) / 3 : 3 / (3 - s));
export function effStat(c, k) { let v = c[k] * stageMul(c.stg?.[k] ?? 0); if (k === 'spd' && c.st === 'fel') v /= 2; return v; }

// Pasif: Yemekhane Pudingi'nin son kullanma tarihi çoktan geçmiş, zehir işlemez.
export function canStatus(c, s) {
  if (c.st) return false;
  if (s === 'yan' && c.tip === 'ATEŞ') return false;
  if (s === 'fel' && c.tip === 'ELEKTRİK') return false;
  if (s === 'zeh' && c.sp === 'puding') return false;
  return true;
}

export function damage(A, D, mv) {
  const F = mv.k === 'F', ak = F ? 'atk' : 'satk', dk = F ? 'def' : 'sdef', crit = Math.random() < (mv.kr || 1 / 16);
  let a = effStat(A, ak), d = effStat(D, dk);
  if (crit) { a = Math.max(a, A[ak]); d = Math.min(d, D[dk]); } // kritik vuruş kötü kademeleri yok sayar
  if (F && A.st === 'yan') a /= 2;
  const mult = etki(mv.tip, D.tip), stab = mv.tip === A.tip ? 1.5 : 1;
  const dmg = Math.max(1, Math.floor(((2 * A.lvl / 5 + 2) * mv.g * a / d / 50 + 2) * mult * stab * (0.85 + Math.random() * .15) * (crit ? 1.5 : 1)));
  return { dmg, mult, crit };
}

// Türkçe ilgi eki: Mangal'ın, Fener'in, Wi-Fi Ruhu'nun, Havuz Semenderi'nin
export function ilgi(ad) {
  if (DIL === 'en') return `${tr(ad)}'s`;
  const v = [...ad.toLocaleLowerCase('tr')].reverse().find((ch) => 'aıoueiöü'.includes(ch)) || 'e';
  const ek = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[v];
  return `${ad}'${'aıoueiöü'.includes(ad.at(-1).toLocaleLowerCase('tr')) ? 'n' : ''}${ek}`;
}

const KAT = { F: 'FİZİKSEL', O: 'ÖZEL', D: 'DURUM' };
const stg = (o, kim) => Object.entries(o).map(([k, n]) => `${tr(kim)} ${tr(STAT_KISA[k])} ${n > 0 ? '+' : ''}${n}`).join(', ');
export function moveDesc(mv) {
  const p = [];
  if (mv.st) p.push(mv.k === 'D' ? tf("{0} verir", DURUM[mv.st].ad) : `%${Math.round(mv.sp * 100)} ${tr(DURUM[mv.st].ad)}`);
  if (mv.o) p.push((mv.op ? `%${Math.round(mv.op * 100)} ` : '') + stg(mv.o, 'rakip'));
  if (mv.ben) p.push(stg(mv.ben, 'kendi'));
  if (mv.iyi) p.push(tf("canın %{0}'ını doldurur", mv.iyi * 100));
  if (mv.geri) p.push(tr('geri teper'));
  if (mv.kr) p.push(tr('kritik şansı yüksek'));
  return p.join(' · ');
}
export const moveLine = (mv) => tf("{0} · GÜÇ {1} · İSABET {2}", KAT[mv.k], mv.g || '—', mv.acc || 100);
