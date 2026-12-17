// Dil: Türkçe (asıl metin kodda) / English (dil-en.js sözlüğü). Ayar: localStorage kampus2d-ayar.dil = 'tr' | 'en'.
// tr(s): ekranda gösterilen düz metni çevirir (sözlükte yoksa olduğu gibi döner).
// tf('… {0} …', a, b): şablonlu metin; Türkçede şablonu doldurur, İngilizcede İngilizce şablonu doldurur (argümanlar da çevrilir).
import SOZ from './dil-en.js';
let ayar = {}; try { ayar = JSON.parse(localStorage.getItem('kampus2d-ayar') || '{}'); } catch { /* bozuk ayar */ }
export const DIL = ayar.dil === 'en' ? 'en' : 'tr';
const EN = new Map(Object.entries(SOZ));
const cache = new Map();
const KENAR = /^([^\p{L}]*)(.*?)([^\p{L}\p{N}]*)$/su; // baştaki/sondaki ok, emoji, boşluk, noktalama
function coz(s) {
  let e = EN.get(s); if (e !== undefined) return e;
  const m = KENAR.exec(s);
  if (m && m[2] && (m[1] || m[3])) {
    if ((e = EN.get(m[2] + m[3])) !== undefined) return m[1] + e;
    if ((e = EN.get(m[1] + m[2])) !== undefined) return e + m[3];
    if ((e = EN.get(m[2])) !== undefined) return m[1] + e + m[3];
  }
  const x = /^(.+?)( [x×]\d+)$/s.exec(s); // Öğrenci Kartı x7
  if (x) { const b = tr(x[1]); if (b !== x[1]) return b + x[2]; }
  const p = /^(.+)'n?(ın|in|un|ün)$/s.exec(s); // Mangal'ın -> Grill's
  if (p) { const b = tr(p[1]); if (b !== p[1]) return b + "'s"; }
  if (/\bSv ?\d/.test(s)) return s.replace(/\bSv( ?\d)/g, 'Lv$1'); // seviye: Sv8 -> Lv8
  return s;
}
export function tr(s) {
  if (DIL !== 'en' || typeof s !== 'string' || !s) return s;
  let r = cache.get(s);
  if (r === undefined) { r = coz(s); if (cache.size > 20000) cache.clear(); cache.set(s, r); }
  return r;
}
export function tf(k, ...a) {
  let s = k;
  if (DIL === 'en') { const e = EN.get(k); if (e !== undefined) { s = e; a = a.map(tr); } }
  return s.replace(/\{(\d+)\}/g, (m, i) => (i < a.length ? String(a[i]) : m));
}
// HTML: sayfadaki ve sonradan eklenen metinleri çevirir
export function domCevir(kok) {
  if (DIL !== 'en') return;
  const yur = (n) => {
    if (n.nodeType === 3) { const t = n.data.trim(); if (t) { const c = tr(t); if (c !== t) n.data = n.data.replace(t, c); } return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    for (const a of ['placeholder', 'title']) if (n.hasAttribute(a)) n.setAttribute(a, tr(n.getAttribute(a)));
    n.childNodes.forEach(yur);
  };
  yur(kok);
  new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach(yur); }).observe(kok, { childList: true, subtree: true });
}
