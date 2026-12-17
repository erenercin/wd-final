// IŞIKMON: LIGHTS OUT — kampüs yaratık macerası (2D). Harita: hocanın gerçek kampüs verisi.
import { W, H, HD, T, D as DK, IC, FISKIYE, renk, ter, solid, deko, disari, gizli, setTile, getTile, DUZEN, duzenSayisi, idx, inside, BINALAR, KAPILAR, kapiAt, BASLA, toTile, nearestFree, NIZAMIYE } from './harita.js';
import { chunk, CHUNK, TS, img, TALL, yenile, dekoTile } from './cizim.js';
import { GATE, JUNCTION } from '../../src/world/layout.js';
import { SPECIES, MOVES, TYPE_COL, DURUM, STAT_AD, make, levelUp, xpNext, newMoves, resetStg, effStat, accMul, canStatus, damage, etki, ilgi, moveDesc, moveLine, ESYA, esyaDesc, canEvolve, evolve } from './yaratik.js';
import { muzik, efekt, sesAcKapa, sesAcik, sesSeviye } from './ses.js';
import { ARSIV } from './arsiv.js';
import { SECENEK, VARSAYILAN, karakterCiz, rastgele } from './karakter.js';
import { tr, tf, DIL, domCevir } from './dil.js';
import { ON, lobiKur, lobiKatil, lobiKapat, gonder, olaylar, lobiLink, yerelLink } from './online.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
const LOGO = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = '../assets/2d/logo.webp'; });
// logoyu ortalı çizer (piksel değil, yumuşak ölçek); w genişlik, y üst kenar
function drawLogo(cx, y, w) {
  if (!LOGO) return text('IŞIKMON', cx, y + w * .12, '#ffd98a', 44, 'center');
  const h = w * LOGO.height / LOGO.width, s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(LOGO, cx - w / 2, y, w, h); g.imageSmoothingEnabled = s; return h;
}
// harita editörü (F2) yalnızca bu adla girilince açılır (büyük/küçük harf ve Türkçe harf farkı önemsiz)
const EDITOR_AD = 'HARITACI';
const sade = (s) => (s || '').toLocaleUpperCase('tr').replace(/[İIı]/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C').trim();
const editorIzin = () => sade(P?.ad) === EDITOR_AD;
// İngilizce: canvas'a yazılan her metin sözlükten geçer (genişlik ölçümü de)
if (DIL === 'en') { const ft = g.fillText.bind(g), mt = g.measureText.bind(g); g.fillText = (s, ...r) => ft(tr(String(s)), ...r); g.measureText = (s) => mt(tr(String(s))); }
const YARDIM = document.getElementById('yardim'), YARDIM_TR = YARDIM.textContent; let yardimIz = false;
domCevir(document.body); if (DIL === 'en') document.documentElement.lang = 'en';
const SW = 640, SH = 432, Z = 2, TP = TS * Z; // ekran, büyütme, ekranda karo boyu
cv.width = SW; cv.height = SH;
const INK = '#22182a', PAPER = '#f4ecd8', RED = '#a5432f';
await document.fonts.load('16px Piksel').catch(() => {});
let fontOvr = null; // Web Design hocası CSS'i bozunca Comic Sans olur
const FONT = (n) => (fontOvr ? `${n}px ${fontOvr}` : `${n}px Piksel, "Courier New", monospace`);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, s) => (v < t ? Math.min(t, v + s) : Math.max(t, v - s));
let TIME = 0;
// ---------- ayarlar (ana menü / telefon) ----------
const AYAR = Object.assign({ muzik: 70, efekt: 80, hiz: 1, ekran: 'piksel', mini: 1, ok: 1, gece: 1 }, JSON.parse(localStorage.getItem('kampus2d-ayar') || '{}'));
const HIZ = () => [0.55, 1, 2, 999][AYAR.hiz] ?? 1;
function ayarUygula() { localStorage.setItem('kampus2d-ayar', JSON.stringify(AYAR)); sesSeviye(AYAR.muzik / 100, AYAR.efekt / 100); fit?.(); }
let TOAST = null; const toast = (m) => (TOAST = { m, t: 1.6 });

// ---------- görseller ----------

const NPC_SKIN = { bekci: 'Inspector', cayci: 'OldMan2', rakip: 'NinjaRed', hoca: 'Master', kantin: 'OldWoman' };
const sheets = {}, faces = {};
async function loadChar(n) {
  if (sheets[n]) return;
  sheets[n] = await img(`Actor/Character/${n}/SpriteSheet.png`);
  faces[n] = await img(`Actor/Character/${n}/Faceset.png`).catch(() => img(`Actor/Character/${n}/Faceset1.png`)).catch(() => null);
}
const MON = {};
await Promise.all(Object.entries(SPECIES).map(async ([k, s]) => { MON[k] = await img('Actor/Monster/' + s.yol); if (s.karart) MON[k] = karartSprite(MON[k]); }));
// FF: sprite'ı kapkara yapar, en parlak pikseller (gözler) kızıl parlar
function karartSprite(im) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11);
    if (l > 215) { p[i] = 255; p[i + 1] = 24; p[i + 2] = 32; } else if (l > 170) { p[i] = 54; p[i + 1] = 2; p[i + 2] = 18; } else { const k = l / 255; p[i] = 8 + k * 30; p[i + 1] = 2 + k * 6; p[i + 2] = 12 + k * 34; } }
  x.putImageData(d, 0, 0); return c;
}
const team = [], yurt = [], inv = { kk: 150, kart: 0, simit: 0 };

// ---------- girdi ----------
const held = new Set(), just = new Set();
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'a', Enter: 'a', KeyE: 'a', KeyZ: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyT: 't', KeyM: 'm', KeyG: 'g', KeyQ: 'q', KeyB: 'scooter', KeyN: 'ses', KeyH: 'ipucu', ShiftLeft: 'run', ShiftRight: 'run' };
// gizli kod: ↑ ↑ ↓ ↓ ← → ← → F F  ->  FF
const GIZLI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyF', 'KeyF'];
let gizliI = 0;
addEventListener('keydown', (e) => { if (e.repeat) return; gizliI = e.code === GIZLI[gizliI] ? gizliI + 1 : e.code === GIZLI[0] ? 1 : 0; if (gizliI === GIZLI.length) { gizliI = 0; setTimeout(ffCagir, 50); } });
addEventListener('keydown', (e) => { if (document.activeElement?.tagName === 'INPUT') return; const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (!held.has(k)) just.add(k); held.add(k); });
addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) held.delete(k); });
addEventListener('blur', () => held.clear());
const pressed = (k) => just.has(k);

// ---------- diyalog + seçim ----------
let dlg = null, ch = null;
const splitLine = (L) => { const i = L.indexOf('|'); return i < 0 ? ['', L] : [L.slice(0, i), L.slice(i + 1)]; };
function say(lines, cb, face) { dlg = { lines: (Array.isArray(lines) ? lines : [lines]).map(tr), i: 0, shown: 0, cb, face }; }
function updDialog(dt) {
  const txt = splitLine(dlg.lines[dlg.i])[1];
  dlg.shown = Math.min(txt.length, dlg.shown + dt * 60 * HIZ());
  if (pressed('a') || pressed('b')) {
    if (dlg.shown < txt.length) dlg.shown = txt.length;
    else { dlg.i++; dlg.shown = 0; if (dlg.i >= dlg.lines.length) { const cb = dlg.cb; dlg = null; cb && cb(); } }
  }
}
function choose(title, opts, cb, extra = {}) { ch = { title, opts, sel: 0, cb, ...extra }; }
function updChoice() {
  const n = ch.opts.length;
  if (pressed('up')) { ch.sel = (ch.sel + n - 1) % n; efekt('sec', .3); }
  if (pressed('down')) { ch.sel = (ch.sel + 1) % n; efekt('sec', .3); }
  if (pressed('a')) { const c = ch; ch = null; efekt('tamam', .4); c.cb(c.opts[c.sel].value); }
  else if (pressed('b') && ch.cancel !== false) { const c = ch; ch = null; efekt('iptal', .4); c.cb(null); }
}

// ---------- oyuncu ve NPC'ler ----------
const P = { x: BASLA[0], y: BASLA[1], fx: BASLA[0], fy: BASLA[1], t: 0, dir: 'right', moving: false, step: 0, skin: 'Boy', ad: 'Sen', speed: 0.22 };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DCOL = { down: 0, up: 1, left: 2, right: 3 };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const kapiOf = (etiket) => KAPILAR.find((k) => k.b.etiket === etiket);
const near = (x, z, dx = 0, dy = 0) => { const [tx, ty] = toTile(x, z); return nearestFree(tx + dx, ty + dy); };
const doorFront = (etiket, dx = 0) => { const k = kapiOf(etiket); return k ? nearestFree(k.x + dx, k.y + 1) : null; };
const npcs = [];
function addNpc(id, pos, dir, ad) { if (pos) npcs.push({ id, x: pos[0], y: pos[1], dir, ad, skin: NPC_SKIN[id] }); }
addNpc('bekci', nearestFree(NIZAMIYE.kulube[0] + 1, NIZAMIYE.kulube[1] + 2), 'down', 'Bekçi');
addNpc('cayci', doorFront('KAFE', 1), 'down', 'Çaycı Hüsnü');
addNpc('kantin', doorFront('KAFE', -2), 'down', 'Kantinci Nermin');
addNpc('rakip', near(JUNCTION.x, JUNCTION.z), 'left', 'Efe');
addNpc('hoca', IC.amf.hoca, 'down', 'Emre Hoca');
addNpc('habibe', IC.dk.boss, 'down', 'Habibe Hoca');
await Promise.all(Object.values(NPC_SKIN).map(loadChar));
// Köpük: okulun ünlü köpeği. Başta bekçinin yanında yatar, başlangıç yaratığından sonra konuşur ve peşine takılır.
{ const bk = npcs.find((n) => n.id === 'bekci'); if (bk) { const p = nearestFree(bk.x + 1, bk.y); npcs.push({ id: 'gofret', x: p[0], y: p[1], dir: 'left', ad: 'Köpük', hayvan: true }); } }
// kodla çizilen NPC'ler: Emre Hoca (siyah saç, gözlük, mavi ceket), Efe (kaslı, gözlüklü, siyah saçlı rakip)
for (const [id, ad, L] of [
  ['hoca', 'HocaWeb', { cins: 0, ten: 1, sac: 9, sacRenk: 0, ust: 2, ustRenk: 1, alt: 0, altRenk: 1, gozluk: 1 }],
  ['rakip', 'Efe', { cins: 0, vucut: 1, ten: 2, sac: 0, sacRenk: 0, ust: 3, ustRenk: 6, alt: 0, altRenk: 0, gozluk: 1 }],
  ['habibe', 'Habibe', { cins: 1, boy: 1, ten: 0, sac: 2, sacRenk: 3, ust: 2, ustRenk: 4, alt: 2, altRenk: 1 }],
  ['asistan', 'Asistan', { cins: 0, vucut: 2, ten: 1, sac: 7, sacRenk: 1, ust: 4, ustRenk: 5, alt: 0, altRenk: 3, gozluk: 1, sakal: 1 }],
]) { const h = karakterCiz(L); sheets[ad] = h.sheet; faces[ad] = h.face; NPC_SKIN[id] = ad; const n = npcs.find((x) => x.id === id); if (n) n.skin = ad; }
sheets.Gofret = await img('Actor/Animal/Dog/SpriteSheet.png'); faces.Gofret = await img('Actor/Animal/Dog/Faceset.png'); NPC_SKIN.gofret = 'Gofret';
const NPC = (id) => npcs.find((n) => n.id === id);
const npcAt = (x, y) => npcs.find((n) => !n.gone && n.x === x && n.y === y);
const blocked = (x, y) => !inside(x, y) || solid[idx(x, y)] || !!npcAt(x, y);
let gez = null; // gezme modu: serbest kamera (piksel)
let mode = 'yukle', transT = 0, transCb = null, bubble = null, warnT = 0, showMap = false;
// ---------- eğitmenler (görüş hattına girince "!" çıkar, yürüyüp gelir) ----------
const yerOf = ([tag, dx = 0, dy = 0]) => {
  const k = kapiOf(tag); if (k) return nearestFree(k.x + dx, k.y + 1 + dy);
  const b = BINALAR.find((b) => b.etiket === tag); if (!b) return null; // kapısı olmayan bina: merkezine en yakın boş karo
  const [tx, ty] = toTile(b.cx, b.cz); return nearestFree(tx + dx, ty + dy);
};
const EGITMENLER = [
  { id: 'bilmuh', ad: 'Bilgisayar Müh. Öğrencisi', skin: 'Monk', yer: ['DMF', 3, 2], dir: 'down', takim: [['wifi', 7], ['fare', 8]], kk: 140,
    once: ['48 saattir uyumuyorum. Kaybedecek hiçbir şeyim yok.'], sonra: ['Segmentation fault... Tamam, sen kazandın. Ben uyumaya gidiyorum.'] },
  { id: 'isletme', ad: 'İşletme Öğrencisi', skin: 'Noble', yer: ['LMF', -3, 2], dir: 'down', takim: [['puding', 8], ['mantar', 8]], kk: 160,
    once: ['Savaşalım ama önce bir toplantı ayarlayalım mı? Salı 14:00 uyar mı?'], sonra: ['Kaybettim ama bunu grup projesine sayabilir miyiz?'] },
  { id: 'mis', ad: 'MIS Öğrencisi', skin: 'Villager3', yer: ['SOSYAL MERKEZ', 2, 2], dir: 'down', takim: [['wifi', 9], ['baykus', 9]], kk: 180,
    once: ['Hem yazılım biliyorum hem ekonomi. Sen ne biliyorsun?'], sonra: ['...İkisinden de kaldım zaten. Bu da üçüncüsü oldu.'] },
  { id: 'erasmus', ad: 'Erasmus Öğrencisi', skin: 'Eskimo', yer: ['SFL', 2, 2], dir: 'down', takim: [['semender', 8], ['fener', 8]], kk: 160,
    once: ['I have absolutely no idea what is happening.', 'But... savaş? Savaş! Yes!'], sonra: ['Çok güzel... how do you say... kampüs?'] },
  { id: 'ff1', ad: 'Bütünlemeci', ff: true, skin: 'NinjaDark', yer: ['MARKET', 2, 2], dir: 'down', takim: [['mantar', 9], ['puding', 10]], kk: 200,
    once: ['Dur! TEAM FF\'nin bölgesine girdin.', 'Biz mezun olamıyorsak kimse olamaz!'], sonra: ['Ahh... Uzatmalı abi bunu duymasın.'] },
  { id: 'ff2', ad: 'Uzatmalı', ff: true, skin: 'NinjaMasked', yer: ['YEMEK', -2, 2], dir: 'down', takim: [['fener', 10], ['baykus', 11]], kk: 240,
    once: ['Yedinci yılım bu kampüste.', 'Elektrikleri biz kestik ki final haftası hiç gelmesin!'], sonra: ['Şalteri patronumuz saklıyor. DK\'nın içinde. Adını söylersem beni bütünlemeye bırakır!'] },
  { id: 'ff3', ad: 'Dokuzuncu Dönem', ff: true, skin: 'NinjaMageBlack', yer: ['DK', 3, 2], dir: 'down', takim: [['fener', 14], ['wifi', 14], ['mantar', 15]], kk: 400,
    once: ['Dokuzuncu dönemimdeyim. TEAM FF\'nin yöneticisiyim.', 'Patronumuz DK\'nın içinde. Öğrenci değil... Daha da kötüsü!'], sonra: ['Yenildim... Ama O\'nu durduramazsın.', 'Sarı saçlı, kısa boylu... ve hiç kimseyi geçirmez!'] },
];
for (const e of EGITMENLER) { const p = yerOf(e.yer); if (p) npcs.push({ ...e, x: p[0], y: p[1], egitmen: true }); }
npcs.push({ id: 'asistan', ad: 'Asistan', skin: 'Asistan', x: IC.dk.asistan[0], y: IC.dk.asistan[1], dir: 'down', egitmen: true, takim: [['eksimis', 21], ['profesor', 21], ['lamba', 22]], kk: 500,
  once: ['Hocam meşgul. Randevunuz var mı?', 'Yok mu? Güzel. O zaman önce benim quizime giriyorsun.', 'Adını kâğıdın sağ üstüne yazmışsın. Sol üst olacaktı. Sıfır.', 'Soruyu okurken dudakların kıpırdadı, kopya şüphesi. Yine sıfır.', 'Bir de kâğıt A4 değil, Letter. Eksi beş.', 'İtiraz mı ediyorsun? Dilekçe yok, savaş var!'],
  sonra: ['Tamam, tamam... Quizden 100 aldın.', 'Ama kâğıdı 3 dakika geç teslim ettin. Yani 0. ...Şaka şaka.', 'Hoca yukarıda, kürsüde. "Final Haftası" diye bir yaratığı var. Ben bile korkuyorum.'] });
await Promise.all(EGITMENLER.map((e) => loadChar(e.skin)));
const yasayan = () => team.some((c) => c.hp > 0);
let yuru = null;
function egitmenGor() {
  if (!yasayan()) return false;
  for (const n of npcs) {
    if (!n.egitmen || n.beaten || n.fighting || n.gone) continue;
    const [dx, dy] = DIRS[n.dir];
    for (let k = 1; k <= 4; k++) {
      const x = n.x + dx * k, y = n.y + dy * k;
      if (x === P.x && y === P.y) { fark(n, () => { yuru = { n, dx, dy, kalan: k - 1, t: 0, cb: () => egitmenKonus(n) }; }); return true; }
      if (!inside(x, y) || solid[idx(x, y)] || npcAt(x, y)) break;
    }
  }
  return false;
}
function fark(n, cb) {
  n.fighting = true; P.scooter = false; efekt('unlem'); muzik('egitmen');
  P.dir = n.x === P.x ? (n.y < P.y ? 'up' : 'down') : (n.x < P.x ? 'left' : 'right');
  bubble = { x: n.x, y: n.y, t: 0.8, cb };
}
function updYuru(dt) {
  yuru.t += dt;
  if (yuru.t < .17) return;
  yuru.t = 0;
  if (yuru.kalan <= 0) { const cb = yuru.cb; yuru.n.dir = OPP[P.dir]; yuru = null; return cb(); }
  yuru.n.x += yuru.dx; yuru.n.y += yuru.dy; yuru.kalan--;
}
function egitmenKonus(n) {
  if (n.beaten) return say(n.sonra.map((l) => `${n.ad}|${l}`), null, n.skin);
  if (!yasayan()) { n.fighting = false; return say([tf("{0}|Yaratıkların bitkin. Önce bir çaycıya uğra, sonra gel.", n.ad)], null, n.skin); }
  n.fighting = true; muzik('egitmen');
  say(n.once.map((l) => `${n.ad}|${l}`), () => beginTrans(() => battle(n.takim.map(([sp, l]) => make(sp, l)), n.ad, {
    npc: n, kk: n.kk, kazan: (cb) => { n.beaten = true; say(n.sonra.map((l) => `${n.ad}|${l}`), cb, n.skin); },
  })), n.skin);
}

// ---------- Efe: beş karşılaşma, her seferinde daha güçlü ----------
const evr = (k) => SPECIES[k].evrim?.to || k;
const KAAN = [
  { yer: () => near(JUNCTION.x, JUNCTION.z), dir: 'left', takim: (k) => { const c = make(k, 4); if (ILK[k]) c.moves = [...ILK[k]]; return [c]; }, kk: 120,
    once: (k) => ['Efe|Oo, yeni gelen! Ben de bu gece yaratık topluyorum.', tf("Efe|Bekçi sana {0} vermiş, değil mi? Ben de kulübeden {1} aldım. Hehe.", SPECIES[P.starter]?.ad || 'bir yaratık', SPECIES[k].ad), 'Efe|Daha hareket öğretemedim ama sana yeter de artar. Savaş!'],
    sonra: ['Efe|Hadi ya! Şansına yendin...', 'Efe|Al şu 3 öğrenci kartını, benim işime yaramıyor zaten.', 'Efe|Kafe\'nin oralarda görüşürüz!'], odul: () => (inv.kart += 3) },
  { yer: () => yerOf(['KAFE', 6, 2]), dir: 'left', takim: (k) => [make('wifi', 9), make(k, 10)], kk: 200,
    once: () => ['Efe|Yine mi sen! Bu sefer hazırlıklıyım. Savaş!'],
    sonra: ['Efe|Of ya... Bak sana bir şey diyeceğim.', 'Efe|Kafede siyah kapüşonlu tipler gördüm, sırtlarında FF yazıyor. Elektriği onlar kesmiş diyorlar.', 'Efe|AMF\'nin oralarda görüşürüz!'] },
  { yer: () => yerOf(['AMF', -5, 2]), dir: 'right', takim: (k) => [make('fare', 12), make('wifi', 12), make(k, 13)], kk: 280,
    once: () => ['Efe|Hocanın CSS sorularını geçebildin mi? Ben "centre" yazıp duruyorum...', 'Efe|Hıncımı senden çıkarayım bari!'],
    sonra: ['Efe|Tamam, kabul. İyisin.', 'Efe|Yemekhanede TEAM FF\'nin Uzatmalı\'sı varmış. Ben de oraya gidiyorum.'] },
  { yer: () => yerOf(['YEMEK', 3, 2]), dir: 'down', takim: (k) => [make('baykus', 15), make('mantar', 15), make('wifi', 15), make(evr(k), 16)], kk: 360,
    once: () => ['Efe|Bak, yaratığım evrimleşti! Son bir antrenman, savaş!'],
    sonra: ['Efe|Artık rakip değil ortağız bence.', 'Efe|TEAM FF DK\'da toplanıyor. Orada buluşalım. Ama önce son bir kez kapışacağız!'] },
  { yer: () => yerOf(['DK', -3, 2]), dir: 'down', takim: (k) => [make('profesor', 19), make('lamba', 19), make('eksimis', 19), make('devmantar', 19), make('fiber', 20), make(evr(k), 21)], kk: 600,
    once: () => ['Efe|DK\'nın önündeyiz. İçeri girmeden önce son kez görelim kim daha güçlü!'],
    sonra: ['Efe|Sen gerçekten bu kampüsün en iyisisin.', 'Efe|TEAM FF\'nin patronu DK\'nın içindeymiş. Kapı artık açık, hadi gir!', 'Efe|Ben arkanı kollarım. Şey... dışarıdan.'] },
];
function kaanYerlestir(n) {
  const a = KAAN[Math.min(n.asama || 0, KAAN.length - 1)], p = a.yer();
  if (p) { n.x = p[0]; n.y = p[1]; } n.dir = a.dir;
}
// ilk kapışma: oyuncu en az iki yaratık toplamadan Efe savaşmaz (önce otlarda yakalamayı öğrensin)
const toplam = () => team.length + yurt.length;
const kaanErken = (r) => !r.asama && toplam() < 2;
function kaanRed() {
  say(['Efe|Hop hop! Tek yaratıkla mı geziyorsun?', 'Efe|Ben ezik dövmem. Git otlardan bir tane daha yakala, öyle gel.', ...(P.gofret ? ['Köpük|Haklı. Hayatında ilk defa haklı. Hadi otlara!'] : [])], () => muzik('gece'), 'rakip');
}
function rakipTalk() {
  const n = NPC('rakip'), a = KAAN[n.asama || 0], k = RAKIP[P.starter] || 'wifi';
  muzik('egitmen');
  say(a.once(k), () => beginTrans(() => battle(a.takim(k), 'Efe', {
    npc: n, kk: a.kk, kazan: (cb) => {
      a.odul?.(); n.asama = (n.asama || 0) + 1;
      say(a.sonra, () => { if (n.asama >= KAAN.length) n.beaten = true; else { n.fighting = false; kaanYerlestir(n); } cb(); }, 'rakip');
    },
  })), 'rakip');
}

// ---------- Web Design hocası: CSS görevi + boss ----------
const CSS_SORU = [
  { kod: '.baslik { text-align: centre; }', soru: 'Başlık ortalanmıyor?', sec: ['center', 'middle', 'ortala'], dogru: 0, ipucu: 'İngiliz İngilizcesi CSS\'te geçmez evlat.' },
  { kod: '.kartlar { display: ???; gap: 8px; }', soru: 'Kartlar yan yana dizilsin?', sec: ['block', 'flex', 'none'], dogru: 1, ipucu: 'block alt alta dizer, none hiç göstermez.' },
  { kod: 'h1 { color: #ff00zz; }', soru: 'Renk neden çalışmıyor?', sec: ['zz onaltılık değil', 'h1 yazılmaz', '# fazla'], dogru: 0, ipucu: 'Onaltılık sayılarda yalnızca 0-9 ve a-f var.' },
];
function hocaSoru(i, n) {
  if (i >= CSS_SORU.length) {
    n.quiz = true;
    return say(['Emre Hoca|Aferin! Kodun temiz. Bakalım yaratıkların da kodun kadar temiz mi?', 'Emre Hoca|Ders imzası için benimle savaşacaksın. Hazırsan başla!'], () => hocaSavas(n), 'hoca');
  }
  const S = CSS_SORU[i];
  say([tf("Emre Hoca|Soru {0}/3: {1}", i + 1, S.kod)], () => choose(S.soru, S.sec.map((l, j) => ({ label: l, value: j + 1 })), (v) => {
    if (!v) return say(['Emre Hoca|Kaçmak yok! Hazır olunca gel.'], null, 'hoca');
    if (v - 1 === S.dogru) { efekt('tamam'); return say(['Emre Hoca|Doğru!'], () => hocaSoru(i + 1, n), 'hoca'); }
    efekt('iptal'); say([tf("Emre Hoca|Yanlış. {0}", S.ipucu), 'Emre Hoca|Tekrar bak.'], () => hocaSoru(i, n), 'hoca');
  }, { info: () => [S.kod, ''] }), 'hoca');
}
function hocaSavas(n) {
  n.fighting = true; muzik('boss');
  const t = [make('baykus', 12), make('wifi', 12), make('fener', 13)];
  t[0].moves = ['soru', 'mesai', 'sikici', 'gaga']; t[2].moves.push('medya');
  beginTrans(() => battle(t, 'Hoca', {
    npc: n, kk: 300, boss: 'css', kazan: (cb) => {
      n.beaten = true; P.imza = { ...(P.imza || {}), web: true }; inv.medya = (inv.medya || 0) + 1; efekt('rozet');
      say(['Emre Hoca|Tebrikler! Web Design dersini geçtin.', 'WEB DESIGN ders imzasını aldın!', 'Emre Hoca|Şu notu da al: "Medya Sorgusu". Yaratığına öğretebilirsin (T > yaratık > Eşya kullan).',
        'Emre Hoca|Bu arada sıranın altında bir laptop buldum. Seninki mi? Al bakalım, projeni de yarın görürüz.', 'Laptopunu geri aldın!', 'Emre Hoca|Bak, AMF\'nin ışıkları geri geldi! Diğer hocalar da derslerine elektrik bekliyor...', 'Emre Hoca|TEAM FF denen bir grup DK\'ya kapanmış diyorlar. Dikkatli ol.'], cb, 'hoca');
    },
  }));
}
// boss mekaniği: hoca arada sayfanın gerçek CSS'ini bozar. Canı azaldıkça iki-üç hatayı birden basar.
// Hepsi oynanabilir kalır: harfler değişir ama okunur, renkler kayar ama menü yerinde.
const BOZ = { renk: 0, harf: 0, boyut: 0, aralik: 0 };
const BOZ_STIL = document.createElement('style');
BOZ_STIL.textContent = '@keyframes gokkusagi{to{filter:hue-rotate(360deg) saturate(2.5)}}@keyframes salla{0%,100%{transform:rotate(-2.5deg) scale(1.02)}50%{transform:rotate(2.5deg) scale(.98)}}@keyframes zipzip{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px) skewX(4deg)}}';
document.head.append(BOZ_STIL);
const CSS_BOZ = [
  ['* { filter: invert(1); }', { filter: 'invert(1)' }],
  ['body { transform: scaleX(-1); }', { transform: 'scaleX(-1)' }],
  ['html { filter: hue-rotate(150deg); }', { filter: 'hue-rotate(150deg) saturate(2)' }],
  ['.ekran { transform: skewX(-8deg); }', { transform: 'skewX(-8deg) rotate(2deg)' }],
  ['img { filter: blur(2px); }', { filter: 'blur(1.5px)' }],
  ['* { font-family: "Comic Sans MS"; }', { font: 'comic' }],
  ['p { font-family: Papyrus, fantasy; }', { font: 'papyrus' }],
  ['body { animation: gokkusagi .8s infinite; }', { animation: 'gokkusagi .8s linear infinite' }],
  ['main { animation: salla 1s infinite; }', { animation: 'salla 1s ease-in-out infinite' }],
  ['.kutu { animation: zipzip .4s infinite; }', { animation: 'zipzip .4s ease-in-out infinite' }],
  ['* { filter: contrast(3) saturate(5); }', { filter: 'contrast(2.2) saturate(4)' }],
  ['html { filter: grayscale(1) sepia(1); }', { filter: 'grayscale(1) sepia(1) contrast(1.3)' }],
  ['* { color: random() !important; }', { boz: 'renk' }],
  ['p::after { content: "?"; text-transform: l33t; }', { boz: 'harf' }],
  ['* { font-size: calc(1em * var(--sans)); }', { boz: 'boyut' }],
  ['* { letter-spacing: 6px; }', { boz: 'aralik' }],
  ['body { background: hotpink; }', { sayfa: '#ff4fb4' }],
];
function cssBoz() {
  if (B.css > 0) { if (--B.css === 0) { B.q.push(cssSifirla); msg('Hoca Ctrl+Z yaptı. Ekran düzeldi! (şimdilik)'); } return; }
  if (B.enemy.hp <= 0 || Math.random() > .7) return;
  const az = B.enemy.hp / B.enemy.max, n = az < .35 ? 3 : az < .7 ? 2 : 1, sec = [];
  while (sec.length < n) { const k = CSS_BOZ[Math.random() * CSS_BOZ.length | 0]; if (!sec.includes(k)) sec.push(k); }
  B.css = 3;
  msg(n > 1 ? tf("Hoca panikledi, {0} satır birden yazıyor...", n) : 'Hoca klavyeye uzandı...');
  B.q.push(() => { cssSifirla(); sec.forEach(([, st]) => cssUygula(st)); efekt('durum'); });
  for (const [kod] of sec) msg(tf("Hoca CSS'i bozdu! {0}", kod));
}
function cssUygula(st) {
  if (st.font) fontOvr = st.font === 'comic' ? '"Comic Sans MS", "Comic Sans", cursive' : 'Papyrus, fantasy';
  else if (st.boz) BOZ[st.boz] = 1;
  else if (st.sayfa) { document.body.style.background = st.sayfa; document.body.style.color = '#00ff66'; }
  else {
    if (st.filter) cv.style.filter = (cv.style.filter + ' ' + st.filter).trim();
    if (st.transform) cv.style.transform = (cv.style.transform + ' ' + st.transform).trim();
    if (st.animation) cv.style.animation = st.animation;
  }
}
function cssSifirla() { cv.style.filter = ''; cv.style.transform = ''; cv.style.animation = ''; fontOvr = null; for (const k in BOZ) BOZ[k] = 0; document.body.style.background = ''; document.body.style.color = ''; }
// metni boz: harfler l33t'e döner, renk ve boyut kayar (her harf yerine metin başına, okunur kalsın)
const L33T = { a: '4', e: '3', i: '1', o: '0', s: '$', A: '4', E: '3', I: '!', O: '0', S: '$', ı: '1', ş: '$' };
const BOZ_RENK = ['#ff2bd6', '#00e5ff', '#fff200', '#39ff14', '#ff6b00', '#b388ff'];
function bozMetin(s, col, size) {
  const h = [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), t = (TIME * 2.5) | 0;
  if (BOZ.harf) s = [...String(s)].map((c, i) => (L33T[c] && ((i * 7 + h + t) % 5 === 0) ? L33T[c] : c)).join('');
  if (BOZ.renk) col = BOZ_RENK[Math.abs(h + t) % BOZ_RENK.length];
  if (BOZ.boyut) size = Math.round(size * (0.75 + (Math.abs(h + t * 3) % 6) / 10));
  return [s, col, size];
}
// savaş dışında hareket öğretme (ders notu)
function ogret(c, k, cb) {
  const mv = MOVES[k];
  if (c.moves.includes(k)) return say([tf("{0} {1} hareketini zaten biliyor.", c.name, mv.ad)], cb);
  if (c.moves.length < 4) { c.moves.push(k); return say([tf("{0} {1} öğrendi!", c.name, mv.ad)], cb); }
  say([tf("{0}, {1} öğrenmek istiyor ama dört hareketi var.", c.name, mv.ad)], () => choose(tf("{0} yerine hangisi?", mv.ad), [...c.moves.map((m) => ({ label: MOVES[m].ad, value: m })), { label: 'Vazgeç', value: '-' }], (v) => {
    if (!v || v === '-') { inv.medya = (inv.medya || 0) + 1; return say(['Not çantana geri kondu.'], cb); }
    const eski = MOVES[v].ad; c.moves[c.moves.indexOf(v)] = k; say([tf("1, 2 ve... Hop! {0} {1} hareketini unuttu ve {2} öğrendi!", c.name, eski, mv.ad)], cb);
  }, { cancel: false, info: (v) => moveInfo(v === '-' ? k : v) }));
}

// ---------- hedef (sol üst + ok) ve Köpük'ün ipuçları ----------
let yakinOt = null, yakinOtK = '';
function enYakinOt() { // oyuncuya en yakın uzun ot karosu (halka halka arar)
  const key = P.x + ',' + P.y; if (key === yakinOtK) return yakinOt;
  yakinOtK = key; yakinOt = null;
  const ot = (x, y) => inside(x, y) && ter[idx(x, y)] === T.UZUN && !disari[idx(x, y)];
  for (let r = 0; r < 100; r++) for (let a = -r; a <= r; a++) for (const [x, y] of [[P.x + a, P.y - r], [P.x + a, P.y + r], [P.x - r, P.y + a], [P.x + r, P.y + a]]) if (ot(x, y)) return (yakinOt = [x, y]);
  return null;
}
const KARSI = { 'SU': 'BİTKİ ya da ELEKTRİK', 'ATEŞ': 'SU', 'BİTKİ': 'ATEŞ' };
function gorev() {
  const kaan = NPC('rakip'), hoca = NPC('hoca'), bk = NPC('bekci'), gf = NPC('gofret'), ka = kaan?.asama || 0;
  if (!team.length) return { m: 'Nizamiyedeki bekçiyi bul', h: bk && [bk.x, bk.y], i: [] };
  if (!P.gofret) return { m: 'Bekçinin köpeği Köpük\'ün yanına git', h: gf && [gf.x, gf.y], i: [] };
  if (toplam() < 2) return { m: 'Uzun otlarda bir yaratık yakala', h: enYakinOt(), i: ['Köpük|Koyu yeşil uzun otlara gir ve içinde dolaş. Bir yaratık atlayacak.', 'Köpük|Savaşta önce SALDIR ile canını azalt. Can çubuğu kırmızıya düşünce ÇANTA > Öğrenci Kartı!', tf("Köpük|Şu an {0} kartın var. Biterse Kafe'nin yanındaki kantinde satılıyor.", inv.kart || 0)] };
  if (ka === 0) {
    const rk = SPECIES[RAKIP[P.starter]], lv = Math.max(...team.map((c) => c.lvl));
    return { m: 'Kavşaktaki Efe\'yi yen', h: [kaan.x, kaan.y], i: [
      rk ? tf("Köpük|Efe kulübeden {0} almış, tipi {1}. Ona karşı {2} yaratık iyi gider.", rk.ad, rk.tip, KARSI[rk.tip] || 'güçlü bir') : 'Köpük|Efe kavşakta bekliyor.',
      lv < 7 ? 'Köpük|Ama acele etme. Otlarda biraz kapış, Sv7 olunca git.' : 'Köpük|Hazır görünüyorsun. Ok Efe\'yi gösteriyor.',
      'Köpük|T ile takımını aç, kime karşı iyiyse onu "Öne al".', 'Köpük|Bu arada su kenarlarında da yaratık var. Çaycı Hüsnü\'den olta iste!'] };
  }
  if (hoca && !hoca.beaten) return { m: 'AMF\'deki Web Design hocasını bul', h: [hoca.x, hoca.y], i: ['Köpük|Hoca AMF\'nin içinde: kapıdan gir, sağdaki derslikte. Önce CSS soruları sorar; yanlış bilirsen ipucu verir, dert etme.', 'Köpük|Sonra savaş var. Yaratıkların Sv11-12 olsun. Hoca ekranı bozarsa panik yok, iki tur sonra düzelir.', 'Köpük|Yolda Kafe var: çaycı bedava iyileştirir, kantinden simit ve kart alırsın.'] };
  if (kaan && !kaan.beaten) return { m: tf("Efe'yi bul ve yen ({0}/5)", ka + 1), h: [kaan.x, kaan.y], i: ['Köpük|Efe her seferinde güçleniyor. Sen de otlarda kapış, evrimleri kaçırma.', 'Köpük|Yoldaki öğrenciler görüş alanına girersen savaşmak ister. Kaçamazsın ama iyi para verirler.'] };
  const hb = NPC('habibe');
  if (!P.final) return { m: icerde() && P.x >= IC.dk.x0 - 2 ? 'TEAM FF\'nin patronunu bul (en üstte)' : 'DK\'ya gir', h: hb ? [hb.x, hb.y] : yerOf(['DK']), i: ['Köpük|DK haritanın en tepesinde. İçerisi yıkık dökük, ışıklar gidip geliyor. Telefonunun feneri yetecek.', 'Köpük|Takımın Sv22 civarı olsun. Final bu, şaka değil.', 'Köpük|Çaycıya uğramadan girme. Simit de al.'] };
  return { m: 'Kampüs kurtuldu! Serbest dolaş', h: null, i: ['Köpük|Işıklar geldi. Hâlâ yakalamadığın yaratıklar var ama. Arşive bak!'] };
}
const GOFRET_LAF = ['Köpük|Simidin var mı? ...Sormadım say.', 'Köpük|On yıldır bu kampüsteyim. Üç rektör, beş kantinci gördüm.', 'Köpük|Scooter\'a binince arkandan koşmak zorunda kalıyorum, bilgin olsun.', 'Köpük|Yemekhane pudingine dokunma. Ben bile yemiyorum.', 'Köpük|Efe aslında iyi çocuk. Bana gizlice sucuk veriyor.', 'Köpük|Kediler bu gece çok sessiz. Bu hiç iyiye işaret değil.',
  'Köpük|Wi-Fi yine çekmiyor. Yine çorba mı dağıtıyorlar ne? Her çorba günü internet gidiyor, araştırılması lazım.',
  'Köpük|Servis yine 5 dakika erken kalktı. Dersler hep geç başlar ama servis asla.',
  'Köpük|Yemekhaneye zam gelmiş, porsiyon küçülmüş. Bilimsel olarak imkânsız ama başardılar.',
  'Köpük|Asansör yine bozuk. Kardiyo bedava. Harç değil.',
  'Köpük|Otopark efsanedir. Mezun gibi. Herkes duymuş, kimse görmemiş.',
  'Köpük|Kantinde tost üç ayda iki kez zamlandı. Tost artık lüks tüketim.',
  'Köpük|Kayıt haftasında sistem çöktü. Gelenek bozulmasın diye her dönem çöküyor.',
  'Köpük|Kampüs Şile\'de ama denizi sadece broşürde gördüm.'];
function gofretKonus() {
  efekt('hav', .5); const G = gorev();
  say([tf("Köpük|Hedef: {0}.", G.m), ...G.i, ...(Math.random() < .4 ? [GOFRET_LAF[Math.random() * GOFRET_LAF.length | 0]] : [])]);
}
function gofretKatil(cb) {
  const A = P.ad, n = NPC('gofret'); efekt('hav');
  say(['Köpük|Hav!', 'Köpük|...', 'Köpük|Yani... merhaba.', `${A}|...`, tf("{0}|KÖPEK KONUŞTU.", A), 'Bekçi|Köpük?! Sen konuşabiliyor muydun?!',
    'Köpük|Elektrikler gidince bir şey oldu, ben de anlamadım. Ama bu kampüsü herkesten iyi bilirim. On yıldır burada yatıyorum.',
    tf("Köpük|Seninle geliyorum {0}. Ne yapacağını bilemezsen H'ye bas, söylerim.", A), 'Bekçi|...Ben bu gece çayı bırakıyorum. Kesin.',
    ...(toplam() < 2 ? ['Köpük|İlk iş: şu koyu yeşil uzun otları gördün mü? Yaratıklar orada saklanır.', 'Köpük|Gideceğin yeri sol üstte yazıyorum, sarı ok da yolu gösteriyor. Hadi!'] : ['Köpük|Gideceğin yeri sol üstte yazıyorum, sarı ok da yolu gösteriyor.'])], () => {
    if (n) n.gone = true; P.gofret = true; takipSnap(); efekt('rozet', .5); cb && cb();
  });
}
function hedefOk(x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -11); g.lineTo(-3, 0); g.lineTo(-8, 11); g.closePath(); g.fillStyle = '#ffd98a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.restore(); }
function drawGorev() {
  const G = gorev(), s = '▶ ' + tr(G.m) + (P.gofret ? '   H: Köpük' : '');
  g.font = FONT(13); const w = g.measureText(s).width + 20;
  g.fillStyle = 'rgba(34,24,42,.78)'; g.fillRect(8, 38, w, 22); text(s, 18, 42, '#ffd98a', 13);
  if (!G.h || dlg || ch) return;
  if (!AYAR.ok) return;
  let [tx, ty] = G.h;
  const icT = tx >= IC.dk.x0 - 2 ? IC.dk : IC.amf, kpT = icT === IC.dk ? DK_KAPI : AMF_KAPI;
  if (ty >= HD && !icerde() && kpT) [tx, ty] = [kpT.x, kpT.y];               // hedef içerideyse kapıyı göster
  else if (ty < HD && icerde()) [tx, ty] = cikisOf(hangiIc());              // dışarıdaysa çıkışı
  else if (ty >= HD && icerde() && icT !== hangiIc()) [tx, ty] = cikisOf(hangiIc());
  if (Math.abs(tx - P.x) + Math.abs(ty - P.y) < 2) return;
  const sx = tx * TP - cam[0] + TP / 2, sy = ty * TP - cam[1], b = Math.abs(Math.sin(TIME * 4)) * 6;
  if (sx > 16 && sx < SW - 16 && sy > 70 && sy < SH - 10 && !(sx > SW - 180 && sy < 136)) return hedefOk(sx, sy - 16 - b, Math.PI / 2);
  const a = Math.atan2(sy - SH / 2, sx - SW / 2), r = Math.min((SW / 2 - 28) / Math.max(1e-6, Math.abs(Math.cos(a))), (SH / 2 - 28) / Math.max(1e-6, Math.abs(Math.sin(a))));
  let x = SW / 2 + Math.cos(a) * (r - b), y = SH / 2 + Math.sin(a) * (r - b);
  if (x > SW - 175 && y < 118) y = 124; // mini haritanın altına
  hedefOk(x, y, a);
}

// ---------- olta: suya bak + Space, şamandıra batınca çek ----------
let OL = null;
function oltaAt(x, y) { P.scooter = false; efekt('firlat', .5); mode = 'olta'; OL = { x, y, faz: 'bekle', t: 0, bekle: 1.4 + Math.random() * 3 }; }
function oltaBitir(lines, sonra) { OL = null; mode = 'world'; if (lines) say(lines, sonra); else sonra && sonra(); }
const OLTA_COP = [
  () => { inv.simit = (inv.simit || 0) + 1; return ['Islak bir simit çıktı. ...Yine de simit. (+1 Simit)']; },
  () => { inv.kart = (inv.kart || 0) + 1; return ['Birinin düşürdüğü öğrenci kartı! Fotoğrafı silinmiş ama çalışıyor. (+1 Öğrenci Kartı)']; },
  () => { const k = 30 + (Math.random() * 50 | 0); inv.kk += k; return [tf("Bozuk paralarla dolu bir kalemlik! (+{0} KK)", k)]; },
  () => ['Tek bir terlik çıktı. Diğer teki kimdeyse, hâlâ arıyordur.'],
  () => ['Islanmış bir ders notu: "Final konuları: her şey." Geri attın.'],
];
function updOlta(dt) {
  OL.t += dt;
  if (pressed('b')) { efekt('iptal', .4); return oltaBitir(null); }
  if (OL.faz === 'bekle') {
    if (pressed('a')) { efekt('kacir', .4); return oltaBitir(['Çok erken çektin! Şamandıra batmadan çekme.']); }
    if (OL.t >= OL.bekle) { OL.faz = 'vurdu'; OL.t = 0; efekt('unlem'); }
  } else if (pressed('a')) { efekt('su'); oltaYakala(); }
  else if (OL.t > .8) { efekt('damla', .5); oltaBitir(['Bir şey kaçtı... Şamandıra batınca hemen çek!']); }
}
function oltaYakala() {
  const r = Math.random();
  IST().olta = (IST().olta || 0) + 1;
  if (r < .25) { IST().cop = (IST().cop || 0) + 1; return oltaBitir(OLTA_COP[Math.random() * OLTA_COP.length | 0](), kaydet); }
  const k = r < .7 ? 'balik' : r < .93 ? 'ahtapot' : 'kappa', lv = k === 'kappa' ? 9 + (Math.random() * 3 | 0) : k === 'ahtapot' ? 5 + (Math.random() * 4 | 0) : 3 + (Math.random() * 5 | 0);
  OL = null; beginTrans(() => battle([make(k, lv)], null, { giris: tf("Oltaya {0} takıldı!", SPECIES[k].ad), olta: true }));
}
function drawOlta() {
  const px = P.x * TP - cam[0], py = P.y * TP - cam[1], vur = OL.faz === 'vurdu';
  const bx = OL.x * TP - cam[0] + TP / 2, by0 = OL.y * TP - cam[1] + TP / 2, by = by0 + (vur ? 5 : Math.sin(TIME * 3) * 2);
  const [dx, dy] = DIRS[P.dir], ux = px + TP / 2 + dx * 22, uy = py - 8 + dy * 10; // çubuğun ucu
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + TP / 2 + dx * 4, py + 16); g.lineTo(ux, uy); g.stroke();
  g.strokeStyle = 'rgba(240,240,240,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ux, uy); g.quadraticCurveTo((ux + bx) / 2, Math.max(uy, by) + (vur ? -6 : 12), bx, by); g.stroke();
  const k = (TIME * (vur ? 3 : 1)) % 1; g.strokeStyle = `rgba(220,240,255,${(1 - k) * .7})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(bx, by0 + 4, 4 + k * (vur ? 18 : 10), 2 + k * (vur ? 7 : 4), 0, 0, 7); g.stroke();
  if (!vur || (TIME * 8 | 0) % 2) { g.fillStyle = '#e33'; g.beginPath(); g.arc(bx, by - 2, 5, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - 2, 5, 0, Math.PI); g.fill(); }
  if (vur) { box(px + 2, py - 44, 28, 32); text('!', px + 16, py - 38, '#d9412b', 20, 'center'); }
  g.fillStyle = 'rgba(34,24,42,.85)'; g.fillRect(0, SH - 30, SW, 30);
  text(vur ? 'ŞİMDİ! Space ile çek!' : 'Bekle... şamandıra batınca Space · X: vazgeç', SW / 2, SH - 23, vur ? '#ffd98a' : '#cfc6b2', 14, 'center');
}

// ---------- başarımlar: oynadıkça açılır, P.basarim'da tutulur ----------
const SU_TUR = ['balik', 'lobi', 'ahtapot', 'kanal', 'kappa'];
const say_ = (o) => Object.keys(o || {}).length, IST = () => (P.ist ||= {});
const yendi = (id) => !!NPC(id)?.beaten;
const BASARIM = [
  ['basla', 'Gece Vardiyası', 'Bekçiden ilk yaratığını al.', () => !!P.starter],
  ['gofret', 'Köpeğin Dostu', 'Köpük ekibe katılsın.', () => !!P.gofret],
  ['yakala1', 'İlk Kart', 'Bir yaratığı Öğrenci Kartı ile yakala.', () => (IST().yakala || 0) >= 1],
  ['yakala5', 'Koleksiyoncu', '5 farklı tür yakala.', () => say_(P.yak) >= 5],
  ['yakala12', 'Yarı Yol', '12 farklı tür yakala.', () => say_(P.yak) >= 12],
  ['hepsi_gor', 'Her Şeyi Gördüm', 'Arşivdeki tüm türleri gör.', () => Object.keys(SPECIES).filter((k) => !SPECIES[k].gizli).every((k) => P.gor?.[k])],
  ['hepsi_yak', 'Kampüs Ansiklopedisi', 'TÜM türleri yakala (evrimler dahil).', () => Object.keys(SPECIES).filter((k) => !SPECIES[k].gizli).every((k) => P.yak?.[k])],
  ['olta1', 'Çaycının Çırağı', 'Oltayla bir şey çıkar.', () => (IST().olta || 0) >= 1],
  ['olta_yak', 'İlk Balık', 'Oltayla gelen bir yaratığı yakala.', () => (IST().oltaYak || 0) >= 1],
  ['olta_hepsi', 'Olta Ustası', 'Tüm su yaratıklarını yakala (evrimler dahil).', () => SU_TUR.every((k) => P.yak?.[k])],
  ['cop5', 'Çöp Avcısı', 'Oltayla 5 kez çöp çıkar.', () => (IST().cop || 0) >= 5],
  ['evrim', 'Büyüme Çağı', 'Bir yaratığını evrimleştir.', () => (IST().evrim || 0) >= 1],
  ['kaan1', 'Rakibe Tokat', 'Efe\'yi ilk kez yen.', () => (NPC('rakip')?.asama || 0) >= 1 || yendi('rakip')],
  ['kaan_son', 'Ezeli Rakip', 'Efe\'yi tüm aşamalarda yen.', () => yendi('rakip')],
  ['web', 'Web Design: AA', 'Web Design hocasından imza al.', () => !!P.imza?.web],
  ['ogrenci', 'Kampüs Efsanesi', 'Tüm öğrenci eğitmenlerini yen.', () => npcs.filter((n) => n.egitmen && !n.ff).every((n) => n.beaten)],
  ['ff', 'TEAM FF Dağıldı', 'TEAM FF\'in üç üyesini de yen.', () => npcs.filter((n) => n.ff).every((n) => n.beaten)],
  ['ana', 'Herkesi Yendim', 'Efe, hoca ve tüm eğitmenleri bitir.', () => yendi('rakip') && yendi('hoca') && npcs.filter((n) => n.egitmen).every((n) => n.beaten)],
  ['mezun', 'Efsane Mezun', 'Efsanevi Mezun\'u yakala.', () => !!P.yak?.mezun],
  ['amf', 'Amfiye Giriş', 'AMF\'nin içine gir.', () => !!P.amfGirdi],
  ['dk', 'Yıkık DK', 'DK\'nın içine gir.', () => !!P.dkGirdi],
  ['final', 'Işıklar Geri Geldi', 'Final: Habibe Hoca\'yı yen.', () => !!P.final],
  ['tirman', 'Sarmaşık Tırmanışı', 'Bir yaratıkla istinat duvarına tırman.', () => !!IST().tirman],
  ['scooter', 'Elektrikli Gezgin', 'Kantinden scooter al.', () => !!inv.scooter],
  ['kadro', 'Tam Kadro', 'Takımında 6 yaratık olsun.', () => team.length >= 6],
  ['sv20', 'Kıdemli', 'Bir yaratığın Sv20 olsun.', () => [...team, ...yurt].some((c) => c.lvl >= 20)],
  ['zengin', 'Burs Kazandın', '1000 KK biriktir.', () => inv.kk >= 1000],
  ['gazi', 'Savaş Gazisi', '30 savaş kazan.', () => (IST().galip || 0) >= 30],
  ['tum', 'Işık\'ın Işığı', 'Diğer bütün başarımları aç.', () => BASARIM.every(([id]) => id === 'tum' || id === 'gizli' || P.basarim?.[id])],
  ['gizli', 'Karanlığın Sahibi', 'Gizli bir kod var. Karanlığa bir kez daha bak.', () => !!P.ff],
];
let BAS_Q = [], basT = 0; // ekranda gösterilecek yeni başarımlar
function basarimKontrol(sessiz) {
  if (!P.ad || mode === 'menu' || mode === 'intro') return;
  for (const [id, ad] of BASARIM) {
    if (P.basarim?.[id]) continue;
    let ok = false; try { ok = BASARIM.find((b) => b[0] === id)[3](); } catch {}
    if (ok) { (P.basarim ||= {})[id] = Date.now(); if (!sessiz) { BAS_Q.push(ad); efekt('rozet', .7); } }
  }
}
function drawBasarim(dt) {
  if (!BAS_Q.length) return;
  basT += dt; const t = basT, a = Math.min(1, t * 4, (3.2 - t) * 4);
  g.globalAlpha = Math.max(0, a); g.font = FONT(15);
  const m = BAS_Q[0], w = Math.max(220, g.measureText(m).width + 70), x = SW / 2 - w / 2, y = 74 - (1 - Math.min(1, t * 4)) * 30;
  g.fillStyle = '#22182a'; g.fillRect(x - 3, y - 3, w + 6, 50); g.fillStyle = '#ffd98a'; g.fillRect(x, y, w, 44); g.fillStyle = '#c9a46a'; g.fillRect(x, y + 40, w, 4);
  text('🏆', x + 12, y + 8, '#22182a', 22); text('BAŞARIM AÇILDI', x + 46, y + 5, '#a5432f', 11); text(m, x + 46, y + 19, '#22182a', 15);
  g.globalAlpha = 1;
  if (t > 3.2) { BAS_Q.shift(); basT = 0; }
}
function basarimListe(geri) {
  const acik = say_(P.basarim);
  choose(tf("BAŞARIMLAR {0}/{1}", acik, BASARIM.length), BASARIM.map(([id, ad, acik2]) => ({ label: `${P.basarim?.[id] ? '🏆' : '🔒'} ${id === 'gizli' && !P.basarim?.[id] ? '???' : ad}`, value: id })), () => geri && geri(),
    { info: (id) => { const b = BASARIM.find((x) => x[0] === id); return [b[2], P.basarim?.[id] ? 'Açıldı: ' + new Date(P.basarim[id]).toLocaleDateString('tr-TR') : 'Henüz kilitli']; } });
}

// ---------- ONLINE: host + misafir ----------
// Host: dünyayı yönetir, misafiri arkasından yürütür, savaşları iki kişilik yapar (rakip 2 yaratık çıkarır).
// Misafir: host'un dünyasında serbestçe gezer (konuşma/savaşı host başlatır; misafir uzun otta yürürse host'a karşılaşma yollar),
//   kendi yaratığının hamlesini ve hedefini seçer, savaşı izler.
const ozet = (c) => c && { sp: c.sp, name: c.name, lvl: c.lvl, hp: c.hp, max: c.max, tip: c.tip, st: c.st };
let IZ = [], ONLINE_SKIN = {}, gPos = null, hPos = null;
function onlineSkin(ad, look) { const k = JSON.stringify(look); if (ONLINE_SKIN[ad] !== k && look) { const r = karakterCiz(look); sheets[ad] = r.sheet; faces[ad] = r.face; ONLINE_SKIN[ad] = k; } }
const misafirMi = () => ON.rol === 'misafir';
const ortakAcik = () => ON.rol === 'host' && ON.bagli && ON.karsi?.lider?.hp > 0;
function vahsiTur() { const r = Math.random(); return r < .25 ? 'wifi' : r < .42 ? 'fare' : r < .52 ? 'puding' : r < .6 ? 'tabla' : r < .72 ? 'baykus' : r < .84 ? 'mantar' : r < .93 ? 'fener' : ['mangal', 'semender', 'sarmasik'][Math.random() * 3 | 0]; }
function onlineGuncelle(dt) {
  if (!ON.rol) return;
  if (ON.rol === 'host') {
    // misafirin yeri: host'un 3 adım gerisi (köpek ve yaratıktan sonra)
    const son = IZ[0];
    if (!son || son[0] !== P.x || son[1] !== P.y) { if (son && Math.abs(son[0] - P.x) + Math.abs(son[1] - P.y) > 2) IZ = []; IZ.unshift([P.x, P.y]); IZ.length = Math.min(IZ.length, 6); }
    const gp = IZ[Math.min(3, IZ.length - 1)];
    ON.durum = { npc: npcs.map((n) => [n.x, n.y, n.dir, n.gone ? 1 : 0]), mode, basladi: true, takim: team.length > 0, ad: P.ad, look: P.look, x: P.x, y: P.y, dir: P.dir, gx: gp[0], gy: gp[1], dlg: dlg ? dlg.lines[dlg.i] : null,
      sv: B && B.ortak ? { e1: ozet(B.enemy), e2: ozet(B.enemy2), me: ozet(B.me), al: ozet(B.ally), msg: typeof B.q[0] === 'string' ? B.q[0] : '', bekle: B.phase === 'bekle', trainer: B.trainer } : null };
    if (ON.karsi?.look) onlineSkin('misafir', ON.karsi.look);
    for (const o of olaylar()) {
      if (o.t === 'merhaba') { toast(tf("🌐 {0} lobiye katıldı!", o.ad)); efekt('rozet', .6); }
      if (o.t === 'hamle' && B?.ortak && o.tur === B.tur && B.ally?.moves.includes(o.k)) { B.allyHamle = o.k; B.allyHedef = o.h || null; }
      if (o.t === 'davet_cevap' && DAVET) { const d = DAVET; DAVET = null; if (o.ok) beginTrans(() => battle(d.foes, d.trainer, { ...d.opt, onay: true })); else davetIptal(o.mesgul ? tf("{0} şu an meşgul.", ON.karsi?.ad || 'Arkadaşın') : tf("{0} kabul etmedi.", ON.karsi?.ad || 'Arkadaşın'), d.opt); }
    }
  } else {
    const li = team.findIndex((c) => c.hp > 0);
    ON.durum = { ad: P.ad, look: P.look, hazir: true, lider: li >= 0 ? team[li] : null, li, x: P.x, y: P.y, dir: P.dir, mode };
    misafirBaslangic();
    const K = ON.karsi;
    if (K?.look) onlineSkin('host', K.look);
    // NPC'ler host'un dünyasındaki gibi (Efe'nin aşaması, giden köpek vb.); dizi sırası iki tarafta aynı kod
    if (K?.npc?.length === npcs.length) K.npc.forEach(([x, y, d, gone], i) => { const n = npcs[i]; if (n === yuru?.n) return; n.x = x; n.y = y; n.dir = d; n.gone = !!gone; });
    for (const o of olaylar()) {
      if (o.t === 'hamle_iste') { const c = team[o.li]; if (c) { if (ch) ch = null; choose(tf("{0} ne yapsın? ({1} ile beraber)", c.name, ON.karsi?.ad || 'host'), o.moves.map((k) => ({ label: MOVES[k].ad, value: k })), (k) => {
        k = k || o.moves[0];
        if (o.hedef && hedefGerek(k)) return choose(tf("{0}: hangisine?", MOVES[k].ad), [{ label: o.hedef[0], value: 'enemy' }, { label: o.hedef[1], value: 'enemy2' }], (h) => gonder({ t: 'hamle', k, h: h || 'enemy', tur: o.tur }), { cancel: false });
        gonder({ t: 'hamle', k, tur: o.tur });
      }, { cancel: false, info: (k) => moveInfo(k) }); } }
      if (o.t === 'davet') {
        if (mode !== 'world' || dlg || ch || !yasayan()) gonder({ t: 'davet_cevap', ok: false, mesgul: true });
        else { efekt('unlem'); choose(tf("{0}, {1} ile savaşa giriyor. Bu savaş 2 kişilik. Katılıyor musun?", ON.karsi?.ad || 'host', o.trainer), [{ label: 'Evet, geliyorum!', value: 1 }, { label: 'Hayır', value: 0 }], (v) => gonder({ t: 'davet_cevap', ok: !!v }), { cancel: false }); }
      }
      if (o.t === 'savas_bitti') { if (o.c && team[o.li]) Object.assign(team[o.li], o.c); toast(o.sonuc === 'lose' ? 'Kaybettiniz... çaycıya!' : 'Savaş bitti!'); if (o.sonuc === 'lose') team.forEach(iyiles); kaydet(); }
    }
    if (K?.sv && mode === 'world' && !dlg) { mode = 'izle'; muzik('savas'); }
    else if (!K?.sv && mode === 'izle') { mode = 'world'; ch = null; muzik('gece'); }
  }
}
// diğer oyuncuyu dünyada çiz (adı üstünde)
function onlineCiz(ents, cx, cy, dt) {
  if (!ON.rol || !ON.karsi) return;
  const K = ON.karsi, isim = ON.rol === 'host' ? 'misafir' : 'host';
  if (!sheets[isim] || !K.look) return;
  if (K.x == null || !OYUNDA(K.mode || 'world')) return;
  const hedef = [K.x, K.y];
  let p = ON.rol === 'host' ? (gPos ||= [...hedef]) : (hPos ||= [...hedef]);
  if (Math.abs(p[0] - hedef[0]) + Math.abs(p[1] - hedef[1]) > 3) { p[0] = hedef[0]; p[1] = hedef[1]; }
  p[0] += (hedef[0] - p[0]) * Math.min(1, dt * 9); p[1] += (hedef[1] - p[1]) * Math.min(1, dt * 9);
  const yur = Math.abs(hedef[0] - p[0]) + Math.abs(hedef[1] - p[1]) > .05, dir = K.dir || 'down';
  const x = p[0] * TP - cx, y = p[1] * TP - cy;
  ents.push({ y: p[1] * TP, d: () => { drawChar(isim, x, y - 6, dir, yur ? ((TIME * 8) | 0) % 4 : 0); g.font = FONT(12); const w = g.measureText(K.ad).width + 10; g.fillStyle = 'rgba(18,14,24,.75)'; g.fillRect(x + TP / 2 - w / 2, y - 26, w, 16); text(K.ad, x + TP / 2, y - 25, ON.bagli ? '#9fe0ff' : '#888', 12, 'center'); } });
}
function onlineHUD() {
  if (!ON.rol) return;
  const t = ON.rol === 'host' ? tf("🌐 LOBİ {0} · {1}", ON.kod, ON.bagli ? (ON.karsi?.ad || 'arkadaş') + ' bağlı' : 'arkadaş bekleniyor') : `🌐 ${ON.kod} · ${ON.bagli ? (ON.karsi?.ad || 'host') + ' bağlı' : 'bağlantı yok...'}`;
  g.font = FONT(12); const w = g.measureText(t).width + 16;
  g.fillStyle = 'rgba(18,14,24,.82)'; g.fillRect(SW - w - 8, SH - 30, w, 22); text(t, SW - 16, SH - 27, ON.bagli ? '#9fe0ff' : '#ffb0a0', 12, 'right');
  if (DAVET && mode === 'world') msgBox('', tf("{0} onayı bekleniyor... (X vazgeç)", ON.karsi?.ad || 'Arkadaşın'), 9999, null);
  if (misafirMi() && ON.karsi?.dlg && !dlg && mode === 'world') { const [sp, s] = splitLine(ON.karsi.dlg); msgBox(sp, s, 9999, null); }
}
// iki kişilik savaş sahnesi (host da misafir de bunu çizer). Rakipler sağ üstte yan yana, bilgileri sol üstte;
// bizimkiler sol altta, bilgileri sağ altta. o: { e1, e2, ben, ark, arkAd, hedef: 0|1|null, flash: yaratık, ball }
function drawOrtak(o) {
  const grd = g.createLinearGradient(0, 0, 0, SH); grd.addColorStop(0, '#2b2350'); grd.addColorStop(.6, '#5b4a7a'); grd.addColorStop(1, '#8a7a5a');
  g.fillStyle = grd; g.fillRect(0, 0, SW, SH);
  const ox = (SW - 480) / 2; g.save(); g.translate(ox, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#9fb06a'; g.beginPath(); g.ellipse(350, 170, 140, 24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(124, 292, 140, 24, 0, 0, 7); g.fill();
  const yan = (k) => o.flash === k && (TIME * 20 | 0) % 2; // vurulan yanıp söner
  const E = [[o.e1, 256, 72, 'e1'], [o.e2, 354, 62, 'e2']];
  E.forEach(([c, x, y, k], i) => {
    if (!c || c.hp <= 0) return;
    if (i === 0 && o.ball) { g.save(); g.translate(x + 44, y + 50); g.rotate(Math.sin(TIME * 18) * .18); g.fillStyle = INK; g.fillRect(-28, -18, 56, 36); g.fillStyle = '#fff'; g.fillRect(-25, -15, 50, 30); g.fillStyle = '#2c5aa0'; g.fillRect(-25, -15, 50, 8); g.restore(); return; }
    if (!yan(k)) drawMon(c.sp, x, y + Math.sin(TIME * 3 + i) * 2, 88, false);
    if (o.hedef === i) text('▼', x + 44, y - 18 + Math.abs(Math.sin(TIME * 6)) * 6, '#ffd98a', 22, 'center');
  });
  if (o.ark && o.ark.hp > 0 && !yan('ark')) drawMon(o.ark.sp, 132, 192, 92, true);
  if (o.ben && o.ben.hp > 0 && !yan('ben')) drawMon(o.ben.sp, 24, 180, 104, true);
  // bilgi kutusu: ad + Sv, sağda etiket (sahibi / durum), altta can çubuğu
  const kutu = (c, x, y, w, sag, sagRenk, secili, sayi) => {
    if (!c) return;
    box(x, y, w, sayi ? 54 : 46); if (secili) { g.strokeStyle = '#e8b730'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, w - 2, (sayi ? 54 : 46) - 2); }
    g.globalAlpha = c.hp > 0 ? 1 : .45;
    text(c.name, x + 14, y + 9, INK, 14); text('Sv' + c.lvl, x + w - 12, y + 9, INK, 14, 'right');
    if (c.st) stTag(c.st, x + w - 86, y + 7);
    hpBar(x + 50, y + 30, sayi || sag ? w - 140 : w - 64, c.hp, c.max);
    if (!sayi && sag) text(sag, x + w - 12, y + 29, sagRenk, 12, 'right'); // arkadaşın yaratığı: sahibinin adı
    if (sayi) text(`${Math.ceil(c.hp)}/${c.max}`, x + w - 12, y + 28, INK, 13, 'right');
    g.globalAlpha = 1;
  };
  kutu(o.e1, 8, 8, 232, '', INK, o.hedef === 0); kutu(o.e2, 8, 58, 232, '', INK, o.hedef === 1);
  kutu(o.ben, 248, 198, 224, '', INK, false, true); kutu(o.ark, 248, 256, 224, o.arkAd, '#2c5aa0');
  g.restore();
}
const sahne = (c, hp) => c && { sp: c.sp, name: c.name, lvl: c.lvl, hp: hp ?? c.hp, max: c.max, st: c.st };
// misafirin savaş ekranı: host'un savaşını izler (kendi yaratığı önde)
function drawIzle() {
  const S = ON.karsi?.sv; if (!S) return;
  drawOrtak({ e1: S.e1, e2: S.e2, ben: S.al, ark: S.me, arkAd: ON.karsi.ad || 'Host' });
  if (ch) return;
  msgBox('', S.bekle ? tf("{0} hamlesini seçti, seni bekliyor...", ON.karsi.ad) : S.msg || '...', 9999);
}
// misafir yaratığının TP'si (öğrenme sorusu sormadan: 4'ten azsa kendiliğinden öğrenir)
function allyXp(m, e) {
  const xp = e.lvl * 14 + (B.trainer ? 20 : 0); let l = m.lvl, x = m.xp + xp, from = m.lvl;
  msg(tf("{0} {1} TP kazandı!", who(m), xp));
  while (x >= xpNext(l)) { x -= xpNext(l); l++; }
  m.xp = x;
  for (let L = from + 1; L <= l; L++) { levelUp(m, L); snap(); msg(tf("{0} seviye {1} oldu!", who(m), L)); for (const k of newMoves(m.sp, L)) if (!m.moves.includes(k) && m.moves.length < 4) { m.moves.push(k); msg(tf("{0} {1} öğrendi!", who(m), MOVES[k].ad)); } }
}
// iki kişilik tur: dört yaratık hıza göre sırayla. Bizimkiler karşısındakine, rakipler rastgele birimize vurur.
// hamle bir rakibe mi gidiyor (hasar, durum ya da rakibin statı)? kendine yapılanlarda hedef sorulmaz
function hedefGerek(k) { const mv = MOVES[k]; return !!(mv && (mv.g || mv.st || mv.o)); }
function ortakTur(act) {
  const L = [];
  if (act.t === 'move') L.push({ A: B.me, k: act.k, biz: 1, h: act.hedef || 'enemy' });
  if (B.ally?.hp > 0) L.push({ A: B.ally, k: B.allyHamle || aiMove(B.ally, B.enemy), biz: 1, h: B.allyHedef || 'enemy2' });
  for (const e of [B.enemy, B.enemy2]) if (e?.hp > 0) L.push({ A: e });
  L.sort((a, b) => effStat(b.A, 'spd') - effStat(a.A, 'spd'));
  const canli = (l) => l.filter((c) => c && c.hp > 0);
  for (const x of L) {
    if (x.A.hp <= 0) continue;
    let D;
    if (x.biz) { const ilk = B[x.h]; D = ilk?.hp > 0 ? ilk : canli([B.enemy, B.enemy2])[0]; } // seçilen hedef bayıldıysa diğerine
    else { const al = canli([B.me, B.ally]); D = al[Math.random() * al.length | 0]; }
    if (!D) continue;
    doMove(x.A, D, x.k || aiMove(x.A, D));
  }
  B.allyHamle = null; B.allyHedef = null; B.istendi = false; B.tur++;
  if (B.opt.boss === 'css') cssBoz();
  ortakEndTurn();
}
function ortakEndTurn() {
  for (const c of [B.me, B.ally, B.enemy, B.enemy2]) if (c && c.hp > 0 && (c.st === 'yan' || c.st === 'zeh')) {
    c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(c.max / (c.st === 'yan' ? 16 : 8)))); hit(c); snap();
    msg(tf("{0} {1} hasar aldı!", who(c), DURUM[c.st].tur));
  }
  const m = B.me, a = B.ally;
  for (const slot of ['enemy', 'enemy2']) {
    const e = B[slot]; if (!e || e.hp > 0 || e.sayildi) continue;
    e.sayildi = 1; ses('bayil'); msg(tf("{0} bayıldı!", who(e)));
    const ff = [m, a].some((c) => c?.sp === 'ff' && c.hp > 0);
    if (m.hp > 0) gainXp(m, e); if (a?.hp > 0) allyXp(a, e);
    if (ff) B.q.push(() => sarsinti(1.4, 'ff'));
  }
  if (m.hp <= 0 && !m.sayildi) { m.sayildi = 1; msg(tf("{0} bayıldı!", m.name)); }
  if (a && a.hp <= 0 && !a.sayildi) { a.sayildi = 1; msg(tf("{0} bayıldı! ({1} artık izliyor)", who(a), ON.karsi?.ad || 'arkadaşın')); }
  if (!team.some((c) => c.hp > 0)) { msg('Takımında ayakta kimse kalmadı...'); msg('Gözlerin karardı...'); return B.q.push(() => endBattle('lose')); }
  const kalan = B.foes.filter((c) => c.hp > 0);
  if (!kalan.length) {
    B.q.push(() => sarsinti(.45, 'normal'));
    const kk = B.trainer ? (B.opt.kk ?? 120) : B.foes.reduce((s, e) => s + e.lvl * 8, 0); inv.kk += kk; ses('para');
    msg(B.trainer ? tf("{0} sana {1} KK verdi.", B.trainer, kk) : tf("Yerde {0} KK buldunuz!", kk));
    return B.q.push(() => endBattle('win'));
  }
  // boşalan yerlere sıradaki rakip yaratık
  B.q.push(() => {
    const yedek = () => B.foes.find((c) => c.hp > 0 && c !== B.enemy && c !== B.enemy2);
    const cik = [];
    if (B.enemy.hp <= 0) { const n = yedek(); if (n) { B.enemy = n; cik.push(n); } else if (B.enemy2?.hp > 0) { B.enemy = B.enemy2; B.enemy2 = null; } }
    if (B.enemy2 && B.enemy2.hp <= 0) { const n = yedek(); B.enemy2 = n || null; if (n) cik.push(n); }
    B.eGone = false;
    B.q.unshift(mkSnap(), ...cik.map((n) => tf("{0} {1} yaratığını çıkardı!", B.trainer || 'Bir', n.name)));
  });
  if (m.hp <= 0) B.q.push(pickFaint);
}

// ---------- FF: gizli kodla gelen kapkaranlık yaratık ----------
function ffCagir() {
  if (mode !== 'world' || ed || dlg || ch || !team.length) return;
  if (P.ff) return say(['Karanlık bir fısıltı: "Ben zaten seninleyim..."']);
  P.ff = 1; muzik(null); efekt('durum', 1);
  const c = make('ff', 45); c.name = 'FF';
  sarsinti(1.6, 'ff');
  say(['...', 'Kampüsteki son ışıklar da söndü.', 'Karanlığın içinden iki kızıl göz açıldı.', 'FF|.........', 'FF|Bu gece... seninleyim.', P.gofret ? 'Köpük|Hav?! HAV HAV! ...Tamam, ben arkada dururum.' : tf("{0}|...Ne oluyor?", P.ad), 'FF takımına katıldı! (Sv45, KARANLIK)'], () => {
    if (team.length < 6) team.push(c); else { yurt.push(c); say(['Takımın dolu, FF yurda gitti. (T ile al)']); }
    yakalandi('ff'); takipSnap(); muzik('gece'); kaydet();
  });
}

// ---------- iç mekanlar (AMF): haritanın altındaki bantta ----------
const icerde = () => P.y >= HD;
const hangiIc = () => (P.x >= IC.dk.x0 - 2 ? IC.dk : IC.amf);
const cikisOf = (ic) => [ic.giris[0], ic.giris[1] + 1];
let FADE = null; // kapıdan geçiş: kararır, ışınlar, açılır
function gecis(cb) { FADE = { t: 0, cb, oldu: false }; efekt('tamam', .4); }
function iceGir(ic = IC.amf) {
  if (P.moving) return;
  gecis(() => { [P.x, P.y] = ic.giris; P.fx = P.x; P.fy = P.y; P.dir = 'up'; P.scooter = false; takipSnap(); });
  if (ic === IC.dk) { if (!P.dkGirdi) { P.dkGirdi = 1; setTimeout(() => say([tf("{0}|Burası... DK mı? Tavan çökmüş, her yer moloz.", P.ad), tf("{0}|Lambalar yanıp sönüyor. Telefonun fenerini açayım.", P.ad), ...(P.gofret ? ['Köpük|Tüylerim diken diken. Yukarıdan tebeşir sesi geliyor...'] : [])], null, 'oyuncu'), 400); } return; }
  if (!P.amfGirdi) { P.amfGirdi = 1; setTimeout(() => say([tf("{0}|AMF... Lobide kimse yok. Sağdaki derslikten ışık geliyor.", P.ad), ...(P.gofret ? ['Köpük|Hocanın kokusu oradan geliyor. Kahve ve tebeşir.'] : [])], null, 'oyuncu'), 400); }
}
function disariCik() {
  const kp = hangiIc() === IC.dk ? DK_KAPI : AMF_KAPI;
  gecis(() => { P.x = P.fx = kp.x; P.y = P.fy = kp.y + 1; P.dir = 'down'; takipSnap(); });
}

// ---------- takipçi yaratık ----------
const F = { x: 0, y: 0, fx: 0, fy: 0, dir: 'down' }, D = { x: 0, y: 0, fx: 0, fy: 0, yon: -1 }; // D: Köpük, yaratığın arkasından gelir
const lider = () => team.find((c) => c.hp > 0);
function takipSnap() { F.x = F.fx = P.x; F.y = F.fy = P.y; F.dir = P.dir; D.x = D.fx = P.x; D.y = D.fy = P.y; }
function takipAdim(d) { D.fx = D.x; D.fy = D.y; D.x = F.x; D.y = F.y; if (D.x !== D.fx) D.yon = D.x > D.fx ? 1 : -1; F.fx = F.x; F.fy = F.y; F.x = P.x; F.y = P.y; F.dir = d; }

// ---------- tırmanma (Sarmaşık) + efsanevi Mezun ----------
const TIRMANICI = ['sarmasik', 'asma'];
const AMF_KAPI = kapiOf('AMF');
const KAFE_KAPI = kapiOf('KAFE');
function tirman(x, y) {
  const c = team.find((t) => TIRMANICI.includes(t.sp) && t.hp > 0);
  if (!c) return say(['İstinat duvarı çok yüksek. Tırmanabilen bir yaratık olsa çıkardım...']);
  choose(tf("{0} tırmanmana yardım edebilir. Tırmansın mı?", c.name), [{ label: 'Evet', value: 1 }, { label: 'Hayır', value: 0 }], (v) => {
    if (!v) return;
    efekt('zipla'); P.scooter = false;
    P.x = x; P.y = y; P.moving = true; P.t = 0; P.hop = 1; P.speed = .5; P.tirmandi = true; IST().tirman = 1; takipSnap(); F.x = F.fx = x; F.y = F.fy = y + 1; D.x = D.fx = x; D.y = D.fy = y + 1;
  });
}
function mezunKontrol() {
  if (!AMF_KAPI || Math.abs(P.x - AMF_KAPI.x) > 30 || Math.abs(P.y - AMF_KAPI.y) > 28 || P.mezun) return;
  if (!P.imza?.web) return say(['Duvarın tepesinde, sarmaşıkların arasında altın bir parıltı...', 'Parıltı sana baktı ve kayboldu. Sanki "önce derslerini ver" der gibi.']);
  efekt('gizem'); muzik('gizli');
  say(['Duvarın tepesinde, sarmaşıkların arasında altın bir parıltı...', 'Kep, cüppe ve elinde diploma... Bu efsanevi MEZUN!'], () => beginTrans(() => battle([make('mezun', 16)], null, { efsane: true, giris: 'Efsanevi Mezun ortaya çıktı!' })));
}

// ---------- gece ----------
const AYDINLIK = [];
const AMF_ISIK = (() => { const b = BINALAR.find((b) => b.etiket === 'AMF'); if (!b) return null; const [x, y] = toTile(b.cx, b.cz); return { x, y }; })(); // hoca yenilince AMF'nin ışıkları yanar
for (const id of ['cayci', 'kantin']) { const n = NPC(id); if (n) AYDINLIK.push({ x: n.x, y: n.y, r: 120, renk: 'rgba(255,200,120,.18)' }); }
const vinyet = (() => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d'), gr = x.createRadialGradient(SW / 2, SH / 2, SH * .35, SW / 2, SH / 2, SW * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(4,4,16,.42)'); x.fillStyle = gr; x.fillRect(0, 0, SW, SH); return c; })();
// gece: hafif lacivert ton, kenarlarda vinyet; ışık kaynakları (Kafe jeneratörü, AMF, ateş/elektrik takipçi) sıcak parıltı
function drawGece(cx, cy, ppx, ppy) {
  g.fillStyle = 'rgba(20,24,70,.26)'; g.fillRect(0, 0, SW, SH);
  g.drawImage(vinyet, 0, 0);
  const parlak = [];
  const L = [...AYDINLIK];
  if (P.imza?.web && AMF_ISIK) L.push({ ...AMF_ISIK, r: 300, renk: 'rgba(255,230,150,.12)' });
  for (const l of L) { const x = l.x * TP - cx + TP / 2, y = l.y * TP - cy; if (x < -l.r || y < -l.r || x > SW + l.r || y > SH + l.r) continue; parlak.push([x, y, l.r * .8, l.renk]); }
  const c = lider();
  if (c && !(F.x === P.x && F.y === P.y) && (c.tip === 'ATEŞ' || c.tip === 'ELEKTRİK')) {
    const t = P.moving ? P.t : 1, x = lerp(F.fx, F.x, t) * TP - cx + TP / 2, y = lerp(F.fy, F.y, t) * TP - cy + TP / 2, fl = 1 + Math.sin(TIME * 9) * .05;
    parlak.push([x, y, 80 * fl, c.tip === 'ATEŞ' ? 'rgba(255,130,40,.22)' : 'rgba(120,180,255,.2)']);
  }
  if (INTRO?.araba) parlak.push(...INTRO.araba(cx, cy));
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, renk] of parlak) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, renk); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
}

// ---------- telefon + Kampüs Arşivi ----------
const goruldu = (sp) => { (P.gor ||= {})[sp] = 1; };
const yakalandi = (sp) => { goruldu(sp); (P.yak ||= {})[sp] = 1; };
let TEL = null;
const UYGULAMA = [
  { id: 'arsiv', ad: 'Arşiv', renk: '#c94f3c' },
  { id: 'takim', ad: 'Takım', renk: '#3f9a43' },
  { id: 'harita', ad: 'Harita', renk: '#3d7fd6' },
  { id: 'imza', ad: 'İmzalar', renk: '#d9a52b' },
  { id: 'basarim', ad: 'Başarım', renk: '#d9a52b' },
  { id: 'kaydet', ad: 'Kaydet', renk: '#5c6675' },
  { id: 'gofret', ad: 'Köpük', renk: '#c98a3a' },
  { id: 'ayar', ad: 'Ayarlar', renk: '#4a5568' },
  { id: 'menu', ad: 'Ana menü', renk: '#a5432f' },
];
const DERSLER = [['web', 'Web Design', 'AMF'], ['mat', 'Matematik', 'DMF'], ['java', 'Java', 'LMF'], ['data', 'Data Mining', 'LMF'], ['eko', 'Ekonomi', 'SOSYAL MERKEZ'], ['isp', 'İspanyolca', 'SFL']];
function telefon(ekran = 'ana') { efekt('sec'); mode = 'telefon'; TEL = { sel: TEL?.sel || 0, ekran, t: 0, not: '', nt: 0 }; }
function telKapat() { mode = 'world'; TEL = null; efekt('iptal', .4); }
function updTelefon(dt) {
  TEL.t += dt; TEL.nt = Math.max(0, TEL.nt - dt);
  if (TEL.ekran === 'imza') { if (pressed('b') || pressed('a') || pressed('q')) { TEL.ekran = 'ana'; efekt('iptal', .4); } return; }
  if (pressed('b') || pressed('q')) return telKapat();
  const s = TEL.sel;
  const N = UYGULAMA.length;
  if (pressed('left')) TEL.sel = (s + N - 1) % N; if (pressed('right')) TEL.sel = (s + 1) % N;
  if (pressed('up')) TEL.sel = (s + N - 3) % N; if (pressed('down')) TEL.sel = (s + 3) % N;
  if (TEL.sel !== s) efekt('sec', .3);
  if (!pressed('a')) return;
  const id = UYGULAMA[TEL.sel].id; efekt('tamam', .4);
  if (id === 'arsiv') { mode = 'arsiv'; AR = { sel: 0, top: 0 }; }
  else if (id === 'takim') { mode = 'world'; TEL = null; if (team.length) showTeam(); else say(['Takımında henüz yaratık yok. Nizamiyedeki bekçiye uğra.']); }
  else if (id === 'harita') { mode = 'world'; TEL = null; showMap = true; }
  else if (id === 'imza') TEL.ekran = 'imza';
  else if (id === 'basarim') { mode = 'world'; TEL = null; basarimListe(); }
  else if (id === 'kaydet') { kaydet(); TEL.not = tf("Kaydedildi (yuva {0})", SLOT); TEL.nt = 1.5; }
  else if (id === 'gofret') { telKapat(); if (P.gofret) gofretKonus(); else say([`${P.ad}|${gorev().m}...`], null, 'oyuncu'); }
  else if (id === 'ayar') { mode = 'ayar'; ayarAc(() => (mode = 'telefon')); }
  else if (id === 'menu') { kaydet(); location.reload(); }
}
const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
function uygulamaIkon(id, x, y, s) {
  g.imageSmoothingEnabled = false;
  if (id === 'arsiv') { const sp = lider()?.sp || 'mangal'; g.drawImage(MON[sp], 0, 0, 16, 16, x + 8, y + 6, s - 16, s - 16); }
  else if (id === 'takim') { const f = faces[P.skin] || faces.oyuncu; if (f) g.drawImage(f, x + 7, y + 7, s - 14, s - 14); }
  else if (id === 'harita') {
    const w = 60, h = 60; g.save(); g.beginPath(); g.roundRect(x + 5, y + 5, s - 10, s - 10, 8); g.clip();
    g.drawImage(mini, clamp(P.x - w / 2, 0, W - w), clamp(P.y - h / 2, 0, H - h), w, h, x + 5, y + 5, s - 10, s - 10);
    g.fillStyle = '#ff3b3b'; g.fillRect(x + s / 2 - 2, y + s / 2 - 2, 4, 4); g.restore();
  } else if (id === 'imza') {
    g.fillStyle = '#fffaf0'; g.fillRect(x + 12, y + 10, s - 24, s - 20); g.fillStyle = '#c9b48e'; for (let k = 0; k < 3; k++) g.fillRect(x + 16, y + 18 + k * 7, s - 32, 2);
    g.strokeStyle = '#2c5aa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 16, y + s - 16); g.bezierCurveTo(x + 24, y + s - 26, x + 30, y + s - 8, x + s - 16, y + s - 20); g.stroke();
  } else if (id === 'basarim') {
    g.fillStyle = '#fff'; g.fillRect(x + s / 2 - 12, y + 14, 24, 16); g.beginPath(); g.arc(x + s / 2, y + 28, 12, 0, Math.PI); g.fill();
    g.fillRect(x + s / 2 - 3, y + 38, 6, 8); g.fillRect(x + s / 2 - 10, y + 44, 20, 5); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x + s / 2 - 14, y + 22, 5, Math.PI / 2, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(x + s / 2 + 14, y + 22, 5, -Math.PI / 2, Math.PI / 2); g.stroke();
  } else if (id === 'ses') {
    g.fillStyle = '#fff'; g.fillRect(x + 14, y + s / 2 - 6, 8, 12); g.beginPath(); g.moveTo(x + 22, y + s / 2 - 6); g.lineTo(x + 32, y + s / 2 - 14); g.lineTo(x + 32, y + s / 2 + 14); g.lineTo(x + 22, y + s / 2 + 6); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3;
    if (sesAcik()) { g.beginPath(); g.arc(x + 32, y + s / 2, 8, -.8, .8); g.stroke(); g.beginPath(); g.arc(x + 32, y + s / 2, 15, -.8, .8); g.stroke(); }
    else { g.beginPath(); g.moveTo(x + 36, y + s / 2 - 7); g.lineTo(x + 48, y + s / 2 + 7); g.moveTo(x + 48, y + s / 2 - 7); g.lineTo(x + 36, y + s / 2 + 7); g.stroke(); }
  } else if (id === 'gofret') { g.drawImage(faces.Gofret, x + 8, y + 8, s - 16, s - 16); }
  else if (id === 'ayar') { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x + s / 2, y + s / 2, 11, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.fillStyle = '#fff'; g.fillRect(x + s / 2 + Math.cos(a) * 16 - 3, y + s / 2 + Math.sin(a) * 16 - 3, 6, 6); } }
  else if (id === 'menu') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + s / 2, y + 12); g.lineTo(x + s - 12, y + s / 2); g.lineTo(x + 12, y + s / 2); g.fill(); g.fillRect(x + 18, y + s / 2, s - 36, s / 2 - 12); g.fillStyle = '#a5432f'; g.fillRect(x + s / 2 - 4, y + s - 24, 8, 12); }
  else if (id === 'kaydet') {
    g.fillStyle = '#e6e9ee'; g.fillRect(x + 13, y + 12, s - 26, s - 24); g.fillStyle = '#5c6675'; g.fillRect(x + 19, y + 12, s - 38, 10); g.fillStyle = '#9aa4b2'; g.fillRect(x + 18, y + s - 24, s - 36, 10);
  }
}
function drawTelefon() {
  g.fillStyle = 'rgba(8,6,16,.6)'; g.fillRect(0, 0, SW, SH);
  const PW = 236, PH = 412, px = (SW - PW) / 2, py = (SH - PH) / 2 + Math.max(0, 1 - TEL.t * 5) * 60;
  rr(px - 4, py - 4, PW + 8, PH + 8, 34, '#0b0b10'); rr(px, py, PW, PH, 30, '#24242e');
  const sx = px + 10, sy = py + 12, sw = PW - 20, sh = PH - 24;
  g.save(); g.beginPath(); g.roundRect(sx, sy, sw, sh, 22); g.clip();
  const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#3a2a6e'); gr.addColorStop(.55, '#1f2850'); gr.addColorStop(1, '#0f1428');
  g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(255,255,255,${.15 + (i % 3) * .1})`; g.fillRect(sx + (i * 53) % sw, sy + 30 + (i * 37) % 140, 2, 2); }
  // durum çubuğu
  const dk = 47 + Math.floor(TIME / 60);
  text(`00:${String(dk % 60).padStart(2, '0')}`, sx + 18, sy + 8, '#fff', 13);
  text('sinyal yok', sx + sw / 2, sy + 9, '#ffb3a8', 11, 'center');
  g.fillStyle = '#fff'; g.fillRect(sx + sw - 40, sy + 10, 22, 11); g.fillRect(sx + sw - 18, sy + 13, 2, 5); g.fillStyle = '#ff5a4a'; g.fillRect(sx + sw - 38, sy + 12, 5, 7);
  g.fillStyle = '#0b0b10'; g.beginPath(); g.roundRect(sx + sw / 2 - 34, sy + 2, 68, 6, 3); g.fill();
  if (TEL.ekran === 'imza') {
    text('DERS İMZALARI', sx + sw / 2, sy + 40, '#ffd98a', 16, 'center');
    const n = DERSLER.filter(([k]) => P.imza?.[k]).length;
    text(tf("{0} / 6 imza", n), sx + sw / 2, sy + 62, '#c8c0e0', 12, 'center');
    DERSLER.forEach(([k, ad, yer], i) => {
      const y = sy + 86 + i * 46, ok = P.imza?.[k];
      rr(sx + 12, y, sw - 24, 38, 10, ok ? 'rgba(80,190,110,.28)' : 'rgba(255,255,255,.08)');
      text(ad, sx + 24, y + 5, '#fff', 14); text(ok ? 'imzalandı ✓' : k === 'web' ? tf("{0} önünde", yer) : 'elektrik bekleniyor', sx + 24, y + 22, ok ? '#9fe0a8' : '#a9a3c0', 11);
      g.fillStyle = ok ? '#4cc26a' : '#555a70'; g.beginPath(); g.arc(sx + sw - 30, y + 19, 8, 0, 7); g.fill();
    });
    text('X: geri', sx + sw / 2, sy + sh - 24, '#a9a3c0', 12, 'center');
  } else {
    text(tf("Merhaba, {0}", P.ad), sx + sw / 2, sy + 40, '#fff', 16, 'center');
    text(tf("{0} KK · {1} yaratık · yuva {2}", inv.kk, team.length, SLOT), sx + sw / 2, sy + 62, '#ffd98a', 12, 'center');
    const S = 54;
    UYGULAMA.forEach((u, i) => {
      const cx2 = sx + 24 + (i % 3) * 66, cy2 = sy + 84 + (i / 3 | 0) * 82, sec = i === TEL.sel, zip = sec ? Math.sin(TEL.t * 8) * 2 : 0;
      if (sec) rr(cx2 - 4, cy2 - 4 + zip, S + 8, S + 8, 18, '#fff');
      rr(cx2, cy2 + zip, S, S, 15, u.renk);
      uygulamaIkon(u.id, cx2, cy2 + zip, S);
      text(u.id === 'ses' ? (sesAcik() ? 'Ses açık' : 'Ses kapalı') : u.ad, cx2 + S / 2, cy2 + S + 6, sec ? '#fff' : '#c8c0e0', 12, 'center');
    });
    rr(sx + 20, sy + sh - 50, sw - 40, 30, 15, 'rgba(255,255,255,.12)');
    text('Space aç · X kapat', sx + sw / 2, sy + sh - 43, '#e8e2f8', 12, 'center');
    if (TEL.nt > 0) { rr(sx + 30, sy + sh - 86, sw - 60, 28, 14, 'rgba(20,20,30,.9)'); text(TEL.not, sx + sw / 2, sy + sh - 79, '#9fe0a8', 13, 'center'); }
  }
  g.restore();
  g.fillStyle = '#55556a'; g.beginPath(); g.roundRect(px + PW / 2 - 40, py + PH - 9, 80, 4, 2); g.fill();
}
// üstte mini harita: oyuncunun çevresi, önemli kişiler nokta
function drawMiniHarita() {
  const w = 150, h = 96, s = 2, tw = w / s, th = h / s, x0 = SW - w - 10, y0 = 10;
  const ox = clamp(P.x - tw / 2, 0, W - tw), oy = clamp(P.y - th / 2, 0, HD - th);
  g.fillStyle = 'rgba(18,14,24,.75)'; g.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
  g.imageSmoothingEnabled = false; g.drawImage(mini, ox, oy, tw, th, x0, y0, w, h);
  g.fillStyle = 'rgba(20,24,70,.25)'; g.fillRect(x0, y0, w, h);
  for (const n of npcs) {
    if (n.gone || n.x < ox || n.y < oy || n.x >= ox + tw || n.y >= oy + th) continue;
    g.fillStyle = n.id === 'rakip' ? '#ff5a4a' : n.egitmen ? (n.beaten ? '#888' : '#ffa53a') : n.id === 'hoca' ? '#ffe14a' : '#8fe08f';
    g.fillRect(x0 + (n.x - ox) * s - 1, y0 + (n.y - oy) * s - 1, 4, 4);
  }
  if ((TIME * 3 | 0) % 2) { g.fillStyle = '#fff'; g.fillRect(x0 + (P.x - ox) * s - 2, y0 + (P.y - oy) * s - 2, 5, 5); }
  g.strokeStyle = '#f4ecd8'; g.lineWidth = 2; g.strokeRect(x0 - 1, y0 - 1, w + 2, h + 2);
}
let AR = null;
function updArsiv() {
  const n = ARSIV.length;
  if (pressed('up')) { AR.sel = (AR.sel + n - 1) % n; efekt('sec', .3); }
  if (pressed('down')) { AR.sel = (AR.sel + 1) % n; efekt('sec', .3); }
  if (pressed('b') || pressed('q')) { AR = null; telefon(); }
}
function drawArsiv() {
  g.fillStyle = '#1d2a3a'; g.fillRect(0, 0, SW, SH);
  g.fillStyle = '#c94f3c'; g.fillRect(0, 0, SW, 40);
  const gor = Object.keys(P.gor || {}).length, yak = Object.keys(P.yak || {}).length;
  text('KAMPÜS ARŞİVİ', 16, 10, '#fff', 20); text(tf("Görülen {0} · Yakalanan {1} / {2}", gor, yak, ARSIV.length), SW - 16, 14, '#ffe2c2', 14, 'right');
  const vis = 11; AR.top = clamp(AR.top, AR.sel - vis + 1, AR.sel);
  ARSIV.slice(AR.top, AR.top + vis).forEach((a, j) => {
    const i = AR.top + j, y = 52 + j * 32, sec = i === AR.sel, g1 = P.gor?.[a.sp], y1 = P.yak?.[a.sp];
    g.fillStyle = sec ? '#f4ecd8' : '#2c3d52'; g.fillRect(10, y, 230, 28);
    text(`${String(a.no).padStart(3, '0')} ${g1 ? SPECIES[a.sp].ad : '???'}`, 20, y + 6, sec ? INK : '#d8e0ea', 15);
    if (y1) { g.fillStyle = '#e8542f'; g.fillRect(222, y + 9, 10, 10); }
  });
  const a = ARSIV[AR.sel], s = SPECIES[a.sp], g1 = P.gor?.[a.sp];
  box(252, 50, SW - 262, SH - 60);
  if (!g1) { text('???', 270, 70, INK, 22); text('Bu yaratığı henüz görmedin.', 270, 104, '#666', 15); return; }
  g.fillStyle = '#d9cfb8'; g.fillRect(268, 66, 120, 120);
  g.imageSmoothingEnabled = false; g.drawImage(MON[a.sp], 0, ((TIME * 5) | 0) % 4 * 16, 16, 16, 280, 74, 96, 96);
  text(`No. ${String(a.no).padStart(3, '0')}`, 402, 68, '#666', 14); text(s.ad, 402, 88, INK, 20);
  typeTag(s.tip, 402, 118); text(a.nadir, 402, 144, a.nadir === 'Efsanevi' ? '#c99a00' : '#666', 14);
  text(P.yak?.[a.sp] ? 'YAKALANDI' : 'GÖRÜLDÜ', 402, 164, P.yak?.[a.sp] ? '#3f9a43' : '#888', 13);
  text(tf("Boy {0} m · Ağırlık {1} kg", a.boy.toFixed(1).replace('.', ','), a.kilo.toFixed(1).replace('.', ',')), 268, 198, INK, 14);
  text(tf("Bölge: {0}", a.yer), 268, 218, INK, 14);
  const ev = s.evrim ? tf("Evrim: {0} ({1})", SPECIES[s.evrim.to].ad, s.evrim.sv ? 'Sv' + s.evrim.sv : ESYA[s.evrim.esya].ad) : s.onceki ? tf("Önceki form: {0}", SPECIES[s.onceki].ad) : 'Evrim: yok';
  text(ev, 268, 238, INK, 14);
  wrap(a.metin, SW - 300, 15).slice(0, 5).forEach((l, i) => text(l, 268, 266 + i * 22, '#4a3a44', 15));
  text('↑↓ gez · X çık', SW - 24, SH - 30, '#888', 12, 'right');
}


function updWorld(dt) {
  if (DAVET) { DAVET.t += dt; if (pressed('b') || DAVET.t > 30 || !ON.bagli) davetIptal(DAVET.t > 30 || !ON.bagli ? tf("{0} cevap vermedi.", ON.karsi?.ad || 'Arkadaşın') : tr('Vazgeçtin.'), DAVET.opt); return; }
  if (!gez && (otoT += dt) > 20 && !P.moving) { otoT = 0; kaydet(); }
  if (P.moving) {
    P.t += dt / P.speed;
    if (P.t >= 1) { P.moving = false; P.t = 0; P.hop = 0; P.fx = P.x; P.fy = P.y; F.fx = F.x; F.fy = F.y; D.fx = D.x; D.fy = D.y; misafirMi() ? misafirVardi() : arrived(); }
    return;
  }
  if (gez) {
    const sp = (held.has('run') ? 1400 : 500) * dt;
    if (held.has('left')) gez.x -= sp; if (held.has('right')) gez.x += sp; if (held.has('up')) gez.y -= sp; if (held.has('down')) gez.y += sp;
    gez.x = clamp(gez.x, 0, W * TP - SW); gez.y = clamp(gez.y, 0, HD * TP - SH);
    if (pressed('a')) { const tx = Math.floor((gez.x + SW / 2) / TP), ty = Math.floor((gez.y + SH / 2) / TP), [nx, ny] = nearestFree(tx, ty); P.x = P.fx = nx; P.y = P.fy = ny; gez = null; takipSnap(); }
    else if (pressed('g') || pressed('b')) gez = null;
    return;
  }
  if (showMap) { if (pressed('g')) { showMap = false; gez = { x: cam[0], y: cam[1] }; } else if (pressed('m') || pressed('b') || pressed('a')) showMap = false; return; }
  if (pressed('m')) { showMap = true; return; }
  if (pressed('t') && team.length) return showTeam();
  if (pressed('q')) return telefon();
  if (pressed('ipucu') && !misafirMi()) return P.gofret ? gofretKonus() : say([`${P.ad}|${gorev().m}...`], null, 'oyuncu');
  if (pressed('scooter') || pressed('g')) {
    if (!inv.scooter) say(['Scooter\'ın yok. Kafe\'nin yanındaki kantinde satılıyor (500 KK).']);
    else { P.scooter = !P.scooter; efekt(P.scooter ? 'tamam' : 'iptal', .4); }
  }
  if (pressed('a')) { const [dx, dy] = DIRS[P.dir]; return interact(P.x + dx, P.y + dy); }
  for (const d of ['up', 'down', 'left', 'right']) if (held.has(d)) {
    P.dir = d; const [dx, dy] = DIRS[d], nx = P.x + dx, ny = P.y + dy;
    // kenardan aşağı atlama (yükseklik hissi): istinat duvarına aşağı doğru yürüyünce alttaki boş karoya zıpla
    if (d === 'down' && inside(nx, ny) && ter[idx(nx, ny)] === T.ISTINAT) {
      let k = ny; while (k < ny + 3 && inside(nx, k) && ter[idx(nx, k)] === T.ISTINAT) k++;
      if (inside(nx, k) && !blocked(nx, k)) { takipAdim(d); P.x = nx; P.y = k; P.moving = true; P.t = 0; P.step++; P.hop = 1; P.speed = 0.38; efekt('zipla', .4); break; }
    }
    // istinat duvarına yukarı doğru: Sarmaşık varsa tırman
    if (d === 'up' && inside(nx, ny) && ter[idx(nx, ny)] === T.ISTINAT) {
      let k = ny; while (k > ny - 4 && inside(nx, k) && ter[idx(nx, k)] === T.ISTINAT) k--;
      if (k < ny && inside(nx, k) && !blocked(nx, k)) { if (!warnT) { warnT = 1.2; tirman(nx, k); } break; }
    }
    if (blocked(nx, ny)) { if (d === 'up' && AMF_KAPI && nx === AMF_KAPI.x && ny === AMF_KAPI.y) iceGir(); else if (d === 'up' && DK_KAPI && nx === DK_KAPI.x && ny === DK_KAPI.y) dkKapi(); break; }
    if (ter[idx(nx, ny)] === T.UZUN && !team.length) { if (!warnT) { warnT = 1.5; say(['Sen|Uzun otların içinde bir şeyler kıpırdıyor... Yanımda yaratık olmadan girmeyeyim. Bekçi abiye uğrayayım.']); } break; }
    if (P.scooter && ter[idx(nx, ny)] === T.UZUN) P.scooter = false; // otlarda scooter sürülmez
    takipAdim(d); P.x = nx; P.y = ny; P.moving = true; P.t = 0; P.step++; P.speed = P.scooter ? 0.085 : held.has('run') ? 0.12 : 0.22; break;
  }
}
function arrived() {
  if (deko[idx(P.x, P.y)] === DK.CIKIS) return disariCik();
  if (P.tirmandi) { P.tirmandi = false; return mezunKontrol(); }
  if (ter[idx(P.x, P.y)] === T.UZUN && Math.random() < 0.12) return startWild();
  if (egitmenGor()) return;
  const r = NPC('rakip');
  if (r && !r.gone && !r.fighting && !r.beaten && yasayan() && Math.abs(P.y - r.y) <= 3 && Math.abs(P.x - r.x) <= 3) {
    if (kaanErken(r)) { if (!r.uyardi) { r.uyardi = 1; fark(r, () => { r.fighting = false; kaanRed(); }); r.dir = OPP[P.dir]; } return; }
    r.dir = Math.abs(P.x - r.x) > Math.abs(P.y - r.y) ? (P.x < r.x ? 'left' : 'right') : (P.y < r.y ? 'up' : 'down');
    fark(r, rakipTalk); r.dir = OPP[P.dir];
  }
}
const RAKIP = { mangal: 'semender', semender: 'sarmasik', sarmasik: 'mangal' };
// ilk karşılaşmada Efe'yin yaratığı yeni alındığı için tip hareketini henüz bilmiyor (adil açılış)
const ILK = { semender: ['kuyruk', 'kaygan'], sarmasik: ['dolan', 'polen'], mangal: ['kafa', 'duman'] };
// misafir: kapılar ve çıkış çalışır; uzun otta kendi başına savaşır (NPC savaşları host'ta, iki kişilik)
function misafirVardi() {
  if (deko[idx(P.x, P.y)] === DK.CIKIS) return disariCik();
  if (ter[idx(P.x, P.y)] === T.UZUN && yasayan() && Math.random() < 0.12) startWild(); // otta herkes kendi başına avlanır
}
function interact(x, y) {
  if (misafirMi() && npcAt(x, y)) return toast(tf("Konuşmaları {0} başlatıyor.", ON.karsi?.ad || 'host'));
  if (P.gofret && x === D.x && y === D.y) return gofretKonus();
  const n = npcAt(x, y);
  if (n) { n.dir = OPP[P.dir]; return talk(n); }
  const k = kapiAt(x, y);
  if (k && k === AMF_KAPI) return iceGir();
  if (k && k === DK_KAPI) return dkKapi();
  if (k) return say([`${k.b.ad || 'Bina'}`, 'Kapı kilitli. Elektrikler gidince kapılar kilitlenmiş. (yakında)']);
  if (inside(x, y) && deko[idx(x, y)] === 8) return say([tf("{0}|Benim siyah Model Y. Kapıya çaktım, laptopu alıp hemen döneceğim...", P.ad), tf("{0}|Hey, kontak açılmıyor? Elektrikle birlikte araba da kilitlendi. Harika.", P.ad)], null, 'oyuncu');
  if (inside(x, y) && deko[idx(x, y)] >= 9) return say(['Trafik dubası. Bekçi abi gece kapıyı kapatmış.']);
  if (inside(x, y) && deko[idx(x, y)] === 7) return say(['GÜVENLİK kulübesi. Masada termos çay ve bir telsiz var.']);
  if (inside(x, y) && ter[idx(x, y)] === T.SU) {
    if (inv.olta && team.length) return oltaAt(x, y);
    return say(['Suda bir şeyler kıpırdıyor... Elinde olta olsa tutardın.', ...(P.gofret ? ['Köpük|Çaycı Hüsnü\'nün eski bir oltası vardı. Kafe\'ye git, ona sor!'] : [])]);
  }
}
function talk(n) {
  const S = (lines, cb) => say(lines, cb, n.id);
  if (n.egitmen) return egitmenKonus(n);
  if (n.id === 'habibe') return habibeKonus(n);
  if (n.id === 'bekci') {
    if (team.length && !P.gofret) return gofretKatil(kaydet);
    if (team.length) return S(['Bekçi|Takımın yorulursa Kafe\'deki çaycıya uğra. Çay her şeye iyi gelir evlat.']);
    const A = P.ad;
    S(['Bekçi|DUR! Kim var orada?! Yaklaşma, fenerim var!', tf("{0}|Abi benim, {1}! Öğrenciyim, sakin!", A, A), tf("Bekçi|{0}... Hah, sensin. Ödümü kopardın evlat. Bu saatte ne işin var burada?", A),
      tf("{0}|Laptopum amfide kaldı abi. Web Design projem içinde, teslim yarın sabah!", A), 'Bekçi|Amfiye mi gideceksin? Bu gece mi? Evlat, elektrikler gitti. Kampüs... şey... yaratıklarla doldu.',
      tf("{0}|Yaratık mı? Abi ne içtin sen?", A), 'Bekçi|Çay içtim! Gözümle gördüm diyorum. Hatta kulübeye üç tanesini kapattım, bak.', '*Kulübenin kapısı gıcırdayarak açılıyor...*',
      `${A}|...`, tf("{0}|ABİ BUNLAR NE?!", A), 'Bekçi|Ben de bilmiyorum. Ama uslu duruyorlar, biri sana eşlik etsin. Yalnız gitme oraya.'], () =>
      choose('Hangisini alıyorsun?', ['mangal', 'semender', 'sarmasik'].map((k) => ({ label: `${SPECIES[k].ad} (${SPECIES[k].tip})`, value: k })), (k) => {
        const c = make(k, 5); team.push(c); yakalandi(k); takipSnap(); P.starter = k; inv.kart = 5; inv.simit = 3;
        const tepki = { mangal: tf("{0}|Kafasında ateş yanan bir mangal... Ellerimi mi ısıtayım, kaçayım mı bilemedim.", A), semender: tf("{0}|Pembe bir semender bana sırıtıyor. Sevimli ama biraz ıslak.", A), sarmasik: tf("{0}|Yürüyen bir sarmaşık! Fakülte duvarlarındakilerden mi kaçtı bu?", A) }[k];
        S([tepki, tf("Bekçi|Bak, {0} sana ısındı bile. Artık seninle!", c.name), 'Bekçi|Al, 5 öğrenci kartı ve 3 simit. Gerisini Kafe\'nin yanındaki kantinden alırsın.', 'Bekçi|Kavşakta Efe diye bir velet dolaşıyor, dikkat et!'], () => gofretKatil(kaydet));
      }, { cancel: false, preview: true }));
  } else if (n.id === 'cayci') {
    S(['Çaycı Hüsnü|Gel evlat, bir çay iç, kendine gel.'], () => {
      team.forEach(iyiles);
      S(team.length ? ['Takımın tamamen iyileşti! Yanık, zehir, uyku... hepsi geçti. ☕'] : ['Çaycı Hüsnü|Bekçi abi seni arıyordu, nizamiyede.'], () => {
        if (!team.length || inv.olta) return kaydet();
        inv.olta = 1; efekt('rozet', .5);
        S(['Çaycı Hüsnü|Bir de şunu al evlat. Gençken havuzun kenarında balık tutardım, eski oltam.', 'Çaycı Hüsnü|Suya dön, Space\'e bas. Şamandıra batınca hemen çek! Yaratık da çıkar, çöp de.', 'Çaycının Oltası\'nı aldın!'], kaydet);
      });
    });
  } else if (n.id === 'gofret') {
    if (!team.length) { efekt('hav', .5); return say(['Köpük|Hav! Hav!', 'Bekçinin köpeği. Kuyruğunu sallayıp kulübeye bakıyor, sanki "önce bekçiyle konuş" der gibi.']); }
    gofretKatil(kaydet);
  } else if (n.id === 'kantin') {
    muzik('kantin'); S(['Kantinci Nermin|Elektrik gitti ama kantin açık canım, jeneratör var! Ne alırsın?'], () => kantin());
  } else if (n.id === 'rakip') {
    if (!team.length) return S(['Efe|Yaratığın yok mu? Git önce bekçiden al, sonra konuşuruz.']);
    if (n.beaten) return S(['Efe|DK\'ya birlikte gireceğiz. Hazır olunca haber ver! (final yakında)']);
    if (!yasayan()) return S(['Efe|Yaratıkların bitkin. Önce çaycıya uğra.']);
    if (kaanErken(n)) return kaanRed();
    n.fighting = true; rakipTalk();
  } else if (n.id === 'hoca') {
    if (n.beaten) return S(['Emre Hoca|İmzanı aldın, aferin. Diğer hocalar da elektrik gelince seni bekliyor.']);
    if (!team.length) return S(['Emre Hoca|Ooo, gece gece kampüste ne işin var? Önce bekçiden bir yaratık al.']);
    if (!yasayan()) return S(['Emre Hoca|Yaratıkların bitkin. Çaycıya uğra, sonra gel.']);
    if (n.quiz) return S(['Emre Hoca|CSS sorularını geçtin. Rövanş istiyorsan buyur!'], () => hocaSavas(n));
    S(['Emre Hoca|Ooo, gece gece kampüste ne işin var?', 'Emre Hoca|Elektrikler gidince biri benim ders sitemin CSS\'ini bozmuş!', 'Emre Hoca|Ders imzası istiyorsan önce şu üç hatayı düzelt. Sonra da benimle savaşırsın.'], () => hocaSoru(0, n));
  }
}
const teamLabel = (c) => `${c.name} Sv${c.lvl} ${c.hp}/${c.max}${c.hp <= 0 ? ' BAYGIN' : c.st ? ' ' + DURUM[c.st].ad : ''}`;
const iyiles = (c) => { c.hp = c.max; c.st = null; };
const moveInfo = (k) => { const mv = MOVES[k]; if (!mv) return null; const d = moveDesc(mv); return [`${mv.tip} · ${moveLine(mv)}`, d]; };
function showTeam() {
  const opts = team.map((c) => ({ label: teamLabel(c), value: c }));
  opts.push({ label: 'Çanta', value: 'canta' }, { label: tf("Yurt ({0})", yurt.length), value: 'yurt' });
  choose(`TAKIM · ${inv.kk} KK`, opts, (c) => {
    if (!c) return;
    if (c === 'yurt') return showYurt();
    if (c === 'canta') { const l = cantaListe(); return say(l.length ? l.map((k) => `${ESYA[k].ad} x${inv[k]}|${esyaDesc(ESYA[k])}`) : ['Çanta boş.'], showTeam); }
    const o = [{ label: 'Öne al (yanımda yürüsün)', value: 'one' }, { label: 'Hareketler', value: 'har' }, { label: 'Eşya kullan', value: 'esya' }];
    if (team.length > 1) o.push({ label: 'Yurda gönder', value: 'yurt' });
    choose(c.name, o, (v) => {
      if (!v) return showTeam();
      if (v === 'one') { team.splice(team.indexOf(c), 1); team.unshift(c); return say([tf("{0} artık önde!", c.name)]); }
      if (v === 'esya') return esyaMenu(c);
      if (v === 'har') return say(c.moves.map((k) => { const [a, b] = moveInfo(k); return `${MOVES[k].ad}|${a}${b ? '. ' + b : ''}`; }), showTeam);
      team.splice(team.indexOf(c), 1); yurt.push(c); say([tf("{0} yurda gönderildi. Orada dinleniyor.", c.name)]);
    });
  });
}
function showYurt() {
  if (!yurt.length) return say(['Yurt boş. Takımın doluyken yakaladığın yaratıklar buraya gelir.'], showTeam);
  choose('YURT · takıma al', yurt.map((c) => ({ label: teamLabel(c), value: c })), (c) => {
    if (!c) return showTeam();
    if (team.length >= 6) return say(['Takımın dolu (en fazla 6). Önce birini yurda gönder.']);
    yurt.splice(yurt.indexOf(c), 1); team.push(c); say([tf("{0} takıma katıldı!", c.name)]);
  });
}

// ---------- eşyalar + kantin ----------
const cantaListe = () => Object.keys(ESYA).filter((k) => inv[k] > 0);
// null: kullanılabilir; değilse sebep
function esyaKontrol(k, c, savas) {
  const e = ESYA[k];
  if (e.can) return c.hp <= 0 ? tf("{0} baygın, bir şey yiyemez. Çaycıya götür.", c.name) : c.hp >= c.max ? tf("{0} zaten tok ve sağlıklı.", c.name) : null;
  if (e.cure) return c.st === e.cure ? null : tf("{0} üzerinde bir etkisi olmaz.", c.name);
  if (e.stg) return savas ? null : 'Kahveyi savaşta içir, etkisi çabuk geçiyor.';
  if (e.evrim) return !savas && SPECIES[c.sp].evrim?.esya === k ? null : tf("{0} üzerinde bir etkisi olmaz.", c.name);
  if (e.ogret) return savas ? 'Ders notu savaşta okunmaz.' : null;
  if (e.arac) return 'Scooter\'a G tuşuyla binilir.';
  if (e.olta) return 'Oltayı suya bakıp Space ile atarsın.';
  return 'Bu burada kullanılmaz.';
}
function esyaEtki(k, c) {
  const e = ESYA[k]; inv[k]--;
  if (e.can) { c.hp = Math.min(c.max, c.hp + e.can); return tf("{0} {1} yedi! (+{2} can)", c.name, e.ad, e.can); }
  c.st = null; return tf("{0} {1} içti ve kendine geldi!", c.name, e.ad);
}
function esyaMenu(c) {
  const l = cantaListe().filter((k) => !ESYA[k].yak && !ESYA[k].arac && !ESYA[k].olta);
  if (!l.length) return say(['Kullanılacak eşya yok. Kantine uğra!'], showTeam);
  choose(tf("{0} için", c.name), l.map((k) => ({ label: `${ESYA[k].ad} x${inv[k]}`, value: k })), (k) => {
    if (!k) return showTeam();
    const why = esyaKontrol(k, c, false);
    if (why) return say([why], () => esyaMenu(c));
    if (ESYA[k].evrim) { inv[k]--; return evrimBasla(c, SPECIES[c.sp].evrim.to, null, false); }
    if (ESYA[k].ogret) { inv[k]--; return ogret(c, ESYA[k].ogret, kaydet); }
    say([esyaEtki(k, c)], kaydet);
  }, { info: (k) => [esyaDesc(ESYA[k]), ''] });
}
const KANTIN = ['simit', 'tost', 'pilav', 'cay', 'ayran', 'nane', 'soda', 'kahve', 'kart', 'akakart', 'yonkart', 'router', 'scooter'];
function kantin(sel = 0) {
  choose(tf("KANTİN · {0} KK", inv.kk), KANTIN.map((k) => ({ label: `${ESYA[k].ad} · ${ESYA[k].fiyat} KK`, value: k })), (k) => {
    if (!k) { muzik('gece'); return say(['Kantinci Nermin|Yine bekleriz canım!'], kaydet, 'kantin'); }
    if (ESYA[k].arac && inv[k]) return say(['Kantinci Nermin|Bir scooter yeter canım, iki ayağın var.'], () => kantin(KANTIN.indexOf(k)), 'kantin');
    const e = ESYA[k], i = KANTIN.indexOf(k);
    if (inv.kk < e.fiyat) return say(['Kantinci Nermin|Paran yetmiyor canım. Biraz daha yaratık kovala, gel.'], () => kantin(i), 'kantin');
    inv.kk -= e.fiyat; inv[k] = (inv[k] || 0) + 1; efekt('para', .4);
    if (e.arac) return say(['Kantinci Nermin|Elektrikli scooter senin! G tuşuyla bin, in.'], () => kantin(i), 'kantin');
    kantin(i);
  }, { sel, info: (k) => [`${esyaDesc(ESYA[k])}`, tf("Çantada: {0} · Space al, X çık", inv[k] || 0)] });
}

// ---------- evrim ----------
let EV = null;
function evrimKontrol() { const c = team.find(canEvolve); if (c) evrimBasla(c, SPECIES[c.sp].evrim.to, evrimKontrol, true); }
function evrimBasla(c, to, cb, iptal) {
  mode = 'evrim'; EV = { c, from: c.sp, to, t: -1, cb, iptal, bitti: false };
  say([tf("Ne? {0} evrimleşiyor!", c.name)], () => (EV.t = 0));
}
function updEvrim(dt) {
  if (dlg) return updDialog(dt);
  if (EV.t < 0 || EV.bitti) return;
  EV.t += dt;
  if (EV.iptal && pressed('b')) { EV.bitti = true; EV.c.evIptal = EV.c.lvl; return say([tf("{0} evrimleşmedi.", EV.c.name)], evrimSon); }
  if (EV.t >= 4.2) { EV.bitti = true; const old = EV.c.name; evolve(EV.c, EV.to); yakalandi(EV.to); IST().evrim = (IST().evrim || 0) + 1; efekt('evrim'); say([tf("Tebrikler! {0}, {1} oldu!", old, EV.c.name)], evrimSon); }
}
function evrimSon() { const cb = EV.cb; EV = null; mode = 'world'; kaydet(); cb && cb(); }
const SIL = {};
function siluet(sp) {
  if (SIL[sp]) return SIL[sp];
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d');
  x.drawImage(MON[sp], 0, 0, 16, 16, 0, 0, 16, 16); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16);
  return (SIL[sp] = c);
}
function drawEvrim() {
  const t = EV.t, grd = g.createRadialGradient(SW / 2, 150, 10, SW / 2, 150, 320);
  grd.addColorStop(0, t > 0 && !EV.bitti ? '#6a5aa8' : '#3a3060'); grd.addColorStop(1, '#120e18');
  g.fillStyle = grd; g.fillRect(0, 0, SW, SH);
  const S = 160, x = SW / 2 - S / 2, y = 70;
  if (t <= 0 || EV.bitti) drawMon(EV.c.sp, x, y, S, false);
  else {
    const hz = 1.5 + t * t * 1.2, sp = Math.sin(t * hz * Math.PI) > 0 ? EV.from : EV.to;
    g.imageSmoothingEnabled = false; g.drawImage(siluet(sp), x, y, S, S);
    for (let i = 0; i < 10; i++) { const a = TIME * 2 + i * .63, r = 110 - (t * 30 + i * 11) % 100; g.fillStyle = '#fff8'; g.fillRect(SW / 2 + Math.cos(a) * r, 150 + Math.sin(a) * r, 4, 4); }
    if (t > 3.6) { g.fillStyle = `rgba(255,255,255,${clamp((t - 3.6) / .6, 0, 1)})`; g.fillRect(0, 0, SW, SH); }
    if (EV.iptal) text('X: durdur', SW - 16, SH - 28, '#bbb', 14, 'right');
  }
}

// ---------- kayıt ----------
const KAYIT = 'kampus2d-kayit';
// üç kayıt yuvası: kampus2d-kayit-1..3. Eski tek kayıt ilk boş yuvaya taşınır.
const yuvaAnahtar = (s) => `${KAYIT}-${s}`;
let SLOT = +localStorage.getItem('kampus2d-son') || 1;
{ const eski = localStorage.getItem(KAYIT); const bos = [1, 2, 3].find((s) => !localStorage.getItem(yuvaAnahtar(s))); if (eski && bos) { localStorage.setItem(yuvaAnahtar(bos), eski); localStorage.removeItem(KAYIT); if (!localStorage.getItem('kampus2d-son')) localStorage.setItem('kampus2d-son', bos); } }
let kayitT = 0, otoT = 0;
function kaydet() {
  if (mode === 'yukle' || mode === 'menu' || !SLOT) return;
  try {
    localStorage.setItem('kampus2d-son', SLOT);
    localStorage.setItem(yuvaAnahtar(SLOT), JSON.stringify({ v: 1, t: Date.now(), P: { x: P.x, y: P.y, dir: P.dir, skin: P.skin, look: P.look, ad: P.ad, starter: P.starter, imza: P.imza, gor: P.gor, yak: P.yak, mezun: P.mezun, gofret: P.gofret, ogr: P.ogr, amfGirdi: P.amfGirdi, ist: P.ist, basarim: P.basarim, ff: P.ff, final: P.final, dkGirdi: P.dkGirdi }, team, yurt, inv, npc: Object.fromEntries(npcs.map((n) => [n.id, { beaten: !!n.beaten, asama: n.asama || 0, quiz: !!n.quiz }])) }));
    kayitT = 1.5;
  } catch { /* depolama kapalıysa sessizce geç */ }
}
function kayitOku(s = SLOT) { try { const d = JSON.parse(localStorage.getItem(yuvaAnahtar(s))); return d?.v === 1 ? d : null; } catch { return null; } }
function yukle(d) {
  Object.assign(P, d.P);
  [P.x, P.y] = nearestFree(P.x, P.y); P.fx = P.x; P.fy = P.y; P.moving = false;
  team.push(...d.team.filter((c) => SPECIES[c.sp])); yurt.push(...(d.yurt || []).filter((c) => SPECIES[c.sp]));
  Object.assign(inv, d.inv);
  for (const n of npcs) { const s = d.npc?.[n.id]; if (!s) continue; n.beaten = s.beaten; n.asama = s.asama; n.quiz = s.quiz; }
  const r = NPC('rakip'); if (r?.asama) kaanYerlestir(r);
  if (!P.basarim) { const m = mode; mode = 'world'; basarimKontrol(true); mode = m; } // eski kayıt: kazanılmışları sessizce say
  if (P.gofret) NPC('gofret').gone = true;
  for (const c of [...team, ...yurt]) yakalandi(c.sp);
  takipSnap();
}
addEventListener('beforeunload', () => { if (mode === 'world' && !ed && !B && !FADE) kaydet(); });

// ---------- savaş ----------
// Mantık anında gerçek nesneler üzerinde çalışır; ekran B.v anlık görüntüsünden çizilir ve kuyruktaki
// fonksiyonlar (snap) mesajlarla aynı sırada güncellenir. Kuyruk: metin = mesaj, fonksiyon = anında çalışır.
let B = null;
function startWild() {
  const k = vahsiTur();
  beginTrans(() => battle([make(k, 2 + (Math.random() * 4 | 0))], null));
}
function beginTrans(cb) { mode = 'trans'; transT = 0; transCb = cb; }
// online: NPC savaşları iki kişiliktir; ikisi de onaylarsa başlar (host sorar, misafire davet gider)
let DAVET = null;
function davetIptal(m, opt) { DAVET = null; if (opt?.npc) opt.npc.fighting = false; mode = 'world'; muzik('gece'); toast(m + ' ' + tr('Savaş başlamadı.')); }
function battle(foes, trainer, opt = {}) {
  if (trainer && !opt.onay && ortakAcik()) {
    mode = 'world'; muzik('gece');
    return choose(tf("Bu savaş 2 kişilik! {0} de onaylarsa başlar.", ON.karsi.ad), [{ label: tf("Davet et ({0})", ON.karsi.ad), value: 1 }, { label: 'Vazgeç', value: 0 }], (v) => {
      if (!v) return davetIptal(tr('Vazgeçtin.'), opt);
      DAVET = { foes, trainer, opt, t: 0 }; gonder({ t: 'davet', trainer });
    }, { cancel: false });
  }
  mode = 'battle'; P.scooter = false;
  foes.forEach((c) => goruldu(c.sp));
  if (!opt.boss && !opt.efsane) muzik(trainer ? 'egitmen' : 'savas');
  [...foes, ...team].forEach(resetStg);
  const me = team.find((c) => c.hp > 0);
  B = { foes, trainer, enemy: foes[0], me, q: [], phase: 'q', sel: 0, shown: 0, eShow: foes[0].hp, mShow: me.hp, flashE: 0, flashM: 0, shake: 0, ball: 0, eGone: false };
  B.v = view(); B.opt = opt;
  if (opt.onay && ortakAcik()) { // iki kişilik NPC savaşı: misafirin yaratığı yanımızda, rakip iki yaratık çıkarır
    const al = JSON.parse(JSON.stringify(ON.karsi.lider)); resetStg(al);
    if (foes.length === 1) { const e2 = make(vahsiTur(), Math.max(2, foes[0].lvl - 1 + (Math.random() * 3 | 0))); foes.push(e2); resetStg(e2); goruldu(e2.sp); }
    Object.assign(B, { ortak: true, ally: al, allyLi: ON.karsi.li, enemy2: foes[1] || null, tur: 1, allyHamle: null, istendi: false });
  }
  msg(opt.giris || (trainer ? tf("{0} {1} yaratığını çıkardı!", trainer, foes[0].name) : tf("Yabani {0} çıktı!", foes[0].name)));
  if (B.ortak) { msg(trainer ? tf("{0} ikinci yaratığı da çıkardı: {1}!", trainer, B.enemy2.name) : tf("Bir de yabani {0} çıktı!", B.enemy2.name)); msg(tf("{0}: Hadi {1}!", ON.karsi.ad, B.ally.name)); }
  if (!trainer && foes[0].sp === 'tabla') msg(tf("{0}: Ulan hem pahalısın hem kötüsün!", P.ad));
  if (!trainer && foes[0].sp === 'wifi' && Math.random() < .5) msg(tf("{0}: İnternet yine çekmiyor... Yine çorba mı dağıtıyorlar?", P.ad));
  msg(tf("Hadi {0}!", me.name));
  if (!trainer && !opt.efsane && P.gofret && !P.ogr?.savas) { (P.ogr ||= {}).savas = 1; msg('Köpük: Hav! İlk savaşın! Önce SALDIR ile canını azalt.'); msg('Köpük: Canı kırmızıya düşünce ÇANTA > Öğrenci Kartı at, yakalarsın!'); }
}
const msg = (s) => B.q.push(s);
const view = () => ({ enemy: B.enemy, me: B.me, eHp: B.enemy.hp, mHp: B.me.hp, eMax: B.enemy.max, mMax: B.me.max, eSt: B.enemy.st, mSt: B.me.st });
function mkSnap() {
  const s = view();
  return () => { if (s.me !== B.v.me) B.mShow = s.mHp; if (s.enemy !== B.v.enemy) { B.eShow = s.eHp; B.eGone = false; } B.v = s; };
}
const snap = () => B.q.push(mkSnap());
const foe = (c) => B.foes.includes(c);
const who = (c) => (B?.ally === c ? tr('Arkadaşının') + ' ' : '') + (foe(c) ? (B.trainer ? ilgi(B.trainer) + ' ' : tr('Yabani') + ' ') : '') + tr(c.name);
const hit = (c) => B.q.push(() => { efekt('vur'); B.flashC = c; if (foe(c)) B.flashE = .5; else { B.flashM = .5; B.shake = .3; } });
const ses = (ad) => B.q.push(() => efekt(ad));

function canAct(A) {
  if (A.st === 'uyu') {
    if (--A.uyku > 0) { msg(tf("{0} mışıl mışıl uyuyor...", who(A))); return false; }
    A.st = null; snap(); msg(tf("{0} uyandı!", who(A)));
  }
  if (A.st === 'fel' && Math.random() < .25) { msg(tf("{0} felçli! Kıpırdayamadı.", who(A))); return false; }
  return true;
}
function giveSt(D, s, loud) {
  if (!canStatus(D, s)) {
    if (!loud) return;
    if (s === 'zeh' && D.sp === 'puding' && !D.st) return msg(tf("{0} zaten son kullanma tarihini geçmiş. Zehir işlemedi!", who(D)));
    return msg(D.st === s ? tf("{0} zaten {1}!", who(D), DURUM[s].ad) : 'Ama işe yaramadı!');
  }
  D.st = s; if (s === 'uyu') D.uyku = 2 + (Math.random() * 3 | 0);
  snap(); ses('durum'); msg(tf('{0} ' + DURUM[s].oldu, who(D)));
}
function stage(c, ch) {
  for (const [k, n] of Object.entries(ch)) {
    const old = c.stg[k]; c.stg[k] = clamp(old + n, -6, 6); if (old !== c.stg[k]) ses('buyu');
    msg(tf(c.stg[k] === old ? (n > 0 ? '{0} {1} daha fazla artamaz!' : '{0} {1} daha fazla düşemez!') : Math.abs(n) > 1 ? (n > 0 ? '{0} {1} çok arttı!' : '{0} {1} çok düştü!') : (n > 0 ? '{0} {1} arttı!' : '{0} {1} düştü!'), ilgi(who(c)), STAT_AD[k]));
  }
}
function doMove(A, D, k) {
  if (A.hp <= 0 || D.hp <= 0 || !canAct(A)) return;
  const mv = MOVES[k]; msg(tf("{0} {1} kullandı!", who(A), mv.ad));
  const selfOnly = mv.k === 'D' && !mv.o && !mv.st;
  if (!selfOnly && Math.random() * 100 >= (mv.acc ?? 100) * accMul(A.stg.acc)) { ses('kacir'); return msg('Ama ıskaladı!'); }
  if (mv.k !== 'D') {
    const { dmg, mult, crit } = damage(A, D, mv);
    D.hp = Math.max(0, D.hp - dmg); hit(D); snap();
    if (crit) { ses('guclu'); msg('Kritik vuruş!'); }
    if (mult > 1) msg('Çok etkili!'); else if (mult < 1) msg('Pek etkili değil...');
    if (mv.geri) { A.hp = Math.max(0, A.hp - Math.max(1, Math.floor(dmg * mv.geri))); hit(A); snap(); msg(tf("{0} geri tepmeyle hasar aldı!", who(A))); }
    if (D.hp > 0) {
      if (mv.st && Math.random() < mv.sp) giveSt(D, mv.st);
      if (mv.o && Math.random() < (mv.op ?? 1)) { if (mv.not) msg(mv.not); stage(D, mv.o); }
    }
    if (mv.ben && A.hp > 0) stage(A, mv.ben);
    return;
  }
  if (mv.not) msg(mv.not);
  if (mv.iyi) {
    if (A.hp >= A.max) msg('Ama canı zaten dolu!');
    else { A.hp = Math.min(A.max, A.hp + Math.floor(A.max * mv.iyi)); snap(); ses('iyiles'); msg(tf("{0} toparlandı!", who(A))); }
  }
  if (mv.st) giveSt(D, mv.st, true);
  if (mv.ben) stage(A, mv.ben);
  if (mv.o) stage(D, mv.o);
}
// rakip yapay zekâsı: etkili hasar hareketlerini sever, işe yaramayacak durum hareketlerinden kaçar
function aiMove(e, m) {
  const w = e.moves.map((k) => {
    const mv = MOVES[k];
    if (mv.k !== 'D') return mv.g * etki(mv.tip, m.tip) * (mv.tip === e.tip ? 1.5 : 1) / 40;
    if (mv.iyi) return e.hp < e.max / 2 ? 1.6 : 0.02;
    if (mv.st) return canStatus(m, mv.st) ? 1 : 0.02;
    if (mv.ben) return Object.entries(mv.ben).every(([s]) => e.stg[s] >= 4) ? 0.02 : 0.6;
    return Object.entries(mv.o).every(([s]) => m.stg[s] <= -4) ? 0.02 : 0.5;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return e.moves[i];
  return e.moves[0];
}
function turn(act) {
  if (B.ortak && act.t !== 'run' && B.ally?.hp > 0 && !B.allyHamle && !B.zamanAsimi) { B.bekleyen = act; B.phase = 'bekle'; B.beklT = 0; return; }
  B.zamanAsimi = false;
  B.phase = 'q';
  const e = B.enemy;
  if (act.t === 'run') {
    if (B.trainer) return msg(tf("{0} kaçmana izin vermiyor!", B.trainer));
    msg('Sessizce sıvıştın!'); return B.q.push(() => endBattle('run'));
  }
  if (act.t === 'switch') { resetStg(B.me); msg(tf("{0}, geri gel!", B.me.name)); B.me = act.c; snap(); msg(tf("Hadi {0}!", act.c.name)); }
  if (act.t === 'item') {
    const m = B.me, E = ESYA[act.k], why = esyaKontrol(act.k, m, true);
    if (why) return msg(why);
    if (E.stg) { inv[act.k]--; msg(tf("{0} {1} içti!", m.name, E.ad)); stage(m, E.stg); }
    else { const t = esyaEtki(act.k, m); snap(); msg(t); }
  }
  if (act.t === 'kart') {
    if (B.trainer) return msg('Başkasının yaratığına kart atılmaz, ayıp!');
    const E = ESYA[act.k];
    if (!(inv[act.k] > 0)) return msg(tf("{0} kalmadı!", E.ad));
    inv[act.k]--;
    const bonus = (e.st === 'uyu' ? 2 : e.st ? 1.5 : 1) * E.yak * (B.opt.efsane ? .3 : 1);
    const ok = Math.random() < Math.min(.95, (0.25 + 0.7 * (1 - e.hp / e.max)) * bonus), shakes = ok ? 3 : (Math.random() * 3 | 0);
    msg(tf("Fırlattın: {0}! (kalan: {1})", E.ad, inv[act.k])); ses('firlat'); B.q.push(() => (B.ball = 1));
    for (let i = 0; i < shakes; i++) { ses('sallan'); msg('... sallanıyor ...'); }
    if (ok) { ses('yakala'); msg(tf("Yakalandı! {0} artık senin!", e.name)); return B.q.push(() => katil(e)); }
    B.q.push(() => (B.ball = 0)); msg(tf("Hay aksi! {0} karttan kurtuldu!", e.name));
  }
  if (B.ortak) return ortakTur(act);
  const ek = aiMove(e, B.me);
  if (act.t === 'move') {
    const ms = effStat(B.me, 'spd'), es = effStat(e, 'spd');
    if (ms > es || (ms === es && Math.random() < .5)) { doMove(B.me, e, act.k); doMove(e, B.me, ek); }
    else { doMove(e, B.me, ek); doMove(B.me, e, act.k); }
  } else doMove(e, B.me, ek);
  if (B.opt.boss === 'css') cssBoz();
  endTurn();
}
function endTurn() {
  for (const c of [B.me, B.enemy]) if (c.hp > 0 && (c.st === 'yan' || c.st === 'zeh')) {
    c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(c.max / (c.st === 'yan' ? 16 : 8)))); hit(c); snap();
    msg(tf("{0} {1} hasar aldı!", who(c), DURUM[c.st].tur));
  }
  const e = B.enemy, m = B.me;
  if (!B.trainer && !B.opt.efsane && P.gofret && e.hp > 0 && e.hp <= e.max * .4 && !P.ogr?.kart && inv.kart > 0) { (P.ogr ||= {}).kart = 1; msg('Köpük: Şimdi! Canı azaldı. ÇANTA > Öğrenci Kartı!'); }
  if (e.hp <= 0) { ses('bayil'); if (m.sp === 'ff' && m.hp > 0) B.q.push(() => sarsinti(1.4, 'ff')); else if (!B.foes.some((c) => c.hp > 0)) B.q.push(() => sarsinti(.45, 'normal')); msg(tf("{0} bayıldı!", who(e))); B.q.push(() => (B.eGone = true)); if (m.hp > 0) gainXp(m, e); }
  if (m.hp <= 0) msg(tf("{0} bayıldı!", m.name));
  const nextFoe = B.foes.find((c) => c.hp > 0);
  if (!team.some((c) => c.hp > 0)) { msg('Takımında ayakta kimse kalmadı...'); msg('Gözlerin karardı...'); return B.q.push(() => endBattle('lose')); }
  if (!nextFoe) {
    const kk = B.trainer ? (B.opt.kk ?? 120) : e.lvl * 8; inv.kk += kk; ses('para');
    msg(B.trainer ? tf("{0} sana {1} KK verdi.", B.trainer, kk) : tf("Yerde {0} KK buldun!", kk));
    return B.q.push(() => endBattle('win'));
  }
  if (e.hp <= 0) B.q.push(() => { B.enemy = nextFoe; B.q.unshift(mkSnap(), tf("{0} {1} yaratığını çıkardı!", B.trainer, nextFoe.name)); });
  if (m.hp <= 0) B.q.push(pickFaint);
}
function pickFaint() {
  const alive = team.filter((c) => c.hp > 0), go = (c) => { B.me = c; B.q.unshift(mkSnap(), tf("Hadi {0}!", c.name)); };
  if (alive.length === 1) return go(alive[0]);
  choose('Kimi gönderiyorsun?', alive.map((c) => ({ label: teamLabel(c), value: c })), go, { cancel: false });
}
function gainXp(m, e) {
  const xp = e.lvl * 14 + (B.trainer ? 20 : 0), from = m.lvl;
  msg(tf("{0} {1} TP kazandı!", m.name, xp));
  let l = m.lvl, x = m.xp + xp;
  while (x >= xpNext(l)) { x -= xpNext(l); l++; }
  m.xp = x;
  for (let L = from + 1; L <= l; L++) {
    levelUp(m, L); snap(); ses('seviye'); msg(tf("{0} seviye {1} oldu!", m.name, L));
    for (const k of newMoves(m.sp, L)) learn(m, k);
  }
}
// dört hareket sınırı: doluysa birini unutturmak için sor
function learn(c, k) {
  if (c.moves.includes(k)) return;
  const mv = MOVES[k];
  if (c.moves.length < 4) { c.moves.push(k); return msg(tf("{0} {1} öğrendi!", c.name, mv.ad)); }
  msg(tf("{0}, {1} öğrenmek istiyor!", c.name, mv.ad)); msg('Ama zaten dört hareket biliyor. Birini unutsun mu?');
  B.q.push(() => choose(tf("{0} yerine hangisi?", mv.ad), [...c.moves.map((m) => ({ label: MOVES[m].ad, value: m })), { label: tf("{0} öğrenmesin", mv.ad), value: '-' }], (v) => {
    if (v === '-') return B.q.unshift(tf("{0} {1} öğrenmedi.", c.name, mv.ad));
    c.moves[c.moves.indexOf(v)] = k;
    B.q.unshift('1, 2 ve... Hop!', tf("{0} {1} hareketini unuttu...", c.name, MOVES[v].ad), tf("...ve {0} öğrendi!", mv.ad));
  }, { cancel: false, info: (v) => moveInfo(v === '-' ? k : v) }));
}
// yakalanan yaratık: takım doluysa biri yurda gider
function katil(e) {
  resetStg(e); yakalandi(e.sp); if (B.opt.efsane) P.mezun = true;
  IST().yakala = (IST().yakala || 0) + 1; if (B.opt.olta) IST().oltaYak = (IST().oltaYak || 0) + 1;
  if (team.length < 6) { team.push(e); return B.q.unshift(tf("{0} takımına katıldı!", e.name), () => endBattle('catch')); }
  B.q.unshift('Takımın dolu (en fazla 6). Biri yurda gidecek.', () => choose('Kim yurda gitsin?', [...team, e].map((c) => ({ label: teamLabel(c) + (c === e ? ' (yeni)' : ''), value: c })), (c) => {
    if (c !== e) { team.splice(team.indexOf(c), 1); team.push(e); }
    yurt.push(c);
    B.q.unshift(tf("{0} yurda gönderildi. Takım menüsünden (T) geri alabilirsin.", c.name), () => endBattle('catch'));
  }, { cancel: false }));
}
function endBattle(res) {
  if (B?.ortak) gonder({ t: 'savas_bitti', c: B.ally, li: B.allyLi, sonuc: res });
  const opt = B.opt || {}; B = null; mode = 'world'; cssSifirla(); muzik('gece');
  if (res === 'lose') {
    efekt('kaybet');
    team.forEach(iyiles);
    const c = NPC('cayci'), [x, y] = nearestFree(c.x, c.y + 1);
    P.x = P.fx = x; P.y = P.fy = y; P.dir = 'up'; P.moving = false; takipSnap();
    if (opt.npc) opt.npc.fighting = false;
    const kayip = Math.floor(inv.kk / 4); inv.kk -= kayip;
    return say(['Çaycı Hüsnü|Evlat! Kendine gel, al şu çayı iç...', tf("Takımın iyileşti. Çay parası olarak {0} KK bıraktın.", kayip), ...(P.gofret ? ['Köpük|Üzülme. Otlarda biraz güçlen, tip avantajına bak, sonra tekrar deneriz.'] : [])], kaydet, 'cayci');
  }
  if (res === 'win') IST().galip = (IST().galip || 0) + 1;
  const sonra = () => { basarimKontrol(); kaydet(); evrimKontrol(); };
  if (res === 'win' && opt.kazan) opt.kazan(sonra);
  else if (res === 'win' && opt.efsane) say(['Mezun bir anda buharlaştı...', 'Belki başka bir gece, aynı duvarın tepesinde yine görünür.'], sonra);
  else if (res === 'catch' && P.gofret && !P.ogr?.yakala) { (P.ogr ||= {}).yakala = 1; say(['Köpük|İşte bu! İlk yakalaman!', 'Köpük|T ile takımına bakabilirsin. En öndeki savaşa ilk girer.', 'Köpük|Şimdi kavşaktaki Efe\'ye gidebiliriz. Ama önce biraz güçlenmek fena olmaz.'], sonra); }
  else { if (opt.npc && res === 'run') opt.npc.fighting = false; sonra(); }
}
const note = (s) => { B.phase = 'q'; msg(s); };
const BMENU = [
  () => { B.phase = 'moves'; B.sel = 0; },
  () => choose('TAKIM', team.map((c) => ({ label: teamLabel(c), value: c })), (c) => {
    if (!c) return;
    if (c === B.me) return note(tf("{0} zaten savaşıyor!", c.name));
    if (c.hp <= 0) return note(tf("{0} baygın, savaşamaz.", c.name));
    turn({ t: 'switch', c });
  }),
  () => {
    const l = cantaListe().filter((k) => !ESYA[k].evrim && !ESYA[k].ogret && !ESYA[k].arac && !ESYA[k].olta);
    if (!l.length) return note('Çanta boş! Kantine uğramak lazım.');
    choose('ÇANTA', l.map((k) => ({ label: `${ESYA[k].ad} x${inv[k]}`, value: k })), (k) => k && turn({ t: ESYA[k].yak ? 'kart' : 'item', k }), { info: (k) => [esyaDesc(ESYA[k]), ''] });
  },
  () => turn({ t: 'run' }),
];
function updBattle(dt) {
  B.eShow = approach(B.eShow, B.v.eHp, B.v.eMax * 1.2 * dt);
  B.mShow = approach(B.mShow, B.v.mHp, B.v.mMax * 1.2 * dt);
  B.flashE = Math.max(0, B.flashE - dt); B.flashM = Math.max(0, B.flashM - dt); B.shake = Math.max(0, B.shake - dt);
  if (ch) return updChoice();
  while (B && B.q.length && typeof B.q[0] === 'function') { B.q.shift()(); if (ch) return; }
  if (!B) return;
  if (B.q.length) {
    if (typeof B.q[0] === 'string') B.q[0] = tr(B.q[0]);
    const t = B.q[0]; B.shown = Math.min(t.length, B.shown + dt * 60 * HIZ());
    if (pressed('a') || pressed('b')) { if (B.shown < t.length) B.shown = t.length; else { B.q.shift(); B.shown = 0; } }
    return;
  }
  if (B.phase === 'q') { B.phase = 'menu'; B.sel = 0; }
  if (B.ortak && B.ally?.hp > 0 && !B.istendi && (B.phase === 'menu' || B.phase === 'moves')) { B.istendi = true; gonder({ t: 'hamle_iste', tur: B.tur, li: B.allyLi, moves: B.ally.moves, hedef: B.enemy?.hp > 0 && B.enemy2?.hp > 0 ? [B.enemy.name, B.enemy2.name] : null }); }
  if (B.phase === 'bekle') {
    B.beklT += dt;
    if (B.allyHamle || B.beklT > 30 || !ON.bagli) { if (!B.allyHamle) B.zamanAsimi = true; const a = B.bekleyen; B.bekleyen = null; return turn(a); }
    return;
  }
  const nav = (n) => {
    if (pressed('left') || pressed('right')) B.sel ^= 1;
    if (pressed('up') || pressed('down')) B.sel ^= 2;
    if (B.sel >= n) B.sel = n - 1;
  };
  if (B.phase === 'menu') {
    nav(4);
    if (pressed('a')) BMENU[B.sel]();
  } else if (B.phase === 'moves') {
    nav(B.me.moves.length);
    if (pressed('b')) { B.phase = 'menu'; B.sel = 0; }
    else if (pressed('a')) {
      const k = B.me.moves[B.sel];
      if (B.ortak && hedefGerek(k) && B.enemy?.hp > 0 && B.enemy2?.hp > 0) { B.phase = 'hedef'; B.hk = k; B.hsel = B.hsel || 0; efekt('sec', .3); }
      else turn({ t: 'move', k });
    }
  } else if (B.phase === 'hedef') { // iki kişilik: hangi rakibe
    if (['left', 'right', 'up', 'down'].some(pressed)) { B.hsel = 1 - B.hsel; efekt('sec', .3); }
    if (pressed('b')) B.phase = 'moves';
    else if (pressed('a')) turn({ t: 'move', k: B.hk, hedef: B.hsel ? 'enemy2' : 'enemy' });
  }
}

// ---------- çizim yardımcıları ----------
function box(x, y, w, h) {
  g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = PAPER; g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.strokeStyle = '#c9a46a'; g.lineWidth = 2; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
}
function text(s, x, y, col = INK, size = 18, align = 'left') {
  s = tr(s);
  if (BOZ.renk || BOZ.harf || BOZ.boyut) [s, col, size] = bozMetin(s, col, size);
  g.letterSpacing = BOZ.aralik ? '5px' : '0px';
  g.font = FONT(size); g.fillStyle = col; g.textBaseline = 'top'; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left'; }
function wrap(s, w, size = 18) { s = tr(s); g.font = FONT(size); const out = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } out.push(line); return out; }
function reveal(s, shown, x, y, w) { let left = Math.floor(shown); wrap(s, w).slice(0, 3).forEach((l, i) => { if (left <= 0) return; text(l.slice(0, left), x, y + i * 26); left -= l.length + 1; }); }
function msgBox(speaker, s, shown, face) {
  const y0 = SH - 118; box(0, y0, SW, 118);
  let tx = 24;
  const sk = face === 'oyuncu' ? P.skin : sheets[NPC_SKIN[face]] ? NPC_SKIN[face] : sheets[face] ? face : null;
  if (sk && faces[sk]) { g.fillStyle = INK; g.fillRect(16, y0 + 16, 84, 84); g.drawImage(faces[sk], 18, y0 + 18, 80, 80); tx = 116; }
  if (speaker) { g.font = FONT(18); const w = g.measureText(speaker).width + 32; box(12, y0 - 36, w, 40); text(speaker, 28, y0 - 25, RED); }
  reveal(s, shown, tx, y0 + 20, SW - tx - 24);
  if (shown >= s.length && (TIME * 3 | 0) % 2) text('▼', SW - 36, y0 + 88, INK, 16);
}
function typeTag(tip, x, y, col = TYPE_COL[tip]) { g.font = FONT(12); const w = g.measureText(tip).width + 10; g.fillStyle = col; g.fillRect(x, y, w, 18); text(tip, x + 5, y + 3, '#fff', 12); return w; }
function stTag(st, x, y) { if (st) typeTag(DURUM[st].ad, x, y, DURUM[st].renk); }
function hpBar(x, y, w, v, max) {
  const f = clamp(v / max, 0, 1);
  g.fillStyle = INK; g.fillRect(x - 2, y - 2, w + 4, 14); g.fillStyle = '#ddd'; g.fillRect(x, y, w, 10);
  g.fillStyle = f > .5 ? '#3cb043' : f > .2 ? '#e8b730' : '#d9412b'; g.fillRect(x, y, Math.ceil(w * f), 10);
  text('CAN', x - 40, y - 3, RED, 12);
}
function drawChar(sk, x, y, dir, frame, scale = Z) {
  const s = sheets[sk]; if (!s) return;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 8 * scale, y + 15 * scale, 5 * scale, 2 * scale, 0, 0, 7); g.fill();
  g.drawImage(s, DCOL[dir] * 16, frame * 16, 16, 16, x, y, 16 * scale, 16 * scale);
}
// Ninja Adventure hayvanları: 2 kare, yan görünüş (sağa bakar); sola giderken aynalanır
function drawKopek(x, y, yon, frame) {
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + TP / 2, y + TP - 3, 10, 4, 0, 0, 7); g.fill();
  g.save(); if (yon < 0) { g.translate(x + TP, 0); g.scale(-1, 1); x = 0; }
  g.drawImage(sheets.Gofret, frame * 16, 0, 16, 16, x, y - 2, TP, TP); g.restore();
}
function drawMon(sp, x, y, size, back) {
  if (!SPECIES[sp]?.karart) return g.drawImage(MON[sp], back ? 16 : 0, 0, 16, 16, x, y, size, size);
  const mx = x + size / 2, my = y + size * .55, r = size * (.95 + Math.sin(TIME * 3) * .08);
  const gr = g.createRadialGradient(mx, my, size * .1, mx, my, r); gr.addColorStop(0, 'rgba(10,0,16,.85)'); gr.addColorStop(.55, 'rgba(40,0,30,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(mx - r, my - r, r * 2, r * 2);
  for (let k = 0; k < 7; k++) { const a = TIME * .7 + k * .9, yy = my - ((TIME * 30 + k * 23) % (size * .9)); g.fillStyle = `rgba(${k % 3 ? 20 : 90},0,${k % 3 ? 30 : 20},${.5 - ((TIME * 30 + k * 23) % (size * .9)) / (size * 1.8)})`; g.beginPath(); g.arc(mx + Math.sin(a * 2) * size * .4, yy, size * (.06 + (k % 3) * .02), 0, 7); g.fill(); }
  g.save(); g.shadowColor = 'rgba(150,0,30,.8)'; g.shadowBlur = 8 + Math.sin(TIME * 5) * 4;
  g.drawImage(MON[sp], back ? 16 : 0, 0, 16, 16, x + (Math.random() < .03 ? (Math.random() - .5) * 6 : 0), y, size, size); g.restore();
}
// dünyada FF yanında yürürken: yere yayılan kara aura, dışa doğru genişleyen karanlık halkalar, yükselen duman
function karaAura(x, y) {
  const r = 86 + Math.sin(TIME * 2.4) * 10;
  let gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, 'rgba(4,0,8,.82)'); gr.addColorStop(.55, 'rgba(22,0,20,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + 8, r * 1.25, r * .8, 0, 0, 7); g.fill();
  for (let k = 0; k < 3; k++) { const f = ((TIME * .55 + k / 3) % 1), rr = 18 + f * 120; g.strokeStyle = `rgba(16,0,20,${(1 - f) * .6})`; g.lineWidth = 9 * (1 - f) + 1; g.beginPath(); g.ellipse(x, y + 8, rr * 1.2, rr * .7, 0, 0, 7); g.stroke(); }
}
function karaDuman(x, y) {
  for (let k = 0; k < 9; k++) { const f = (TIME * .8 + k / 9) % 1, sx = x + Math.sin(TIME * 2 + k * 1.7) * 14, sy = y - f * 46; g.fillStyle = k % 4 ? `rgba(14,0,20,${(1 - f) * .6})` : `rgba(160,10,30,${(1 - f) * .5})`; g.fillRect(sx - 3 + f * 2, sy, 5 - f * 3, 5 - f * 3); }
}

// ---------- dünya çizimi ----------
let cam = [0, 0];
function drawWorld() {
  const t = P.moving ? P.t : 0, ppx = lerp(P.fx, P.x, t) * TP, ppy = lerp(P.fy, P.y, t) * TP;
  const [yu, ya] = icerde() ? [HD * TP, H * TP - SH] : [0, HD * TP - SH];
  const kam = INTRO?.kam, cx = kam ? Math.round(clamp(kam[0], 0, W * TP - SW)) : gez ? Math.round(gez.x) : Math.round(clamp(ppx - SW / 2 + TP / 2, 0, W * TP - SW)), cy = kam ? Math.round(clamp(kam[1], 0, H * TP - SH)) : gez ? Math.round(gez.y) : Math.round(clamp(ppy - SH / 2 + TP / 2, yu, ya));
  cam = [cx, cy];
  const CPX = CHUNK * TP;
  for (let ky = Math.floor(cy / CPX); ky <= Math.floor((cy + SH) / CPX); ky++)
    for (let kx = Math.floor(cx / CPX); kx <= Math.floor((cx + SW) / CPX); kx++)
      g.drawImage(chunk(kx, ky), kx * CPX - cx, ky * CPX - cy, CPX, CPX);
  // karakterler
  const ents = npcs.filter((n) => !n.gone).map((n) => ({ y: n.y * TP, d: () => (n.hayvan ? drawKopek(n.x * TP - cx, n.y * TP - cy, -1, ((TIME * 2) | 0) % 2) : drawChar(n.skin, n.x * TP - cx, n.y * TP - cy - 6, n.dir, 0)) }));
  const frame = P.moving ? ((P.step % 2) * 2 + (P.t > .5 ? 1 : 0)) % 4 : 0;
  const L = lider();
  if (L && !gez && !(F.x === P.x && F.y === P.y)) {
    const fx = lerp(F.fx, F.x, t) * TP, fy = lerp(F.fy, F.y, t) * TP;
    if (SPECIES[L.sp]?.karart) ents.push({ y: -1e9, d: () => karaAura(fx - cx + TP / 2, fy - cy + TP / 2) });
    ents.push({ y: fy, d: () => {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(fx - cx + TP / 2, fy - cy + TP - 3, 10, 4, 0, 0, 7); g.fill();
      if (SPECIES[L.sp]?.karart) { g.save(); g.shadowColor = 'rgba(120,0,30,.7)'; g.shadowBlur = 4 + Math.sin(TIME * 5) * 2; }
      g.drawImage(MON[L.sp], DCOL[F.dir] * 16, (P.moving ? frame : ((TIME * 3) | 0) % 2) * 16, 16, 16, fx - cx, fy - cy - 4 - (P.moving ? 0 : Math.abs(Math.sin(TIME * 3)) * 2), TP, TP);
      if (SPECIES[L.sp]?.karart) { g.restore(); karaDuman(fx - cx + TP / 2, fy - cy + 6); }
    } });
  }
  if (P.gofret && !gez && !misafirMi() && !(D.x === P.x && D.y === P.y) && !(D.x === F.x && D.y === F.y)) {
    const dx = lerp(D.fx, D.x, t) * TP, dy = lerp(D.fy, D.y, t) * TP;
    ents.push({ y: dy, d: () => drawKopek(dx - cx, dy - cy, D.yon, P.moving ? P.step % 2 : ((TIME * 2) | 0) % 2) });
  }
  for (const f of FISKIYE) drawFiskiye(f, cx, cy);
  { // kafenin neon tabelası
    const k = KAFE_KAPI; if (k) { const x = k.x * TP - cx + TP / 2, y = (k.y - 1) * TP - cy - 6;
      if (x > -100 && x < SW + 100 && y > -60 && y < SH + 60) {
        const yan = (TIME * 7 | 0) % 23 ? 1 : .35; g.fillStyle = '#151418'; g.fillRect(x - 46, y - 16, 92, 26); g.strokeStyle = '#3a3640'; g.lineWidth = 2; g.strokeRect(x - 46, y - 16, 92, 26);
        g.save(); g.shadowColor = '#ffb347'; g.shadowBlur = 12 * yan; g.globalAlpha = .55 + .45 * yan; text('☕ KAFE', x, y - 12, '#ffcf7a', 17, 'center'); g.restore();
      } }
  }
  onlineCiz(ents, cx, cy, sonDt);
  if (INTRO && !INTRO.park) ents.push({ y: NIZAMIYE.mid * TP, d: () => drawSurenAraba(cx, cy) });
  if (!P.gizli) ents.push({ y: ppy, d: () => {
    if (P.scooter) { const sx = ppx - cx, sy = ppy - cy; g.fillStyle = '#22182a'; g.fillRect(sx + 4, sy + 26, 24, 4); g.fillStyle = '#2b9fd6'; g.fillRect(sx + 6, sy + 24, 20, 3); g.fillStyle = '#22182a'; g.fillRect(sx + 3, sy + 28, 6, 4); g.fillRect(sx + 23, sy + 28, 6, 4); g.fillRect(sx + (P.dir === 'left' ? 5 : 25), sy + 8, 2, 18); }
    if (P.hop && P.moving) { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(ppx - cx + TP / 2, ppy - cy + TP - 4, 10, 4, 0, 0, 7); g.fill(); }
    drawChar(P.skin, ppx - cx, ppy - cy - 6 - (P.hop && P.moving ? Math.sin(P.t * Math.PI) * 18 : 0), P.dir, frame);
    const gx = Math.round(ppx / TP), gy = Math.round(ppy / TP);
    if (inside(gx, gy) && ter[idx(gx, gy)] === T.UZUN) g.drawImage(TALL, 0, 9, 16, 7, ppx - cx, ppy - cy + 18, TP, 14);
  } });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.d());
  drawGate(cx, cy);
  // gece + ışık kaynakları
  if (ed || (gez && mode !== 'menu')) { g.fillStyle = 'rgba(30,20,70,.22)'; g.fillRect(0, 0, SW, SH); } else if (icerde() && hangiIc() === IC.dk) drawDK(cx, cy, ppx, ppy); else if (AYAR.gece) drawGece(cx, cy, ppx, ppy);
  // bina adları
  for (const b of BINALAR) {
    if (!b.etiket) continue;
    const [tx, ty] = toTile(b.cx, b.cz), sx = tx * TP - cx + TP / 2, sy = ty * TP - cy;
    if (sx < -100 || sy < -40 || sx > SW + 100 || sy > SH + 40) continue;
    g.font = FONT(14); const w = g.measureText(b.etiket).width + 14;
    g.fillStyle = 'rgba(34,24,42,.8)'; g.fillRect(sx - w / 2, sy - 2, w, 22); text(b.etiket, sx, sy + 2, '#ffd98a', 14, 'center');
  }
  if (bubble) { const bx = bubble.x * TP - cx + 4, by = bubble.y * TP - cy - 40; box(bx, by, 28, 32); text('!', bx + 14, by + 6, '#d9412b', 20, 'center'); }
  // köşe yazısı
  const here = whereAmI();
  if (here && !ed && mode !== 'menu') { g.font = FONT(14); const w = g.measureText(here).width + 20; g.fillStyle = 'rgba(34,24,42,.75)'; g.fillRect(8, 8, w, 26); text(here, 18, 13, '#f4ecd8', 14); }
  if (gez && !ed && mode !== 'menu') {
    g.fillStyle = '#ffd98a'; g.fillRect(SW / 2 - 10, SH / 2 - 1, 20, 2); g.fillRect(SW / 2 - 1, SH / 2 - 10, 2, 20);
    g.fillStyle = 'rgba(34,24,42,.8)'; g.fillRect(0, SH - 28, SW, 28);
    text('GEZME · Oklar: kaydır · Shift: hızlı · Space: buraya ışınlan · G/X: çık', SW / 2, SH - 22, '#ffd98a', 13, 'center');
  }
}
// SFL fıskiyesi: taş kenarlı yuvarlak havuz + iki yanda hilal havuzlar, ortada fışkıran su
function drawFiskiye(f, cx, cy) {
  const X = (f.x + .5) * TP - cx, Y = (f.y + .5) * TP - cy, r = f.R * TP;
  if (X < -r * 2 || X > SW + r * 2 || Y < -r * 2 || Y > SH + r * 2) return;
  const halka = (a0, a1) => { g.beginPath(); g.arc(X, Y, r + TP * 2.2, a0, a1); g.arc(X, Y, r + TP * .5, a1, a0, true); g.closePath(); };
  const D2 = Math.PI / 180;
  for (const [a0, a1] of [[-62 * D2, 22 * D2], [158 * D2, 242 * D2]]) {
    halka(a0, a1); g.fillStyle = '#c9c3b6'; g.fill();
    g.save(); g.beginPath(); g.arc(X, Y, r + TP * 1.95, a0 + .03, a1 - .03); g.arc(X, Y, r + TP * .75, a1 - .03, a0 + .03, true); g.closePath();
    g.fillStyle = '#3f8fc4'; g.fill(); g.clip(); for (let k = 0; k < 8; k++) { const a = a0 + (a1 - a0) * ((k / 8 + TIME * .03) % 1); g.fillStyle = 'rgba(200,235,255,.35)'; g.fillRect(X + Math.cos(a) * (r + TP * 1.35) - 6, Y + Math.sin(a) * (r + TP * 1.35), 12, 2); } g.restore();
  }
  const rr = TP * 2.9;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(X + 3, Y + 5, rr, 0, 7); g.fill();
  g.fillStyle = '#d6d0c2'; g.beginPath(); g.arc(X, Y, rr, 0, 7); g.fill();
  g.fillStyle = '#a8a294'; g.beginPath(); g.arc(X, Y, rr - 4, 0, 7); g.fill();
  g.fillStyle = '#3f8fc4'; g.beginPath(); g.arc(X, Y, rr - 9, 0, 7); g.fill();
  g.fillStyle = '#5fa8d8'; g.beginPath(); g.arc(X - 6, Y - 6, rr - 22, 0, 7); g.fill();
  for (let k = 0; k < 3; k++) { const a = (TIME * .6 + k / 3) % 1; g.strokeStyle = `rgba(220,245,255,${.6 * (1 - a)})`; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, 8 + a * (rr - 16), 0, 7); g.stroke(); }
  g.fillStyle = '#e9e6df'; g.beginPath(); g.arc(X, Y, 9, 0, 7); g.fill();
  for (let k = 0; k < 14; k++) { const a = (TIME * 1.1 + k / 14) % 1, an = k * 2.4, fx = X + Math.cos(an) * a * 26, fy = Y - 6 - Math.sin(a * Math.PI) * 34 + Math.sin(an) * a * 10; g.fillStyle = `rgba(225,246,255,${1 - a * .8})`; g.fillRect(fx - 1, fy - 1, 3, 3); }
  g.fillStyle = 'rgba(235,250,255,.85)'; g.fillRect(X - 2, Y - 34, 4, 28);
}
// nizamiye: iki tuğla kule, üstte beyaz saçak (altından geçilir), kulenin üstünde büyük tabela, güvenlik kulübesi
function drawGate(cx, cy) {
  const N = NIZAMIYE, x = N.x * TP - cx, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  if (x < -400 || x > SW + 400) return;
  const yT = N.top * TP - cy, yB = (N.bot + 1) * TP - cy;
  const tower = (ty) => { // ty: kulenin alt karosunun üstü
    R('rgba(0,0,0,.3)', x + 4, ty + TP - 4, TP, 8);
    R('#2b1d24', x - 2, ty - TP - 2, TP + 4, TP * 2 + 4); R('#a5432f', x, ty - TP, TP, TP * 2);
    for (let k = 0; k < 8; k++) R('#8a3626', x, ty - TP + k * 8 + 6, TP, 2);
    R('#f1ede4', x - 4, ty - TP - 8, TP + 8, 10); R('#2b1d24', x - 4, ty - TP - 8, TP + 8, 2);
    R('#ffe08a', x + TP / 2 - 4, ty - TP - 16, 8, 8);
  };
  tower(yT - TP);           // üst kule (yolun kuzeyi)
  tower(yB + TP);           // alt kule (yolun güneyi)
  // saçak: iki kule arası, yolun üstünde; altından geçerken saydamlaşır
  const under = Math.abs(lerp(P.fx, P.x, P.moving ? P.t : 0) - N.x) < 1.5;
  g.save(); g.globalAlpha = under ? 0.25 : 0.6;
  R('rgba(0,0,0,.25)', x + 6, yT - 4, TP - 4, yB - yT + 4);
  R('#2b1d24', x - 2, yT - TP / 2 - 2, TP + 4, yB - yT + TP / 2);
  R('#efe9dc', x, yT - TP / 2, TP, yB - yT + TP / 2 - 4);
  for (let y = yT - TP / 2 + 8; y < yB - 8; y += 10) R('#d8d0bf', x, y, TP, 2);
  R('#c2603b', x, yT - TP / 2, 4, yB - yT + TP / 2 - 4); R('#c2603b', x + TP - 4, yT - TP / 2, 4, yB - yT + TP / 2 - 4);
  g.restore();
  // bariyer kolları: çıkış şeridi (kuzey yarı) kapalı, giriş şeridindeki kırık kol yerde
  const yM = N.mid * TP - cy, ax = x + TP + 6;
  R('#2b1d24', ax - 1, yT - 2, 8, yM - yT + 4); for (let y = yT; y < yM; y += 12) { R('#d33', ax, y, 6, 6); R('#fff', ax, y + 6, 6, 6); }
  R('#333', ax - 4, yM - 6, 14, 12);
  g.save(); g.translate(ax + 10, yM + 30); g.rotate(0.9); for (let k = 0; k < 5; k++) { R(k % 2 ? '#fff' : '#d33', k * 10, 0, 10, 5); } g.restore();
  R('#333', ax - 4, yB - 12, 14, 12); R('#d33', ax, yB - 22, 6, 10);
  // tabela: üst kulenin üstünde, kameraya dönük
  const sx = x + TP / 2, sy = yT - TP * 3 - 34;
  R('#555', sx - 70, sy + 30, 4, 34); R('#555', sx + 66, sy + 30, 4, 34);
  g.font = FONT(18); const w = g.measureText('IŞIK ÜNİVERSİTESİ').width + 30;
  R('#2b1d24', sx - w / 2 - 3, sy - 3, w + 6, 42); R('#fbf6ea', sx - w / 2, sy, w, 36); R(RED, sx - w / 2, sy + 30, w, 6);
  text('IŞIK ÜNİVERSİTESİ', sx, sy + 7, RED, 18, 'center');
  // siyah Tesla (yolun ortasına enine park; arkaya dönüş yok) + trafik dubaları
  const [qx, qy] = N.arac; if (!INTRO || INTRO.park) {
  const tx0 = qx * TP - cx, ty0 = qy * TP - cy, cw = TP * 2, chh = TP * 4;
  R('rgba(0,0,0,.35)', tx0 + 6, ty0 + 8, cw, chh);
  R('#0c0c10', tx0 + 2, ty0, cw - 4, chh); R('#0c0c10', tx0, ty0 + 6, cw, chh - 12);
  R('#1d1e25', tx0 + 4, ty0 + 4, cw - 8, chh - 8);
  R('#2c3550', tx0 + 8, ty0 + 30, cw - 16, chh - 56); R('#41507a', tx0 + 10, ty0 + 32, 8, chh - 60); // cam tavan
  R('#0c0c10', tx0 + 8, ty0 + chh / 2 - 2, cw - 16, 3);
  R('#e9eef7', tx0 + 6, ty0 + 2, cw - 12, 2);                       // ön far şeridi (kuzey)
  R('#b3121c', tx0 + 6, ty0 + chh - 4, cw - 12, 3);                   // arka stop şeridi
  R('#0c0c10', tx0 - 4, ty0 + 30, 5, 8); R('#0c0c10', tx0 + cw - 1, ty0 + 30, 5, 8); // aynalar
  }
  for (let y = N.top - 14; y <= N.bot + 14; y++) if (inside(qx, y) && deko[idx(qx, y)] >= 9 && deko[idx(qx, y)] <= 10) {
    const ox = qx * TP - cx + TP / 2, oy = y * TP - cy;
    R('rgba(0,0,0,.3)', ox - 8, oy + TP - 8, 18, 6); R('#222', ox - 10, oy + TP - 10, 20, 4);
    R('#ff7a1a', ox - 7, oy + 8, 14, TP - 18); R('#ff7a1a', ox - 4, oy + 2, 8, 8); R('#fff', ox - 6, oy + 14, 12, 4);
  }
  // güvenlik kulübesi
  const [kx, ky] = N.kulube, bx = kx * TP - cx, by = ky * TP - cy;
  R('rgba(0,0,0,.25)', bx + 6, by + TP * 2 - 6, TP * 2, 10);
  R('#2b1d24', bx - 2, by - 2, TP * 2 + 4, TP * 2 + 4);
  R('#c2603b', bx, by, TP * 2, TP * 0.8); for (let k = 0; k < 4; k++) R('#9a4a2c', bx, by + 5 + k * 6, TP * 2, 1);
  R('#f3efe6', bx, by + TP * 0.8, TP * 2, TP * 1.2);
  R('#36506e', bx + 6, by + TP * 0.8 + 6, TP - 4, 16); R('#7fa8d6', bx + 9, by + TP * 0.8 + 9, 8, 4);
  R('#6b4226', bx + TP + 10, by + TP * 0.8 + 6, 16, TP * 1.2 - 6);
  text('GÜVENLİK', bx + TP, by + TP * 0.8 - 14, '#fbf6ea', 10, 'center');
}
function whereAmI() {
  let best = null, bd = 30, [qx, qy] = gez ? [(gez.x + SW / 2) / TP, (gez.y + SH / 2) / TP] : [P.x, P.y];
  if (qy >= HD) return qx >= IC.dk.x0 - 2 ? (P.final ? '📍 DK' : '📍 DK (karanlık)') : qx < IC.amf.x0 + 18 ? '📍 AMF lobi' : '📍 AMF derslik';
  for (const b of BINALAR) { if (!b.etiket) continue; const [tx, ty] = toTile(b.cx, b.cz), d = Math.hypot(tx - qx, ty - qy); if (d < bd) { bd = d; best = b.etiket; } }
  return best ? tf("📍 {0} civarı", best) : '📍 Kampüs';
}
// büyük harita (M)
const MAPCOL = { [T.CIM]: '#7aa84a', [T.UZUN]: '#4e8a3a', [T.ASFALT]: '#6c6a72', [T.KALDIRIM]: '#cfc6b2', [T.TOPRAK]: '#b98a5a', [T.MERDIVEN]: '#e0d6c0', [T.MEYDAN]: '#b5583b', [T.OTOPARK]: '#5d5b63', [T.SAHA]: '#3f9a43', [T.SU]: '#58b8e0', [T.BINA]: '#efe6d3', [T.DUVAR]: '#7d7468', [T.ORMAN]: '#2f5a2c', [T.CIT]: '#e8e4da', [T.SARMASIK]: '#9fd27a', [T.BARIYER]: '#e33', [T.ISTINAT]: '#8a8072', [T.MERMER]: '#e9e6df', [T.PARKE]: '#a8743f', [T.HALI]: '#a3262e', [T.SERAMIK]: '#8a93a8', [T.BETON]: '#9a9894', [T.ICDUVAR]: '#e6dcc6', [T.CAM]: '#8fc7e8', [T.TUGLA]: '#a5432f', [T.KARANLIK]: '#0b0910' };
const mini = document.createElement('canvas'); mini.width = W; mini.height = H;
const miniX = mini.getContext('2d');
const miniRGB = (i) => { const n = parseInt((MAPCOL[ter[i]] || '#000').slice(1), 16), k = disari[i] ? 0.45 : 1; return [((n >> 16) & 255) * k, ((n >> 8) & 255) * k, (n & 255) * k]; };
{ const d = miniX.createImageData(W, H); for (let i = 0; i < W * H; i++) d.data.set([...miniRGB(i), 255], i * 4); miniX.putImageData(d, 0, 0); }
function miniBoya(x, y) { const [r, gg, b] = miniRGB(idx(x, y)); miniX.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; miniX.fillRect(x, y, 1, 1); }

// ---------- harita editörü (F2) ----------
// Oklar/WASD kamera, sol tık boya, sağ tık renk al, tekerlek ya da palete tık: araç seç, 1/2/3 fırça boyu,
// Ctrl+Z geri al, Ctrl+S kaydet (tools/serve.py -> kampus2d/data/duzenleme.json + yedek/)
const ARAC = [
  ['Çim', { t: T.CIM, d: 0 }], ['Uzun ot', { t: T.UZUN, d: 0 }], ['Asfalt', { t: T.ASFALT, d: 0 }], ['Kaldırım', { t: T.KALDIRIM, d: 0 }],
  ['Toprak', { t: T.TOPRAK, d: 0 }], ['Merdiven', { t: T.MERDIVEN, d: 0 }], ['Tuğla meydan', { t: T.MEYDAN, d: 0 }], ['Otopark', { t: T.OTOPARK, d: 0 }],
  ['Su', { t: T.SU, d: 0 }], ['Duvar-çit', { t: T.CIT, d: 0 }], ['Sarmaşıklı duvar', { t: T.SARMASIK, d: 0 }], ['İstinat duvarı', { t: T.ISTINAT, d: 0 }],
  ['Bariyer', { t: T.BARIYER, d: 0 }],
  ['Mermer', { t: T.MERMER, d: 0 }], ['Parke', { t: T.PARKE, d: 0 }], ['Halı', { t: T.HALI, d: 0 }], ['Seramik', { t: T.SERAMIK, d: 0 }], ['Beton', { t: T.BETON, d: 0 }],
  ['İç duvar', { t: T.ICDUVAR, d: 0 }], ['Cam duvar', { t: T.CAM, d: 0 }], ['Tuğla duvar', { t: T.TUGLA, d: 0 }], ['Karanlık (boşluk)', { t: T.KARANLIK, d: 0 }],
  ['Çiçek', { d: 1 }], ['Çalı', { d: 2 }], ['Ağaç (2x2)', 'agac'],
  ['Kapı (geçilir)', { d: DK.KAPI }], ['Sıra', { d: DK.SIRA }], ['Sandalye (geçilir)', { d: DK.SANDALYE }], ['Kürsü', { d: DK.KURSU }], ['Kara tahta', { d: DK.TAHTA }], ['Saksı', { d: DK.SAKSI }],
  ['Bank', { d: DK.BANK }], ['Fıskiye', { d: DK.FISKIYE }], ['Korkuluk', { d: DK.KORKULUK }], ['Kitaplık', { d: DK.KITAPLIK }], ['Lamba', { d: DK.LAMBA }], ['Çöp kutusu', { d: DK.COP }],
  ['Kolon', { d: DK.KOLON }], ['Danışma masası', { d: DK.DANISMA }], ['Süs sil', { d: 0 }],
  ['Renk boya (C: renk seç)', { r: '*' }], ['Renk sil', { r: '' }],
  ['Alan AÇ (girilir)', { a: 1 }], ['Alan KAPAT', { a: 0 }], ['Görünmez duvar', { g: 1 }], ['Görünmez duvarı sil', { g: 0 }],
];
const PAL_N = 24; // palet: iki sıra
const renkSec = Object.assign(document.createElement('input'), { type: 'color', value: '#4a7bd0' });
renkSec.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.append(renkSec);
renkSec.oninput = () => { if (ed) { ed.renk = renkSec.value; ed.sec = ARAC.findIndex(([, a]) => a.r === '*'); } };
function renkAc() { renkSec.value = ed.renk; renkSec.click(); }
const ARAC_RENK = (e) => (e === 'agac' ? '#2f6b34' : e.r === '*' ? ed?.renk || '#4a7bd0' : e.r === '' ? '#f4ecd8' : e.g === 1 ? '#d040d0' : e.g === 0 ? '#6a3a6a' : e.a === 1 ? '#7fd1ff' : e.a === 0 ? '#3a2a40' : e.d === 1 ? '#f0c040' : e.d === 2 ? '#4d8c3f' : e.t == null ? '#999' : MAPCOL[e.t]);
let ed = null; // { sec, boy, geri: [[...]], cizgi: null|[], mesaj, mt }
function edAc() { ed = { renk: '#4a7bd0', sec: 0, boy: 1, geri: [], cizgi: null, mesaj: '', mt: 0, fare: [-1, -1] }; showMap = false; gez = { x: cam[0], y: cam[1] }; }
function edKapat() { ed = null; gez = null; }
const korunur = (i) => ter[i] === T.BINA || (ter[i] === T.DUVAR && deko[i] >= 5);
function edBoya(x, y, e) {
  if (!inside(x, y)) return;
  if (e.r != null && Object.keys(e).length === 1) { ed.cizgi.push([x, y, getTile(x, y)]); setTile(x, y, e); yenile(x, y); return; } // renk: binalar da boyanır
  if (korunur(idx(x, y))) return;
  const once = getTile(x, y), kay = (xx, yy) => { if (inside(xx, yy) && !korunur(idx(xx, yy))) { ed.cizgi.push([xx, yy, getTile(xx, yy)]); return true; } return false; };
  // ağaç parçasının üstüne boyanıyorsa bütün ağacı sil
  if (once.d === 3 || once.d === 4) for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (inside(x + a, y + b) && deko[idx(x + a, y + b)] === 3)
    for (const [c, f] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (kay(x + a + c, y + b + f)) { setTile(x + a + c, y + b + f, { d: 0 }); yenile(x + a + c, y + b + f); }
  if (e === 'agac') {
    for (const [c, f] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (!inside(x + c, y + f) || korunur(idx(x + c, y + f))) return;
    for (const [c, f] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { kay(x + c, y + f); setTile(x + c, y + f, { t: T.CIM, d: c || f ? 4 : 3 }); yenile(x + c, y + f); miniBoya(x + c, y + f); }
    return;
  }
  kay(x, y); setTile(x, y, e); yenile(x, y); miniBoya(x, y);
}
function edFirca(x, y) {
  let e = ARAC[ed.sec][1]; const r = ed.boy >> 1;
  if (e.r === '*') e = { r: ed.renk };
  if (e === 'agac') return edBoya(x, y, e);
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) edBoya(x + a, y + b, e);
}
function edGeri() {
  const c = ed.geri.pop(); if (!c) return edMesaj('Geri alınacak bir şey yok');
  for (let k = c.length - 1; k >= 0; k--) { const [x, y, o] = c[k]; setTile(x, y, o); yenile(x, y); miniBoya(x, y); }
  edMesaj('Geri alındı');
}
function edMesaj(m) { ed.mesaj = m; ed.mt = 2.5; }
async function edKaydet() {
  edMesaj('Kaydediliyor...');
  try {
    const r = await fetch('data/duzenleme.json', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(DUZEN) });
    edMesaj(r.ok ? tf("Kaydedildi ✓ ({0} karo)", duzenSayisi()) : 'Kaydedilemedi: sunucu ' + r.status + ' (tools/serve.py ile aç)');
  } catch { edMesaj('Kaydedilemedi: sunucuya ulaşılamadı'); }
}
const PAL_Y = SH - 92, PAL_W = 26;
const palX = (k) => 8 + (k % PAL_N) * PAL_W, palY = (k) => PAL_Y + 4 + ((k / PAL_N) | 0) * 30;
const fareKaro = (mx, my) => [Math.floor((gez.x + mx) / TP), Math.floor((gez.y + my) / TP)];
function fareXY(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * SW / r.width, (e.clientY - r.top) * SH / r.height]; }
cv.addEventListener('contextmenu', (e) => { if (ed) e.preventDefault(); });
cv.addEventListener('mousedown', (e) => {
  if (!ed) return; e.preventDefault(); cv.focus();
  const [mx, my] = fareXY(e);
  if (my < 24 && mx > SW - 74) return edKaydet();
  if (my >= PAL_Y) {
    const c = Math.floor((mx - 8) / PAL_W), r = Math.floor((my - PAL_Y - 4) / 30), k = r * PAL_N + c;
    if (c >= 0 && c < PAL_N && r >= 0 && k < ARAC.length) { if (k === ed.sec && ARAC[k][1].r === '*') renkAc(); ed.sec = k; }
    return;
  }
  const [x, y] = fareKaro(mx, my);
  if (e.button === 2) { // renk al
    if (!inside(x, y)) return; const o = getTile(x, y);
    const bul = (f) => ARAC.findIndex(([, a]) => a !== 'agac' && f(a));
    const k = o.g ? bul((a) => a.g === 1) : o.d === 3 || o.d === 4 ? ARAC.findIndex(([, a]) => a === 'agac') : o.d === 1 || o.d === 2 || o.d >= 11 ? bul((a) => a.d === o.d && a.t == null) : bul((a) => a.t === o.t);
    if (o.r) ed.renk = o.r;
    if (k >= 0) { ed.sec = k; edMesaj('Seçildi: ' + ARAC[k][0] + (o.r ? ' · renk ' + o.r : '')); } return;
  }
  ed.cizgi = []; ed.son = [x, y]; edFirca(x, y);
});
cv.addEventListener('mousemove', (e) => {
  if (!ed) return; const [mx, my] = fareXY(e); ed.fare = [mx, my];
  if (ed.cizgi && my < PAL_Y) { // son karodan buna çizgi: hızlı sürüklemede boşluk kalmasın
    const [x, y] = fareKaro(mx, my), [sx, sy] = ed.son, n = Math.max(Math.abs(x - sx), Math.abs(y - sy));
    for (let k = 1; k <= n; k++) edFirca(Math.round(sx + (x - sx) * k / n), Math.round(sy + (y - sy) * k / n));
    ed.son = [x, y];
  }
});
addEventListener('mouseup', () => { if (ed && ed.cizgi) { if (ed.cizgi.length) { ed.geri.push(ed.cizgi); if (ed.geri.length > 60) ed.geri.shift(); } ed.cizgi = null; } });
cv.addEventListener('wheel', (e) => { if (!ed) return; e.preventDefault(); ed.sec = (ed.sec + (e.deltaY > 0 ? 1 : -1) + ARAC.length) % ARAC.length; }, { passive: false });
addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  if (e.code === 'F2') { e.preventDefault(); if (!ed && !editorIzin()) return; if (mode !== 'world' || dlg || ch) return; ed ? edKapat() : edAc(); return; }
  if (!ed) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); edKaydet(); }
  else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); edGeri(); }
  else if (e.code === 'KeyC') renkAc();
  else if (e.code === 'Digit1') ed.boy = 1; else if (e.code === 'Digit2') ed.boy = 3; else if (e.code === 'Digit3') ed.boy = 5;
});
function updEditor(dt) {
  ed.mt = Math.max(0, ed.mt - dt);
  const sp = (held.has('run') ? 1400 : 500) * dt, ctrl = false;
  if (!ctrl) { if (held.has('left')) gez.x -= sp; if (held.has('right')) gez.x += sp; if (held.has('up')) gez.y -= sp; if (held.has('down')) gez.y += sp; }
  gez.x = clamp(gez.x, 0, W * TP - SW); gez.y = clamp(gez.y, 0, H * TP - SH); // editör iç mekan bandına da iner
  if (pressed('b')) edKapat();
}
function drawEditor() {
  const [cx, cy] = [Math.round(gez.x), Math.round(gez.y)];
  // oyun alanı dışını karart
  const x0 = Math.floor(cx / TP), y0 = Math.floor(cy / TP);
  g.fillStyle = 'rgba(10,0,20,.45)';
  for (let y = y0; y <= y0 + SH / TP + 1; y++) for (let x = x0; x <= x0 + SW / TP + 1; x++) if (inside(x, y) && disari[idx(x, y)]) g.fillRect(x * TP - cx, y * TP - cy, TP, TP);
  // görünmez duvarlar (yalnızca editörde görünür): mor tarama + çarpı
  g.fillStyle = 'rgba(210,60,210,.35)'; g.strokeStyle = 'rgba(255,120,255,.9)'; g.lineWidth = 2;
  for (let y = y0; y <= y0 + SH / TP + 1; y++) for (let x = x0; x <= x0 + SW / TP + 1; x++) if (inside(x, y) && gizli[idx(x, y)]) {
    const px = x * TP - cx, py = y * TP - cy; g.fillRect(px, py, TP, TP);
    g.beginPath(); g.moveTo(px + 6, py + 6); g.lineTo(px + TP - 6, py + TP - 6); g.moveTo(px + TP - 6, py + 6); g.lineTo(px + 6, py + TP - 6); g.stroke();
  }
  // fırça
  const [mx, my] = ed.fare;
  if (my >= 0 && my < PAL_Y) {
    const [x, y] = fareKaro(mx, my), n = ARAC[ed.sec][1] === 'agac' ? 2 : ed.boy, r = ARAC[ed.sec][1] === 'agac' ? 0 : ed.boy >> 1;
    g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.strokeRect((x - r) * TP - cx + 1, (y - r) * TP - cy + 1, n * TP - 2, n * TP - 2);
    text(`${x},${y}`, (x - r) * TP - cx, (y - r) * TP - cy - 16, '#ffd98a', 11);
  }
  // üst bilgi
  g.fillStyle = 'rgba(34,24,42,.85)'; g.fillRect(0, 0, SW, 24);
  text(tf("EDİTÖR · fırça {0} · sol tık boya · sağ tık seç · tekerlek araç · 1/2/3 boy · C renk · Ctrl+Z · Ctrl+S · F2 çık{1}", ed.boy, gez.y + SH > HD * TP ? ' · İÇ MEKANLAR' : ''), 8, 5, '#ffd98a', 11);
  g.fillStyle = '#5a8f3a'; g.fillRect(SW - 70, 2, 66, 20); text('KAYDET', SW - 37, 5, '#fff', 12, 'center');
  // palet
  g.fillStyle = 'rgba(34,24,42,.92)'; g.fillRect(0, PAL_Y - 4, SW, SH - PAL_Y + 4);
  ARAC.forEach(([ad, e], k) => {
    const x = palX(k), y = palY(k);
    g.fillStyle = ARAC_RENK(e); g.fillRect(x + 2, y, PAL_W - 6, 24);
    if (e.d >= 11) { g.fillStyle = e.d === DK.TAHTA ? '#7a5a3a' : '#e9e6df'; g.fillRect(x + 2, y, PAL_W - 6, 24); g.drawImage(dekoTile(e.d), x + 3, y + 2, 20, 20); }
    if (e.r === '*') { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x + 5, y + 3, PAL_W - 12, 18); }
    if (e.r === '') { g.strokeStyle = '#e33'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + 22); g.lineTo(x + PAL_W - 6, y + 2); g.stroke(); }
    if (e.g === 1) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, y + 4); g.lineTo(x + PAL_W - 8, y + 20); g.moveTo(x + PAL_W - 8, y + 4); g.lineTo(x + 6, y + 20); g.stroke(); }
    if (e.a === 0 || e.g === 0) { g.strokeStyle = '#e33'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + 2); g.lineTo(x + PAL_W - 6, y + 22); g.stroke(); }
    if (k === ed.sec) { g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.strokeRect(x, y - 2, PAL_W - 2, 28); }
  });
  text(ARAC[ed.sec][0] + (ARAC[ed.sec][1].r === '*' ? tf("  {0}  (tekrar tıkla ya da C: renk seç)", ed.renk) : ''), 8, PAL_Y + 66, '#f4ecd8', 12);
  if (ed.mt > 0) { g.font = FONT(14); const w = g.measureText(ed.mesaj).width + 24; box(SW / 2 - w / 2, 34, w, 34); text(ed.mesaj, SW / 2, 42, INK, 14, 'center'); }
}
function drawMap() {
  g.fillStyle = 'rgba(18,14,24,.92)'; g.fillRect(0, 0, SW, SH);
  const s = Math.min((SW - 40) / W, (SH - 60) / HD), w = W * s, h = HD * s, x0 = (SW - w) / 2, y0 = 40;
  g.imageSmoothingEnabled = false; g.drawImage(mini, 0, 0, W, HD, x0, y0, w, h);
  const grp = {};
  for (const b of BINALAR) if (b.etiket) { const k = b.etiket.replace(/ [A-H]$/, ''); (grp[k] ??= []).push(b); }
  for (const [k, l] of Object.entries(grp)) { const cx = l.reduce((v, b) => v + b.cx, 0) / l.length, cz = l.reduce((v, b) => v + b.cz, 0) / l.length, [tx, ty] = toTile(cx, cz); g.font = FONT(11); const w = g.measureText(k).width + 6; g.fillStyle = 'rgba(244,236,216,.85)'; g.fillRect(x0 + tx * s - w / 2, y0 + ty * s - 7, w, 14); text(k, x0 + tx * s, y0 + ty * s - 6, INK, 11, 'center'); }
  const kpM = hangiIc() === IC.dk ? DK_KAPI : AMF_KAPI, [mx2, my2] = icerde() && kpM ? [kpM.x, kpM.y] : [P.x, P.y];
  if ((TIME * 3 | 0) % 2) { g.fillStyle = '#ff3b3b'; g.fillRect(x0 + mx2 * s - 3, y0 + my2 * s - 3, 7, 7); }
  text('IŞIK ÜNİVERSİTESİ · ŞİLE KAMPÜSÜ', SW / 2, 12, '#ffd98a', 16, 'center');
  text('M / X: kapat · G: haritada gez', SW - 14, SH - 20, '#8d84a0', 12, 'right');
}
function drawChoice() {
  g.font = FONT(18);
  const n = ch.opts.length, vis = Math.min(n, ch.info ? 8 : 11);
  ch.top = clamp(ch.top ?? 0, ch.sel - vis + 1, ch.sel);
  // uzun başlık ekrandan taşmasın: alt satıra kayar, kutu ekran genişliğini geçmez
  const enFazla = SW - 16, bas = wrap(ch.title, enFazla - 44), by = (bas.length - 1) * 26;
  g.font = FONT(18);
  const w = Math.min(enFazla, Math.max(...ch.opts.map((o) => g.measureText(tr(o.label)).width), ...bas.map((l) => g.measureText(l).width)) + 70), h = 60 + by + vis * 30;
  const x = SW - w - 8, y = 8;
  box(x, y, w, h); bas.forEach((l, i) => text(l, x + 22, y + 18 + i * 26, RED));
  ch.opts.slice(ch.top, ch.top + vis).forEach((o, j) => { const i = ch.top + j; text((i === ch.sel ? '▶ ' : '   ') + o.label, x + 18, y + 48 + by + j * 30); });
  if (ch.top > 0) text('▲', x + w - 26, y + 44 + by, RED, 14);
  if (ch.top + vis < n) text('▼', x + w - 26, y + h - 30, RED, 14);
  if (ch.info) { const inf = ch.info(ch.opts[ch.sel].value); if (inf) { box(0, SH - 78, SW, 78); text(inf[0], 22, SH - 58, INK, 15); if (inf[1]) text(inf[1], 22, SH - 34, RED, 14); } }
  if (ch.preview) { const k = ch.opts[ch.sel].value; box(8, 80, 200, 200); drawMon(k, 44, 100, 128, false); typeTag(SPECIES[k].tip, 70, 244); }
}
function drawBattle() {
  const V = B.v, e = V.enemy, m = V.me, ox = (SW - 480) / 2;
  if (B.ortak) {
    const fl = (B.flashE > 0 || B.flashM > 0) ? B.flashC : null;
    drawOrtak({ e1: B.eGone ? null : sahne(e, B.eShow), e2: sahne(B.enemy2), ben: sahne(m, B.mShow), ark: sahne(B.ally), arkAd: ON.karsi?.ad || 'Arkadaş', hedef: B.phase === 'hedef' ? B.hsel : null, flash: fl === B.enemy ? 'e1' : fl === B.enemy2 ? 'e2' : fl === B.me ? 'ben' : fl === B.ally ? 'ark' : null, ball: B.ball });
    if (B.opt.boss === 'habibe') drawFinalIsik();
    return drawBattleAlt(V, m);
  }
  const grd = g.createLinearGradient(0, 0, 0, SH); grd.addColorStop(0, '#2b2350'); grd.addColorStop(.6, '#5b4a7a'); grd.addColorStop(1, '#8a7a5a');
  g.fillStyle = grd; g.fillRect(0, 0, SW, SH);
  g.save(); g.translate(ox, 0);
  g.fillStyle = '#9fb06a';
  g.beginPath(); g.ellipse(360, 172, 110, 24, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(124, 290, 130, 26, 0, 0, 7); g.fill();
  g.imageSmoothingEnabled = false;
  if (!B.eGone) {
    if (B.ball) {
      g.save(); g.translate(360, 140); g.rotate(Math.sin(TIME * 18) * .18);
      g.fillStyle = INK; g.fillRect(-34, -22, 68, 44); g.fillStyle = '#fff'; g.fillRect(-31, -19, 62, 38);
      g.fillStyle = '#2c5aa0'; g.fillRect(-31, -19, 62, 10); g.fillStyle = '#e8b98f'; g.fillRect(-25, -4, 14, 16);
      g.fillStyle = INK; g.fillRect(-6, -2, 28, 3); g.fillRect(-6, 5, 20, 3); g.restore();
    } else if (!((B.flashE * 10 | 0) % 2)) drawMon(e.sp, 304, 52 + Math.sin(TIME * 3) * 3, 112, false);
  }
  if (!((B.flashM * 10 | 0) % 2)) drawMon(m.sp, 60 + Math.sin(TIME * 60) * B.shake * 20, 168, 128, true);
  box(8, 14, 256, 86); text(e.name, 26, 28, INK, 16); text('Sv' + e.lvl, 246, 28, INK, 16, 'right'); stTag(V.eSt, 30 + typeTag(e.tip, 26, 52), 52); hpBar(134, 80, 112, B.eShow, V.eMax);
  box(216, 188, 256, 110); text(m.name, 234, 202, INK, 16); text('Sv' + m.lvl, 454, 202, INK, 16, 'right'); stTag(V.mSt, 238 + typeTag(m.tip, 234, 226), 226);
  hpBar(338, 232, 116, B.mShow, V.mMax); text(`${Math.ceil(B.mShow)}/${V.mMax}`, 454, 250, INK, 16, 'right');
  g.fillStyle = '#5a8fe0'; g.fillRect(234, 278, 220 * clamp(m.xp / xpNext(m.lvl), 0, 1), 4);
  g.restore();
  if (B.opt.boss === 'habibe') drawFinalIsik();
  drawBattleAlt(V, m);
}
// savaşın alt kısmı: mesaj kutusu / menü / hareketler / hedef
function drawBattleAlt(V, m) {
  if (ch) return;
  if (B.q.length && typeof B.q[0] === 'string') return msgBox('', B.q[0], B.shown);
  if (B.phase === 'bekle') return msgBox('', tf("{0} hamlesini seçiyor... ({1})", ON.karsi?.ad || 'Arkadaşın', Math.max(0, 30 - B.beklT | 0)), 9999);
  const y0 = SH - 118;
  if (B.phase === 'menu') {
    box(0, y0, SW - 270, 118); reveal(tf("{0} ne yapsın?", m.name), 99, 26, y0 + 22, SW - 330);
    box(SW - 280, y0, 280, 118);
    ['SALDIR', 'TAKIM', 'ÇANTA', 'KAÇ'].forEach((s, i) => text((i === B.sel ? '▶' : '  ') + s, SW - 258 + (i & 1) * 130, y0 + 26 + (i >> 1) * 40));
  } else if (B.phase === 'moves') {
    box(0, y0, SW, 118);
    B.me.moves.forEach((k, i) => text((i === B.sel ? '▶' : '  ') + MOVES[k].ad, 24 + (i & 1) * 300, y0 + 14 + (i >> 1) * 30));
    const mv = MOVES[B.me.moves[B.sel]], w = typeTag(mv.tip, 24, y0 + 74); text(moveLine(mv) + ' · X: geri', 32 + w, y0 + 75, '#666', 13);
    const d = moveDesc(mv); if (d) text(d, 24, y0 + 94, RED, 13);
  } else if (B.phase === 'hedef') {
    const h = B.hsel ? B.enemy2 : B.enemy;
    box(0, y0, SW, 118); text(tf("{0}: hangisine?", MOVES[B.hk].ad), 24, y0 + 16, RED, 16);
    text(`◀  ${tr(h.name)}  ▶`, SW / 2, y0 + 48, INK, 22, 'center');
    text('← → seç · Space onayla · X geri', SW / 2, y0 + 88, '#666', 13, 'center');
  }
}
function drawTrans() {
  drawWorld();
  if (transT < .5) { if ((transT * 10 | 0) % 2) { g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH); } }
  else { const f = (transT - .5) / .4; g.fillStyle = '#000'; for (let i = 0; i < 9; i++) g.fillRect(i % 2 ? SW * (1 - f) : 0, i * 48, SW * f, 48); }
}

// ---------- karakter oluşturma ----------
// ---------- intro: arabayla geliş, kırık bariyer ----------
let INTRO = null;
// telefon kilit ekranı: bildirimler tek tek düşer
const INTRO_BILDIRIM = [['Web Design · Duyuru', 'Proje teslimi YARIN 09:00. Ek süre yok.'], ['Sen', 'laptop amfide kaldııı 😭'], ['Efe', 'hahaha kolay gelsin 🫡 ben de kampüsteyim bu arada'], ['Pil', '%12 · Şebeke zayıf']];
function introBasla() {
  const N = NIZAMIYE;
  mode = 'intro'; muzik('baslik'); P.gizli = true;
  INTRO = {
    faz: 'yazi', t: 0, park: false, x0: N.arac[0] - 18, x1: N.arac[0] - 4.5, cx: N.arac[0] - 18,
    kam: [(N.arac[0] - 3) * TP - SW / 2, N.mid * TP - SH / 2],
    araba(cx, cy) { // farlar ve stoplar: sıcak parıltı
      if (this.park || this.faz !== 'yol') return [];
      const x = this.cx * TP - cx, y = N.mid * TP - cy + TP;
      return [[x + TP * 4 + 70, y, 130, 'rgba(255,245,210,.32)'], [x + TP * 4 + 14, y, 40, 'rgba(255,255,230,.5)'], [x - 4, y, 26, 'rgba(255,40,40,.35)']];
    },
  };
}
function introBitir() {
  if (!INTRO) return;
  INTRO = null; P.gizli = false; mode = 'world'; muzik('gece'); takipSnap(); P.dir = 'right';
  say([tf("{0}|...Az önce bütün ışıklar söndü, değil mi?", P.ad), tf("{0}|Ve yoldan bir şey koştu. Kedi değildi o. Kedi parlamaz.", P.ad), tf("{0}|Bariyerin kolu da yerde, kırılmış... Tamam, sakin.", P.ad), tf("{0}|Laptopu alıp çıkacağım. Önce nizamiyedeki bekçi abiye sorayım. (Space ile konuş)", P.ad)], kaydet, 'oyuncu');
}
function updIntro(dt) {
  const I = INTRO; I.t += dt;
  if (pressed('b')) return introBitir();
  if (I.faz === 'yazi') {
    const n = Math.min(INTRO_BILDIRIM.length, Math.floor((I.t - .6) / 1.3) + 1);
    if (n > (I.bn || 0)) { I.bn = n; if (n > 0) efekt('sec', .6); }
    if (I.t > INTRO_BILDIRIM.length * 1.3 + 1.6 || pressed('a')) { I.faz = 'yol'; I.t = 0; }
    return;
  }
  if (I.faz === 'yol') {
    const k = Math.min(1, I.t / 5.5), e = 1 - (1 - k) ** 3;
    I.cx = lerp(I.x0, I.x1, e);
    I.kam[0] = lerp((I.x0 + 8) * TP - SW / 2, (NIZAMIYE.x - 2) * TP - SW / 2, e);
    if (I.t > 6.2 || pressed('a')) { I.faz = 'karar'; I.t = 0; }
    return;
  }
  if (I.faz === 'karar') { if (I.t > .5 && !I.park) { I.park = true; P.gizli = false; I.kam = null; } if (I.t > 1) { I.faz = 'son'; I.t = 0; } return; }
  // ışıklar titreyip söner, karanlıkta bir yaratık yolu koşarak geçer
  if (I.faz === 'son') {
    if (I.t > .9 && !I.cizz) { I.cizz = 1; efekt('durum', .8); }
    if (I.t > 2.1 && !I.kos) { I.kos = 1; efekt('kacir', .7); P.dir = 'up'; }
    if (I.t > 3.6 || pressed('a')) { I.faz = 'baslik'; I.t = 0; efekt('gizem', .7); }
    return;
  }
  if (I.faz === 'baslik' && (I.t > 3.2 || pressed('a'))) introBitir();
}
function drawSurenAraba(cx, cy) {
  const N = NIZAMIYE, x = INTRO.cx * TP - cx, y = N.mid * TP - cy, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  const cw = TP * 4, chh = TP * 2, sal = Math.sin(TIME * 30) * (INTRO.faz === 'yol' && INTRO.t < 5 ? .6 : 0);
  R('rgba(0,0,0,.35)', x + 8, y + 8 + sal, cw, chh);
  R('#0c0c10', x, y + 2 + sal, cw, chh - 4); R('#0c0c10', x + 6, y + sal, cw - 12, chh);
  R('#1d1e25', x + 4, y + 4 + sal, cw - 8, chh - 8);
  R('#2c3550', x + 30, y + 8 + sal, cw - 56, chh - 16); R('#41507a', x + 32, y + 10 + sal, chh - 20, 8);
  R('#0c0c10', x + cw / 2 - 2, y + 8 + sal, 3, chh - 16);
  R('#e9eef7', x + cw - 4, y + 6 + sal, 3, chh - 12);
  R('#b3121c', x + 1, y + 6 + sal, 3, chh - 12);
  for (const wx of [x + 14, x + cw - 30]) { R('#050507', wx, y - 3 + sal, 16, 4); R('#050507', wx, y + chh - 1 + sal, 16, 4); }
}
function drawIntroUst() {
  const I = INTRO;
  if (I.faz === 'yazi') {
    g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
    // telefon kilit ekranı
    const pw = 250, ph = 400, px = SW / 2 - pw / 2, py = 16, cikis = clamp((I.t - INTRO_BILDIRIM.length * 1.3 - .9) / .6, 0, 1);
    g.globalAlpha = 1 - cikis;
    g.fillStyle = '#2a2a33'; g.beginPath(); g.roundRect(px - 6, py - 6, pw + 12, ph + 12, 30); g.fill();
    const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#1b2350'); gr.addColorStop(1, '#4a1f3a');
    g.fillStyle = gr; g.beginPath(); g.roundRect(px, py, pw, ph, 24); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(SW / 2 - 40, py + 8, 80, 18, 9); g.fill();
    text('Salı, 17 Aralık', SW / 2, py + 40, '#c8c0e0', 13, 'center');
    text('00:47', SW / 2, py + 56, '#fff', 54, 'center');
    INTRO_BILDIRIM.forEach(([kim, m], i) => {
      const a = clamp((I.t - .6 - i * 1.3) / .35, 0, 1); if (!a) return;
      const y = py + 140 + i * 62 + (1 - a) * -20; g.globalAlpha = a * (1 - cikis);
      g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(px + 12, y, pw - 24, 54, 12); g.fill();
      text(kim, px + 24, y + 6, i === 3 ? '#c94f3c' : '#5b4a55', 12); text('şimdi', px + pw - 24, y + 6, '#8d84a0', 11, 'right');
      g.font = FONT(13); let sat = '', yy = y + 22; for (const w of tr(m).split(' ')) { if (g.measureText(sat + w).width > pw - 50) { text(sat, px + 24, yy, '#22182a', 13); sat = ''; yy += 15; } sat += w + ' '; } text(sat, px + 24, yy, '#22182a', 13);
    });
    g.globalAlpha = 1;
  } else if (I.faz === 'baslik') {
    g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
    const a = Math.min(1, I.t * 1.5, (3.2 - I.t) * 2); g.globalAlpha = Math.max(0, a);
    drawLogo(SW / 2, SH / 2 - 172, 360); text('LIGHTS OUT', SW / 2, SH / 2 - 12, '#f4ecd8', 20, 'center');
    g.fillStyle = '#a5432f'; g.fillRect(SW / 2 - 120, SH / 2 + 16, 240, 3);
    text('Bölüm 1 · Gece Vardiyası', SW / 2, SH / 2 + 30, '#e8e2f8', 18, 'center');
    g.globalAlpha = 1;
  } else {
    const k = I.faz === 'yazi' ? 1 : Math.min(1, I.t * 2);
    g.fillStyle = '#000'; g.fillRect(0, 0, SW, 44); g.fillRect(0, SH - 44, SW, 44);
    if (I.faz === 'son' && I.t < 1.6) text('Şile Kampüsü · 00:52', SW / 2, SH - 32, '#ffd98a', 16, 'center');
    if (I.faz === 'yol') { g.globalAlpha = k; text('Işık Üniversitesi · Şile Kampüsü', SW / 2, SH - 32, '#ffd98a', 16, 'center'); g.globalAlpha = 1; }
    if (I.faz === 'karar') { g.fillStyle = `rgba(0,0,0,${1 - Math.abs(I.t - .5) * 2})`; g.fillRect(0, 0, SW, SH); }
    if (I.faz === 'son') {
      // önce lambalar açık (sıcak ışık), sonra titrer ve söner
      const t = I.t, yan = t < .9 ? 1 : t < 1.6 ? ((t * 14 | 0) % 3 ? 1 : 0) * (1.6 - t) / .7 : 0;
      if (yan > 0) { g.fillStyle = `rgba(255,214,140,${.28 * yan})`; g.fillRect(0, 44, SW, SH - 88); }
      if (t >= 1.6) { g.fillStyle = `rgba(0,0,8,${Math.max(0, .75 - (t - 1.6) * .35)})`; g.fillRect(0, 44, SW, SH - 88); }
      if (t > 2.1 && t < 3.3) { // yaratık gölgesi: sağdan sola yolu geçer, gözleri parlar
        const k = (t - 2.1) / 1.2, x = SW + 30 - k * (SW + 90), y = NIZAMIYE.mid * TP - cam[1] + 4 + Math.sin(k * 30) * 3;
        g.globalAlpha = .9; g.filter = 'brightness(0.15)'; drawMon('fare', x, y - 10, 44, false); g.filter = 'none';
        g.fillStyle = '#9ff'; g.fillRect(x + 12, y + 6, 4, 3); g.fillRect(x + 22, y + 6, 4, 3); g.globalAlpha = 1;
      }
      if (t > 2.5) { const px2 = P.x * TP - cam[0], py2 = P.y * TP - cam[1]; box(px2 + 2, py2 - 44, 28, 32); text('!', px2 + 16, py2 - 38, '#d9412b', 20, 'center'); }
    }
  }
  text('X: geç', SW - 14, SH - 26, '#777', 12, 'right');
}

// ---------- karakter oluşturma ----------
const ol = document.getElementById('olustur'), adIn = document.getElementById('ad');
function oyuncuCiz(look) { const { sheet, face } = karakterCiz(look); sheets.oyuncu = sheet; faces.oyuncu = face; P.skin = 'oyuncu'; P.look = { ...look }; }
function olusturAc(opt = {}) {
  ol.classList.add('acik');
  let L = { ...VARSAYILAN.erkek }, yon = 0;
  const onc = document.getElementById('onc'), ox = onc.getContext('2d'), ayar = document.getElementById('ayarlar');
  const ETIKET = { cins: 'Cinsiyet', vucut: 'Vücut', ten: 'Ten', sac: 'Saç', sacRenk: 'Saç rengi', ust: 'Üst', ustRenk: 'Üst rengi', alt: 'Alt', altRenk: 'Alt rengi', gozluk: 'Gözlük', sakal: 'Sakal', aksesuar: 'Aksesuar', boy: 'Boy', sapka: 'Şapka', sapkaRenk: 'Şapka rengi' };
  const kur = () => {
    ayar.innerHTML = '';
    for (const [k, et] of Object.entries(ETIKET)) {
      if (k === 'sapkaRenk' && !L.sapka) continue;
      const e = document.createElement('div'); e.className = 'et'; e.textContent = et;
      const s = document.createElement('div'); s.className = 'sec';
      SECENEK[k].forEach(([deger, ad], i) => {
        const b = document.createElement('button'), renk = deger.startsWith('#');
        b.className = (renk ? 'renk' : 'hap') + ((L[k] || 0) === i ? ' on' : ''); b.title = ad;
        if (renk) b.style.background = deger; else b.textContent = ad;
        b.onclick = () => { if (k === 'cins') L = { ...VARSAYILAN[deger], ten: L.ten }; else L[k] = i; kur(); };
        s.append(b);
      });
      ayar.append(e, s);
    }
    oyuncuCiz(L);
  };
  document.getElementById('rastgele').onclick = () => { L = rastgele(); kur(); };
  document.getElementById('don-sol').onclick = () => (yon = (yon + 3) % 4);
  document.getElementById('don-sag').onclick = () => (yon = (yon + 1) % 4);
  kur();
  const YONLER = [0, 2, 1, 3]; // aşağı, sol, yukarı, sağ: saat yönünde döner
  const anim = () => {
    if (!ol.classList.contains('acik')) return;
    const f = (performance.now() / 160 | 0) % 4;
    ox.clearRect(0, 0, 16, 16); ox.drawImage(sheets.oyuncu, YONLER[yon] * 16, f * 16, 16, 16, 0, 0, 16, 16);
    requestAnimationFrame(anim);
  };
  anim(); adIn.focus();
  document.getElementById('olustur-geri').onclick = () => { ol.classList.remove('acik'); if (opt.bitti) { menu.classList.add('acik'); return lobiCiz(); } menuAc(); };
  document.getElementById('basla').onclick = () => {
    if (opt.bitti) { const ad = adIn.value.trim().slice(0, 12) || 'Misafir'; ol.classList.remove('acik'); adIn.blur(); return opt.bitti({ ...L }, ad); }
    localStorage.removeItem(yuvaAnahtar(SLOT)); localStorage.setItem('kampus2d-son', SLOT);
    P.ad = adIn.value.trim().slice(0, 12) || 'Öğrenci';
    oyuncuCiz(L);
    ol.classList.remove('acik'); adIn.blur(); cv.focus(); gez = null;
    introBasla();
  };
}

// ---------- ana menü: devam, yeni oyun, kayıtlar (3 yuva), ayarlar, krediler ----------
// arkada kampüs gece yavaşça kayar (gez kamerası)
const menu = document.getElementById('menu'), menuPanel = document.getElementById('menu-panel');
const tarih = (t) => new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const yuvaOzet = (d) => d ? tf("{0} · {1} yaratık · {2} imza · 🏆 {3} · {4}", d.P.ad, d.team.length, Object.keys(d.P.imza || {}).length, Object.keys(d.P.basarim || {}).length, tarih(d.t)) : 'Boş yuva';
function menuAc() {
  document.getElementById('yukle')?.remove();
  mode = 'menu'; P.gizli = true; gez = { x: NIZAMIYE.x * TP - 200, y: NIZAMIYE.mid * TP - SH / 2 - 120 }; muzik('baslik');
  menu.classList.add('acik'); menuPanel.innerHTML = '';
  const son = +localStorage.getItem('kampus2d-son') || 1, sd = kayitOku(son), dv = document.getElementById('m-devam');
  dv.style.display = sd ? '' : 'none'; dv.textContent = sd ? tf("Devam et ▶ {0}", sd.P.ad) : '';
  dv.onclick = () => oyunaGir(son);
  document.getElementById('m-yeni').onclick = () => yuvaSec('yeni');
  document.getElementById('m-kayit').onclick = () => yuvaSec('yukle');
  document.getElementById('m-ayar').onclick = () => ayarAc();
  document.getElementById('m-online').onclick = () => onlinePanel();
  if (ON.rol) onlinePanel(); else if (new URLSearchParams(location.search).get('lobi') && !menuAc.otoLobi) { menuAc.otoLobi = 1; onlinePanel(new URLSearchParams(location.search).get('lobi')); }
  const mDil = document.getElementById('m-dil'); mDil.textContent = DIL === 'en' ? '🌐 Türkçe' : '🌐 English'; mDil.onclick = () => dilDegis(DIL === 'en' ? 'tr' : 'en');
  document.getElementById('m-kredi').onclick = () => { menuPanel.innerHTML = tr('<h3>Krediler</h3><p>Web Design dönem projesi · Işık Üniversitesi</p><p>Harita: © OpenStreetMap katkıda bulunanlar (ODbL) · Şile Hikâyeleri projesi</p><p>Grafik ve ses: Ninja Adventure, Pixel-Boy &amp; AAA (CC0)</p><p>Font: Pixelify Sans (OFL)</p>'); };
}
function yuvaSec(amac) {
  menuPanel.innerHTML = `<h3>${amac === 'yeni' ? 'Yeni oyun: hangi yuvaya?' : 'Kayıtlar'}</h3>`;
  for (const s of [1, 2, 3]) {
    const d = kayitOku(s), satir = document.createElement('div'); satir.className = 'yuva';
    satir.innerHTML = tf("<b>Yuva {0}</b><span>{1}</span>", s, yuvaOzet(d));
    const b1 = document.createElement('button');
    if (amac === 'yeni') {
      b1.textContent = d ? 'Üstüne yaz' : 'Başla';
      b1.onclick = () => { if (d && !b1.dataset.emin) { b1.dataset.emin = 1; b1.textContent = 'Emin misin? Tekrar tıkla'; return; } SLOT = s; menu.classList.remove('acik'); olusturAc(); };
    } else {
      b1.textContent = 'Yükle'; b1.disabled = !d; b1.onclick = () => oyunaGir(s);
      const b2 = document.createElement('button'); b2.textContent = 'Sil'; b2.className = 'sil'; b2.disabled = !d;
      b2.onclick = () => { if (!b2.dataset.emin) { b2.dataset.emin = 1; b2.textContent = 'Silinsin mi?'; return; } localStorage.removeItem(yuvaAnahtar(s)); yuvaSec(amac); menuAc(); yuvaSec(amac); };
      satir.append(b1, b2); menuPanel.append(satir); continue;
    }
    satir.append(b1); menuPanel.append(satir);
  }
}
async function oyunaGir(s) {
  const kayit = kayitOku(s); if (!kayit) return;
  SLOT = s; localStorage.setItem('kampus2d-son', s);
  if (kayit.P.look) oyuncuCiz(kayit.P.look); else await loadChar(kayit.P.skin).catch(() => oyuncuCiz(VARSAYILAN.erkek));
  gez = null; P.gizli = false; yukle(kayit); if (kayit.P.look) oyuncuCiz(kayit.P.look);
  menu.classList.remove('acik'); mode = 'world'; cv.focus(); muzik('gece');
  say([tf("{0}|Neredeydim ben... Hah, tamam. Devam!", P.ad)], null, 'oyuncu');
}
// ---------- DK: yıkık dökük iç mekan + final (Habibe Hoca) ----------
const DK_KAPI = kapiOf('DK');
const dkAcik = () => !!NPC('rakip')?.beaten;
function dkKapi() {
  if (dkAcik()) return iceGir(IC.dk);
  say(['DK\'nın kapısı. İçeriden ışıklar yanıp sönüyor...', 'Kapının ardından bir ses: "Final haftası iptal edilemez!"', ...(P.gofret ? ['Köpük|Kapıyı TEAM FF tutuyor. Önce Efe\'yle son kapışmayı bitirelim, sonra birlikte gireriz.'] : [])]);
}
// lambalar titrer, arada bir hepsi birden söner. Oyuncunun telefon feneri her zaman küçük bir alanı aydınlatır.
const dkC = document.createElement('canvas'); dkC.width = SW; dkC.height = SH; const dkG = dkC.getContext('2d');
function lambaGuc(i) {
  if (P.final) return 1;
  if (TIME % 7.3 < .28 || (TIME % 7.3 > .5 && TIME % 7.3 < .62)) return 0; // toptan kesinti
  const n = Math.sin(TIME * 11 + i * 7.1) + Math.sin(TIME * 23.7 + i * 3.3) * .8 + Math.sin(TIME * 3.1 + i);
  return n < -1.3 ? .08 : n < -.9 ? .45 : 1;
}
function drawDK(cx, cy, ppx, ppy) {
  const karan = P.final ? .35 : .86;
  dkG.globalCompositeOperation = 'source-over'; dkG.clearRect(0, 0, SW, SH);
  dkG.fillStyle = `rgba(4,3,10,${karan})`; dkG.fillRect(0, 0, SW, SH);
  dkG.globalCompositeOperation = 'destination-out';
  const delik = (x, y, r, a) => { const gr = dkG.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.6, `rgba(0,0,0,${a * .6})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); dkG.fillStyle = gr; dkG.fillRect(x - r, y - r, r * 2, r * 2); };
  IC.dk.lambalar.forEach(([lx, ly], i) => { const k = lambaGuc(i); if (k > .05) delik(lx * TP - cx + TP / 2, ly * TP - cy + 6, 150, k); });
  delik(ppx - cx + TP / 2, ppy - cy + TP / 2, 85, .8);
  g.drawImage(dkC, 0, 0);
  // lambaların sıcak parıltısı
  g.save(); g.globalCompositeOperation = 'lighter';
  IC.dk.lambalar.forEach(([lx, ly], i) => { const k = lambaGuc(i); if (k < .3) return; const x = lx * TP - cx + TP / 2, y = ly * TP - cy + 6, gr = g.createRadialGradient(x, y, 0, x, y, 60); gr.addColorStop(0, `rgba(255,170,70,${.28 * k})`); gr.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120); });
  g.restore();
  // tek tük kıvılcım
  if (!P.final && (TIME * 5 | 0) % 17 === 0) { const [lx, ly] = IC.dk.lambalar[(TIME | 0) % IC.dk.lambalar.length]; g.fillStyle = '#ffe08a'; for (let k = 0; k < 4; k++) g.fillRect(lx * TP - cx + TP / 2 + Math.sin(TIME * 40 + k) * 10, ly * TP - cy + 8 + ((TIME * 60 + k * 7) % 24), 2, 2); }
}
// savaşta: Habibe Hoca'nın savaşında ışıklar gidip gelir (menüler hep okunur, o yüzden yalnızca sahne kararır)
function drawFinalIsik() {
  const t = TIME % 5.2, kes = t < .18 || (t > .32 && t < .45);
  g.fillStyle = kes ? 'rgba(3,2,8,.88)' : `rgba(10,4,20,${.18 + Math.max(0, Math.sin(TIME * 9)) * .1})`; g.fillRect(0, 0, SW, SH - 118);
}
function habibeKonus(n) {
  const S = (l, cb) => say(l, cb, 'habibe');
  if (P.final) return S(['Habibe Hoca|Işıklar geldi, dersler başlıyor. Yarın 08:30\'da sınıfta görmek istiyorum seni.', 'Habibe Hoca|...Laptopunu da şarj et.']);
  if (!yasayan()) return S(['Habibe Hoca|Yaratıkların ayakta duramıyor. Bitkin öğrenciyle sınav olmaz. Git dinlen, gel.']);
  const ilk = !n.gordu; n.gordu = 1;
  S(ilk ? [tf("{0}|Siz... Habibe Hoca?!", P.ad), 'Habibe Hoca|Şaşırdın mı? TEAM FF\'yi ben topladım. Bütünlemeci, Uzatmalı, Dokuzuncu Dönem... Hepsi benim öğrencim.',
    'Habibe Hoca|Elektriği kestik ki kimse kaçamasın. Bu gece kampüsteki herkes FİNAL olacak!', tf("{0}|Hocam, saat gece ikiyi geçti...", P.ad), 'Habibe Hoca|Sınav saati benim için her zaman uygundur.',
    ...(P.gofret ? ['Köpük|Hav! Bu kadını tanıyorum. Bana bir kere "köpekler derse giremez" dedi. Kişisel bir mesele bu.'] : []),
    'Habibe Hoca|Yaratıklarını çıkar. Kitaplar kapalı, telefonlar sessizde. Başla!']
    : ['Habibe Hoca|Yine mi sen? Bütünlemeye mi kaldın? Güzel. Kitaplar kapalı. Başla!'], () => habibeSavas(n));
}
function habibeSavas(n) {
  n.fighting = true; muzik('boss');
  const t = [make('profesor', 22), make('devamsiz', 22), make('lamba', 23), make('fiber', 23), make('final', 26)];
  beginTrans(() => battle(t, 'Habibe Hoca', {
    npc: n, kk: 1000, boss: 'habibe', giris: 'Habibe Hoca Profesör Baykuş yaratığını çıkardı! Işıklar titriyor...', kazan: (cb) => {
      n.beaten = true; P.final = 1; efekt('rozet'); sarsinti(1, 'normal');
      say(['Habibe Hoca|...', 'Habibe Hoca|Pekâlâ. Geçtin. Hem de yüksek notla.', 'Habibe Hoca|Şalter arkadaki kitaplığın içinde. Aç bakalım.', '*KLAK!*', 'DK\'nın bütün ışıkları yandı. Bütün kampüsün ışıkları yandı!',
        tf("{0}|Laptop bende, proje bende, ışıklar geldi. Gidiyorum hocam!", P.ad), 'Habibe Hoca|Dur bakalım! Devamsızlık listesinde adın yok. Yarın 08:30, ilk ders.', `${P.ad}|...`,
        ...(P.gofret ? ['Köpük|Hav! Kazandık! Kampüs kurtuldu! Şimdi... simit var mı?'] : [])], () => { cb(); sonAc(); }, 'habibe');
    },
  }));
}
// final sonrası: jenerik
let SON = null;
function sonAc() { SON = { t: 0 }; mode = 'son'; muzik('baslik'); kaydet(); }
function updSon(dt) { SON.t += dt; if (SON.t > 2 && (pressed('a') || pressed('b'))) { SON = null; mode = 'world'; muzik('gece'); } }
function drawSon() {
  g.fillStyle = '#07060c'; g.fillRect(0, 0, SW, SH);
  const a = Math.min(1, SON.t / 1.5); g.globalAlpha = a;
  drawLogo(SW / 2, 10, 220); text('LIGHTS OUT', SW / 2, 100, '#f4ecd8', 14, 'center');
  text('Bölüm 1 · Gece Vardiyası · BİTTİ', SW / 2, 124, '#f4ecd8', 18, 'center');
  const sat = [tf("{0} kampüsün ışıklarını geri getirdi.", P.ad), tf("Takım: {0}", team.map((c) => c.name).join(', ')), tf("Yakalanan tür: {0} · Başarım: {1}", Object.keys(P.yak || {}).length, Object.keys(P.basarim || {}).length), '', 'Web Design dönem projesi · Işık Üniversitesi', 'Harita: © OpenStreetMap (ODbL) · Şile Hikâyeleri', 'Grafik ve ses: Ninja Adventure (CC0) · Font: Pixelify Sans (OFL)'];
  sat.forEach((s, i) => { g.globalAlpha = Math.max(0, Math.min(1, (SON.t - 1 - i * .4) / .8)); text(s, SW / 2, 170 + i * 26, i < 3 ? '#cfe6ff' : '#8d84a0', 15, 'center'); });
  g.globalAlpha = SON.t > 4 ? .5 + Math.sin(TIME * 4) * .5 : 0; text('Space: kampüse dön (oyun devam ediyor)', SW / 2, SH - 34, '#ffd98a', 13, 'center');
  g.globalAlpha = 1;
}

// ---------- online lobi (menüde): kur / katıl, hazır ol, birlikte başla ----------
const LOBI = { hazir: false, secim: null, key: '', girdi: false, basladi: false };
const OYUNDA = (m) => !['menu', 'intro', 'yukle'].includes(m);
const lobiAcik = () => menu.classList.contains('acik') && menuPanel.dataset.lobi === '1';
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const dugme = (t, f, cls) => { const b = el('button', t, cls); b.onclick = f; return b; };
function onlinePanel(kod) {
  menuPanel.dataset.lobi = ''; LOBI.key = '';
  if (ON.rol) return lobiCiz();
  menuPanel.innerHTML = tf("<h3>Online · 2 kişi</h3><p>Lobiyi kuran <b>host</b> olur: hikâyeyi, yolu, konuşmaları ve savaşları o başlatır. Arkadaşın linkle gelir, ikiniz de <b>Hazır</b> deyince birlikte en baştan (ya da host'un kaydından) başlarsınız. Savaşta rakip <b>2 yaratık</b> çıkarır, herkes kendi hamlesini seçer.</p>");
  const durum = el('p');
  const hata = (e) => { durum.textContent = '⚠ ' + (e.message || e); durum.style.color = '#ff9a8a'; };
  menuPanel.append(dugme('Lobi kur (host ol)', async (e) => { e.target.disabled = true; durum.textContent = 'Lobi kuruluyor...'; try { await lobiKur(); Object.assign(LOBI, { hazir: false, secim: null, girdi: false, basladi: false }); lobiCiz(); } catch (er) { hata(er); e.target.disabled = false; } }));
  const sat = el('div', null, 'yuva'), inp = el('input'); inp.placeholder = 'KOD'; inp.maxLength = 4; inp.value = (kod || '').toUpperCase();
  inp.style.cssText = 'width:96px;font:inherit;font-size:20px;text-transform:uppercase;text-align:center;padding:6px';
  const katil = async () => { durum.style.color = ''; durum.textContent = 'Bağlanıyor...'; try { await lobiKatil(inp.value); Object.assign(LOBI, { hazir: false, secim: null, girdi: false }); lobiCiz(); } catch (er) { hata(er); } };
  sat.append(inp, dugme('Katıl ▶', katil)); menuPanel.append(sat, durum);
  if (kod) katil();
}
function lobiCiz() {
  menuPanel.dataset.lobi = '1'; menuPanel.innerHTML = '';
  const K = ON.karsi;
  menuPanel.append(el('h3', tf("🌐 Lobi {0}", ON.kod)));
  if (ON.hata) { const p = el('p', '⚠ ' + ON.hata); p.style.color = '#ff9a8a'; menuPanel.append(p); }
  if (ON.rol === 'host') {
    const link = lobiLink(), sat = el('div', null, 'yuva'), inp = el('input'); inp.readOnly = true; inp.value = link; inp.style.cssText = 'flex:1;font:inherit;padding:6px';
    sat.append(inp, dugme('Kopyala', (e) => { navigator.clipboard?.writeText(link); e.target.textContent = 'Kopyalandı ✓'; })); menuPanel.append(el('p', 'Bu linki arkadaşına yolla (ya da kodu söyle):'), sat);
    if (yerelLink()) menuPanel.append(el('p', 'Not: oyun şu an bu bilgisayarda (localhost) açık. Link arkadaşında açılmaz. Oyunu GitHub linkinden açıp lobiyi orada kur. Kod yine de çalışır: arkadaşın oyunun GitHub sayfasında Online > Katıl\'a bu kodu yazabilir.'));
    const ark = !ON.bagli ? '⏳ bekleniyor...' : !K?.hazir ? tf("{0} bağlandı, karakter seçiyor...", K?.ad || 'Arkadaşın') : `${K.ad} ✓ HAZIR`;
    menuPanel.append(el('p', tf("👑 Sen (host)   ·   👤 {0}", ark)));
    const son = +localStorage.getItem('kampus2d-son') || 1, sd = kayitOku(son), hazir = ON.bagli && K?.hazir;
    const yeni = dugme('▶ Birlikte YENİ OYUN', () => { LOBI.basladi = true; menuPanel.dataset.lobi = ''; yuvaSec('yeni'); }); yeni.disabled = !hazir;
    const dev = dugme(sd ? tf("▶ Birlikte devam: {0}", sd.P.ad) : 'Kayıt yok', () => { LOBI.basladi = true; menuPanel.dataset.lobi = ''; oyunaGir(son); }); dev.disabled = !hazir || !sd;
    menuPanel.append(yeni, dev);
    if (!hazir) menuPanel.append(el('p', 'Arkadaşın "Hazırım" deyince başlatabilirsin.'));
  } else {
    if (!ON.bagli) menuPanel.append(el('p', '⏳ Host\'a bağlanılıyor...'));
    else menuPanel.append(el('p', tf("👑 Host: {0}{1}", K?.ad || '...', K?.basladi ? (OYUNDA(K.mode) ? ' · oyunda' : ' · hikâyeyi başlatıyor...') : ' · lobide')));
    if (!LOBI.secim) {
      menuPanel.append(el('p', 'Hangi karakterle geleceksin?'));
      for (const s of [1, 2, 3]) { const d = kayitOku(s); if (d) menuPanel.append(dugme(tf("Yuva {0}: {1}", s, yuvaOzet(d)), () => { LOBI.secim = { tur: 'kayit', slot: s, ad: d.P.ad, look: d.P.look }; lobiCiz(); })); }
      menuPanel.append(dugme('+ Yeni karakter oluştur', () => { menu.classList.remove('acik'); olusturAc({ bitti: (L, ad) => { LOBI.secim = { tur: 'yeni', ad, look: L }; menu.classList.add('acik'); lobiCiz(); } }); }));
    } else {
      menuPanel.append(el('p', tf("Karakterin: {0} ({1})", LOBI.secim.ad, LOBI.secim.tur === 'yeni' ? 'yeni, ilk yaratığını oyunda seçeceksin' : 'kendi kaydın')));
      if (!LOBI.hazir) menuPanel.append(dugme('✓ HAZIRIM', () => { LOBI.hazir = true; lobiCiz(); }), dugme('Değiştir', () => { LOBI.secim = null; lobiCiz(); }));
      else menuPanel.append(el('p', '✓ Hazırsın. Host başlatınca otomatik oyuna gireceksin.'), dugme('Hazır değilim', () => { LOBI.hazir = false; lobiCiz(); }));
    }
  }
  menuPanel.append(dugme('Lobiden çık', () => { lobiKapat(); menuPanel.dataset.lobi = ''; onlinePanel(); }, 'sil'));
}
function lobiSenk() { // menüdeyken her kare
  if (!ON.rol) return;
  if (ON.rol === 'host') ON.durum = { ad: (P.ad && P.ad !== 'Sen' ? P.ad : null) || kayitOku(+localStorage.getItem('kampus2d-son') || 1)?.P.ad || 'Host', mode, basladi: LOBI.basladi };
  else {
    ON.durum = { ad: LOBI.secim?.ad || '...', look: LOBI.secim?.look, hazir: LOBI.hazir, lider: null, li: -1 };
    if (LOBI.hazir && !LOBI.girdi && ON.karsi?.basladi && (OYUNDA(ON.karsi.mode) || (ON.karsi.mode === 'intro' && LOBI.secim?.tur === 'yeni'))) misafirBasla();
  }
  const key = JSON.stringify([ON.bagli, ON.karsi?.ad, ON.karsi?.hazir, ON.karsi?.basladi, ON.karsi?.mode === 'menu', OYUNDA(ON.karsi?.mode), ON.hata]);
  if (key !== LOBI.key && lobiAcik()) { LOBI.key = key; lobiCiz(); }
}
// misafir oyuna girer: host'un yanına
async function misafirBasla() {
  LOBI.girdi = true; const S = LOBI.secim, K = ON.karsi;
  if (S.tur === 'kayit') { await oyunaGir(S.slot); dlg = null; }
  else {
    SLOT = [1, 2, 3].find((s) => !kayitOku(s)) || 0; if (SLOT) localStorage.setItem('kampus2d-son', SLOT);
    oyuncuCiz(S.look);
    yukle({ P: { x: K.gx ?? K.x ?? BASLA[0], y: K.gy ?? K.y ?? BASLA[1], dir: 'down', skin: 'oyuncu', look: S.look, ad: S.ad, ogr: { savas: 1, kart: 1, yakala: 1 } }, team: [], yurt: [], inv: { kart: 5, kk: 0, simit: 3 }, npc: {} });
    oyuncuCiz(S.look); gez = null; P.gizli = false; menu.classList.remove('acik'); mode = 'world'; cv.focus(); muzik('gece');
  }
  if (K.gx != null) { P.x = P.fx = K.gx; P.y = P.fy = K.gy; }
  takipSnap(); menuPanel.dataset.lobi = '';
  if (K.mode === 'intro' && S.tur === 'yeni') introBasla(); // host hikâyeyi baştan başlattı: misafir de açılışı izler
  else toast(tf("🌐 {0} ile oyundasın! Serbestçe gezebilirsin.", K.ad));
  gonder({ t: 'merhaba', ad: P.ad });
}
// misafirin ilk yaratığı: host'unki gelince (ya da host kayıttan başladıysa hemen) seçer
function misafirBaslangic() {
  if (team.length || ch || dlg || mode !== 'world' || !ON.karsi?.takim) return;
  say([tf("Bekçi|{0} yaratığını aldı. Sen de boş gezme evlat, al birini!", ON.karsi.ad)], () => choose('Hangisini alıyorsun?', ['mangal', 'semender', 'sarmasik'].map((k) => ({ label: `${SPECIES[k].ad} (${SPECIES[k].tip})`, value: k })), (k) => {
    const c = make(k, 5); team.push(c); yakalandi(k); P.starter = k; kaydet(); say([tf("{0} artık seninle! Savaşlarda yanında olacak.", c.name)]);
  }, { cancel: false, preview: true }), 'bekci');
}

// ayarlar ekranı: menüden de telefondan da açılır
const ayarEkran = document.getElementById('ayar-ekran');
let ayarGeri = null;
// dil değişince sayfa yeniden açılır (oyundaysa önce kaydedilir: beforeunload)
function dilDegis(v) { if (v === DIL) return; AYAR.dil = v; localStorage.setItem('kampus2d-ayar', JSON.stringify(AYAR)); location.reload(); }
function ayarAc(geri) {
  ayarGeri = geri || null; ayarEkran.classList.add('acik');
  const govde = document.getElementById('ayar-govde'); govde.innerHTML = '';
  const satir = (ad, el) => { const e = document.createElement('div'); e.className = 'et'; e.textContent = ad; govde.append(e, el); };
  const kaydirici = (k) => { const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = AYAR[k]; r.oninput = () => { AYAR[k] = +r.value; ayarUygula(); if (k === 'efekt') efekt('sec', .6); }; return r; };
  const secim = (k, ops) => { const d = document.createElement('div'); d.className = 'sec'; ops.forEach(([v, ad]) => { const b = document.createElement('button'); b.className = 'hap' + (AYAR[k] === v ? ' on' : ''); b.textContent = ad; b.onclick = () => { AYAR[k] = v; ayarUygula(); ayarAc(ayarGeri); }; d.append(b); }); return d; };
  const sesD = document.createElement('div'); sesD.className = 'sec';
  for (const [v, ad] of [[true, 'Açık'], [false, 'Kapalı']]) { const b = document.createElement('button'); b.className = 'hap' + (sesAcik() === v ? ' on' : ''); b.textContent = ad; b.onclick = () => { if (sesAcik() !== v) sesAcKapa(); ayarAc(ayarGeri); }; sesD.append(b); }
  satir('Ses (N)', sesD);
  satir('Müzik', kaydirici('muzik')); satir('Efektler', kaydirici('efekt'));
  satir('Yazı hızı', secim('hiz', [[0, 'Yavaş'], [1, 'Normal'], [2, 'Hızlı'], [3, 'Anında']]));
  satir('Ekran', secim('ekran', [['piksel', 'Piksel net'], ['sigdir', 'Ekrana sığdır']]));
  satir('Mini harita', secim('mini', [[1, 'Açık'], [0, 'Kapalı']]));
  satir('Hedef oku', secim('ok', [[1, 'Açık'], [0, 'Kapalı']]));
  satir('Gece efekti', secim('gece', [[1, 'Açık'], [0, 'Kapalı']]));
  const dilD = document.createElement('div'); dilD.className = 'sec';
  for (const [v, ad] of [['tr', 'Türkçe'], ['en', 'English']]) { const b = document.createElement('button'); b.className = 'hap' + (DIL === v ? ' on' : ''); b.textContent = ad; b.onclick = () => dilDegis(v); dilD.append(b); }
  satir('Dil / Language', dilD);
  document.getElementById('ayar-kapat').onclick = () => { ayarEkran.classList.remove('acik'); cv.focus(); const cb = ayarGeri; ayarGeri = null; cb && cb(); };
}

// ---------- döngü ----------
function update(dt) {
  if (ed) { TIME += dt; updEditor(dt); return; }
  if (editorIzin() !== yardimIz) { yardimIz = !yardimIz; YARDIM.textContent = YARDIM_TR + (yardimIz ? ' · F2 editör' : ''); } // editör ipucu yalnızca izinli adla
  TIME += dt; warnT = Math.max(0, warnT - dt);
  if (TOAST && (TOAST.t -= dt) <= 0) TOAST = null;
  if (mode === 'yukle') return;
  if (mode === 'menu') { lobiSenk(); if (gez) { gez.x += dt * 38; if (gez.x > W * TP - SW - 200) gez.x = NIZAMIYE.x * TP - 200; gez.y = clamp(gez.y + Math.sin(TIME * .15) * dt * 12, 0, HD * TP - SH); } return; }
  if (pressed('ses')) toast(sesAcKapa() ? 'Ses açık 🔊' : 'Ses kapalı 🔇'); // N her ekranda çalışır
  if (FADE) { FADE.t += dt; if (!FADE.oldu && FADE.t >= .22) { FADE.oldu = true; FADE.cb(); } if (FADE.t >= .45) FADE = null; return; }
  if (mode === 'trans') { transT += dt; if (transT >= .9) { mode = 'x'; transCb(); } return; }
  kayitT = Math.max(0, kayitT - dt);
  onlineGuncelle(dt);
  if (mode === 'battle') return updBattle(dt);
  if (mode === 'evrim') return updEvrim(dt);
  if (mode === 'son') return updSon(dt);
  if (mode === 'arsiv') return updArsiv();
  if (mode === 'telefon') return updTelefon(dt);
  if (mode === 'intro') return updIntro(dt);
  if (mode === 'izle') { if (ch) updChoice(); return; }
  if (mode === 'olta') return updOlta(dt);
  if (mode === 'ayar') return;
  if (dlg) return updDialog(dt);
  if (ch) return updChoice();
  if (bubble) { bubble.t -= dt; if (bubble.t <= 0) { const cb = bubble.cb; bubble = null; cb(); } return; }
  if (yuru) return updYuru(dt);
  if ((basKT += dt) > .5) { basKT = 0; basarimKontrol(); }
  updWorld(dt);
}
// ekran sarsıntısı + parçacıklar (FF bir rakibi bitirince büyük, normal galibiyette küçük)
let SARS = null, PARCA = [];
function sarsinti(t, tur) {
  SARS = { t, max: t, guc: tur === 'ff' ? 16 : 6, tur };
  efekt(tur === 'ff' ? 'bayil' : 'guclu', 1);
  if (tur === 'ff') efekt('gizem', .8);
  const n = tur === 'ff' ? 70 : 24;
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 80 + Math.random() * (tur === 'ff' ? 420 : 200);
    PARCA.push({ x: SW / 2 + 120, y: 130, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, max: .7 + Math.random() * .8, c: tur === 'ff' ? (Math.random() < .3 ? '#ff2030' : '#120818') : ['#ffd98a', '#fff', '#ff9a3c'][i % 3], r: 3 + Math.random() * 5 }); }
}
function drawEfekt(dt) {
  if (SARS) {
    const k = SARS.t / SARS.max;
    if (SARS.tur === 'ff') { g.fillStyle = `rgba(${(TIME * 20 | 0) % 2 ? '120,0,20' : '0,0,0'},${.45 * k})`; g.fillRect(0, 0, SW, SH); }
    else { g.fillStyle = `rgba(255,255,255,${.35 * k * k})`; g.fillRect(0, 0, SW, SH); }
    if ((SARS.t -= dt) <= 0) SARS = null;
  }
  for (const p of PARCA) { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.max(0, 1 - p.t / p.max); g.fillStyle = p.c; g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
  g.globalAlpha = 1; PARCA = PARCA.filter((p) => p.t < p.max);
}
function draw() {
  g.imageSmoothingEnabled = false;
  const sx = SARS ? (Math.random() - .5) * SARS.guc * (SARS.t / SARS.max) * 2 : 0, sy = SARS ? (Math.random() - .5) * SARS.guc * (SARS.t / SARS.max) * 2 : 0;
  g.save(); g.translate(sx, sy);
  try { draw0(); drawEfekt(sonDt); } finally { g.restore(); if (mode !== 'menu' && mode !== 'yukle') drawBasarim(sonDt); }
}
function draw0() {
  if (mode === 'yukle') { g.fillStyle = '#120e18'; g.fillRect(0, 0, SW, SH); return; }
  if (mode === 'menu') { drawWorld(); g.fillStyle = 'rgba(10,8,20,.35)'; g.fillRect(0, 0, SW, SH); return; }
  if (mode === 'trans') return drawTrans();
  if (mode === 'battle') { drawBattle(); if (ch) drawChoice(); return; }
  if (mode === 'telefon') { drawWorld(); drawTelefon(); return; }
  if (mode === 'intro') { drawWorld(); drawIntroUst(); return; }
  if (mode === 'olta') { drawWorld(); drawOlta(); return; }
  if (mode === 'izle') { drawIzle(); if (ch) drawChoice(); onlineHUD(); return; }
  if (mode === 'arsiv') { drawArsiv(); if (dlg) { const [sp, s] = splitLine(dlg.lines[dlg.i]); msgBox(sp, s, dlg.shown); } if (ch) drawChoice(); return; }
  if (mode === 'son') { drawSon(); return; }
  if (mode === 'evrim') { drawEvrim(); if (dlg) { const [sp, s] = splitLine(dlg.lines[dlg.i]); msgBox(sp, s, dlg.shown); } return; }
  drawWorld();
  if (!ed && !gez && !showMap && mode === 'world') { if (AYAR.mini && !icerde()) drawMiniHarita(); if (!misafirMi()) drawGorev(); }
  if (ed) drawEditor();
  if (showMap) drawMap();
  if (ch) drawChoice();
  if (dlg) { const [sp, s] = splitLine(dlg.lines[dlg.i]), nn = sp && npcs.find((n) => n.ad === sp); msgBox(sp, s, dlg.shown, sp === P.ad ? 'oyuncu' : nn ? (nn.egitmen ? nn.skin : nn.id) : dlg.face); }
  if (mode === 'world' && !ed) onlineHUD();
  if (FADE) { g.fillStyle = `rgba(0,0,0,${1 - Math.abs(FADE.t - .22) / .23})`; g.fillRect(0, 0, SW, SH); }
  if (TOAST) { g.font = FONT(15); const w = g.measureText(TOAST.m).width + 30; g.globalAlpha = Math.min(1, TOAST.t * 3); g.fillStyle = 'rgba(18,14,24,.88)'; g.fillRect(SW / 2 - w / 2, 12, w, 30); text(TOAST.m, SW / 2, 18, '#ffd98a', 15, 'center'); g.globalAlpha = 1; }
  if (kayitT > 0 && !ed) { g.globalAlpha = Math.min(1, kayitT * 2); g.fillStyle = '#120e18cc'; g.fillRect(8, 66, 98, 24); text('kaydedildi', 16, 70, '#cfe8a0', 14); g.globalAlpha = 1; }
}
let basKT = 0, sonDt = 0;
let last = performance.now();
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; sonDt = dt; update(dt); draw(); just.clear(); requestAnimationFrame(loop); }
function fit() {
  const s = Math.min(innerWidth / SW, (innerHeight - 24) / SH);
  const k = AYAR.ekran === 'sigdir' || s < 1 ? s : Math.floor(s * 2) / 2;
  cv.style.width = SW * k + 'px'; cv.style.height = SH * k + 'px';
}
addEventListener('resize', fit); fit();
requestAnimationFrame(loop);
ayarUygula();
menuAc();
window.__k2 = { ON, get ortak() { return B?.ortak; },  get INTRO() { return INTRO; }, get ch() { return ch; }, get dlg() { return dlg; }, P, team, yurt, inv, F, D, gorev, get OL() { return OL; }, oltaAt, get yuru() { return yuru; }, hocaSavas, telefon, mezunKontrol, tirman, kaydet, kayitOku, evrimKontrol, get EV() { return EV; }, make, MOVES, SPECIES, npcs, KAPILAR, startWild, get B() { return B; }, get mode() { return mode; }, step(dt = 1 / 60) { sonDt = dt; update(dt); draw(); just.clear(); } };
