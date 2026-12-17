// Ses: müzik (döngülü, geçişli) + kısa efektler. Ninja Adventure ses paketi (CC0).
const KOK = '../assets/2d/ninja/Audio/';
const MUZIK = {
  gece: 'Musics/13 - Mystical.ogg',
  savas: 'Musics/17 - Fight.ogg',
  egitmen: 'Musics/28 - Tension.ogg',
  boss: 'Musics/34  - Fight.ogg',
  kantin: 'Musics/27 - Chill.ogg',
  gizli: 'Musics/22 - Dream.ogg',
  baslik: 'Musics/1 - Adventure Begin.ogg',
};
const EFEKT = {
  sec: 'Sounds/Menu/Move1.wav', tamam: 'Sounds/Menu/Accept.wav', iptal: 'Sounds/Menu/Cancel.wav',
  vur: 'Sounds/Hit & Impact/Hit1.wav', guclu: 'Sounds/Hit & Impact/Impact.wav', kacir: 'Sounds/Whoosh & Slash/Whoosh.wav',
  buyu: 'Sounds/Magic & Skill/Magic1.wav', iyiles: 'Sounds/Magic & Skill/Heal.wav', durum: 'Sounds/Magic & Skill/Strange.wav',
  firlat: 'Sounds/Whoosh & Slash/Launch.wav', sallan: 'Sounds/Jump & Bounce/Bounce.wav', para: 'Sounds/Bonus/Coin.wav',
  unlem: 'Sounds/Alert/Alert.wav', zipla: 'Sounds/Jump & Bounce/Jump.wav', bayil: 'Sounds/Hit & Impact/Impact3.wav',
  yakala: 'Jingles/Success1.wav', seviye: 'Jingles/LevelUp1.wav', evrim: 'Jingles/Success3.wav', gizem: 'Jingles/Secret1.wav',
  kaybet: 'Jingles/GameOver.wav', rozet: 'Jingles/Success4.wav', kayit: 'Sounds/Bonus/Bonus.wav',
  hav: 'Sounds/Creature/Dog.wav', su: 'Sounds/Elemental/Water1.wav', damla: 'Sounds/Elemental/WaterDrop.wav',
};
let acik = localStorage.getItem('kampus2d-ses') !== '0', hazir = false, simdiki = null, sonraki = null, el = null;
const SEV = { muzik: 1, efekt: 1 }; // ayarlardan ses seviyeleri (0-1)
export function sesSeviye(m, e) { SEV.muzik = m; SEV.efekt = e; if (el) el.volume = 0.45 * m; }
const onbellek = {};
// tarayıcılar ses için bir kullanıcı hareketi ister: ilk tuş/tıkta açılır
export function kilidiAc() { if (hazir) return; hazir = true; if (sonraki) muzik(sonraki); }
addEventListener('keydown', kilidiAc, { once: false });
addEventListener('pointerdown', kilidiAc, { once: false });

export function muzik(ad) {
  sonraki = ad;
  if (!hazir || !acik || simdiki === ad) return;
  const eski = el; simdiki = ad;
  if (eski) { const e = eski; let v = e.volume; const t = setInterval(() => { v -= 0.08; if (v <= 0) { clearInterval(t); e.pause(); } else e.volume = v; }, 40); }
  if (!ad) { el = null; return; }
  el = new Audio(KOK + MUZIK[ad]); el.loop = true; el.volume = 0;
  el.play().catch(() => {});
  const yeni = el, hedef = 0.45 * SEV.muzik; let v = 0; const t = setInterval(() => { v = Math.min(hedef, v + 0.05); yeni.volume = v; if (v >= hedef) clearInterval(t); }, 40);
}
export function efekt(ad, ses = 0.6) {
  if (!hazir || !acik || !EFEKT[ad]) return;
  const a = (onbellek[ad] ||= new Audio(KOK + EFEKT[ad])).cloneNode(); a.volume = ses * SEV.efekt; a.play().catch(() => {});
}
export function sesAcKapa() {
  acik = !acik; localStorage.setItem('kampus2d-ses', acik ? '1' : '0');
  if (!acik) { const s = sonraki; if (el) el.pause(); el = null; simdiki = null; sonraki = s; } else muzik(sonraki);
  return acik;
}
export const sesAcik = () => acik;
