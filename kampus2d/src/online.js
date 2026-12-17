// Online (2 kişi): lobiyi kuran HOST'tur, dünyayı ve savaşı o yönetir, yolu o belirler.
// Misafir linkle katılır, host'un arkasından yürür; savaşta kendi yaratığının hamlesini seçer.
// Taşıma: P2P (PeerJS / WebRTC). Sunucu gerekmez: oyun GitHub Pages'ta dursa bile link yollayıp oynanır.
//   PeerJS'in ücretsiz genel sunucusu yalnızca iki tarayıcıyı tanıştırır, oyun verisi doğrudan iki oyuncu arasında akar.
//   ?role ile açılırsa eski yol: tools/serve.py içindeki /api/lobi rölesi (internet yokken aynı Wi-Fi'da).
export const ON = { rol: null, kod: null, bagli: false, karsi: null, durum: null, hata: null, gelen: [], giden: [], tasima: null };
// Oyunun yayın adresi (GitHub Pages). Yerelden (localhost) lobi kurulursa davet linki buraya yönlenir.
export const YAYIN_URL = 'https://erenercin.github.io/wd-final/kampus2d/';

const ROLE = new URLSearchParams(location.search).has('role');
const PID = (k) => 'isikta-karanlik-kampus-' + k;
const yeniKod = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVYZ23456789'[Math.random() * 29 | 0]).join('');
let peer = null, conn = null, son = 0, dongu = null;

async function peerYukle() {
  if (window.Peer) return;
  await new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = ok; s.onerror = () => no(new Error('Online modülü yüklenemedi. İnternet bağlantını kontrol et.')); document.head.append(s);
  });
}
const acik = (p) => new Promise((ok, no) => { p.on('open', ok); p.on('error', no); });
function bagla(c) {
  conn = c; son = Date.now();
  c.on('data', (m) => {
    son = Date.now();
    if (m?.t === 'durum') ON.karsi = m.d;
    else if (m?.t === 'olay') ON.gelen.push(m.o);
    else if (m?.t === 'dolu') { ON.hata = 'Lobi dolu (2 kişilik).'; }
  });
  c.on('close', () => { if (conn === c) conn = null; ON.bagli = false; });
}
function baslatDongu() {
  clearInterval(dongu);
  dongu = setInterval(() => {
    if (ON.tasima === 'role') return;
    if (conn?.open) {
      try { conn.send({ t: 'durum', d: ON.durum }); for (const o of ON.giden.splice(0)) conn.send({ t: 'olay', o }); } catch { /* kopukken sessiz */ }
    }
    ON.bagli = !!conn?.open && Date.now() - son < 5000;
  }, 100);
}
export async function lobiKur() {
  lobiKapat();
  if (ROLE) return roleKur();
  await peerYukle();
  for (let deneme = 0; deneme < 4; deneme++) {
    const kod = yeniKod(), p = new window.Peer(PID(kod));
    try { await acik(p); } catch (e) { p.destroy(); if (e?.type === 'unavailable-id') continue; throw new Error('Lobi kurulamadı: ' + (e?.type || e)); }
    peer = p;
    p.on('connection', (c) => {
      if (conn?.open) { c.on('open', () => { c.send({ t: 'dolu' }); setTimeout(() => c.close(), 400); }); return; }
      c.on('open', () => bagla(c));
    });
    p.on('disconnected', () => { try { p.reconnect(); } catch { /* */ } });
    Object.assign(ON, { rol: 'host', kod, bagli: false, karsi: null, hata: null, gelen: [], giden: [], tasima: 'p2p' });
    baslatDongu(); return kod;
  }
  throw new Error('Lobi kodu bulunamadı, tekrar dene.');
}
export async function lobiKatil(kod) {
  kod = String(kod || '').trim().toUpperCase();
  if (kod.length !== 4) throw new Error('Kod 4 harfli olmalı.');
  lobiKapat();
  if (ROLE) return roleKatil(kod);
  await peerYukle();
  const p = new window.Peer(); peer = p;
  await acik(p);
  const c = p.connect(PID(kod), { reliable: true });
  await new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('Lobi bulunamadı. Kod doğru mu, arkadaşın lobide mi?')), 9000);
    c.on('open', () => { clearTimeout(t); ok(); });
    p.on('error', (e) => { clearTimeout(t); no(new Error(e?.type === 'peer-unavailable' ? 'Lobi bulunamadı. Kod doğru mu, arkadaşın lobide mi?' : 'Bağlanamadı: ' + (e?.type || e))); });
  });
  bagla(c);
  Object.assign(ON, { rol: 'misafir', kod, bagli: true, karsi: null, hata: null, gelen: [], giden: [], tasima: 'p2p' });
  baslatDongu();
}
export function lobiKapat() {
  clearInterval(dongu); dongu = null;
  try { conn?.close(); } catch { /* */ } try { peer?.destroy(); } catch { /* */ }
  conn = null; peer = null;
  Object.assign(ON, { rol: null, kod: null, bagli: false, karsi: null, durum: null, hata: null, gelen: [], giden: [], tasima: null });
}
export const gonder = (o) => { if (ON.rol) ON.giden.push(o); };
export function olaylar() { const g = ON.gelen; ON.gelen = []; return g; }
const yerel = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const lobiLink = () => `${yerel() && YAYIN_URL ? YAYIN_URL : location.origin + location.pathname}?lobi=${ON.kod}${ROLE ? '&role' : ''}`;
export const yerelLink = () => yerel() && !YAYIN_URL && !ROLE;

// ---- yedek taşıma: tools/serve.py rölesi (?role) ----
async function api(v) {
  const r = await fetch('/api/lobi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
  if (!r.ok) throw new Error('Sunucu online desteklemiyor (tools/serve.py ile aç).');
  return r.json();
}
async function roleKur() {
  const r = await api({ islem: 'kur' }); if (r.hata) throw new Error(r.hata);
  Object.assign(ON, { rol: 'host', kod: r.kod, bagli: false, karsi: null, hata: null, gelen: [], giden: [], tasima: 'role' }); roleDongu(); return r.kod;
}
async function roleKatil(kod) {
  const r = await api({ islem: 'katil', kod }); if (r.hata) throw new Error(r.hata);
  Object.assign(ON, { rol: 'misafir', kod, bagli: false, karsi: null, hata: null, gelen: [], giden: [], tasima: 'role' }); roleDongu();
}
let roleCalis = false;
async function roleDongu() {
  if (roleCalis) return; roleCalis = true;
  while (ON.rol && ON.tasima === 'role') {
    const ol = ON.giden; ON.giden = [];
    try {
      const r = await api({ islem: 'it', kod: ON.kod, kim: ON.rol, durum: ON.durum, olaylar: ol });
      if (r.hata) { ON.hata = r.hata; ON.bagli = false; } else { ON.karsi = r.karsi; ON.gelen.push(...(r.olaylar || [])); ON.bagli = !!r.bagli; ON.hata = null; }
    } catch (e) { ON.giden.unshift(...ol); ON.bagli = false; ON.hata = String(e.message || e); }
    await new Promise((r) => setTimeout(r, 100));
  }
  roleCalis = false;
}
