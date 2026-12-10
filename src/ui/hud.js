// HTML/CSS arayüz: can barı, envanter, hedef, toast, diyalog, boss barı, minimap, ekranlar.
import { ROADS, BUILDINGS, BOUNDS, KAHVE, WALLS } from '../world/layout.js';

const $ = (id) => document.getElementById(id);

export const ui = {
  dialogOpen: false,
  show(id) { $(id).classList.remove('hidden'); },
  hide(id) { $(id).classList.add('hidden'); },

  setHp(hp, max) { $('hp-fill').style.width = `${(hp / max) * 100}%`; },
  setWeapon(t) { $('inv-weapon').textContent = t; },
  setFis(n) { $('inv-fis').textContent = `Fiş: ${n}`; },
  setKey(t) {
    const el = $('inv-key');
    if (t) { el.textContent = t; el.classList.remove('hidden'); } else el.classList.add('hidden');
  },
  objective(t) {
    $('objective-text').textContent = t;
    const o = $('objective');
    o.animate([{ transform: 'translateX(-12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
  },
  prompt(html) {
    const el = $('prompt');
    if (!html) { el.classList.add('hidden'); return; }
    el.innerHTML = html; el.classList.remove('hidden');
  },
  toast(text, ms = 2200) {
    const el = $('toast');
    el.textContent = text; el.classList.add('show');
    clearTimeout(ui._tt); ui._tt = setTimeout(() => el.classList.remove('show'), ms);
  },
  hurt() {
    const el = $('hurt'); el.style.opacity = 1;
    clearTimeout(ui._ht); ui._ht = setTimeout(() => (el.style.opacity = 0), 160);
  },
  boss(name, f) {
    if (name == null) { ui.hide('boss'); return; }
    ui.show('boss'); $('boss-name').textContent = name; $('boss-fill').style.width = `${Math.max(0, f) * 100}%`;
  },

  // ---------- Diyalog ----------
  // lines: ["Kim|Metin", ...]
  dialog(lines, cb) {
    ui.dialogOpen = true;
    ui.show('dialog');
    let i = 0, typing = null, full = '';
    const nameEl = $('dialog-name'), textEl = $('dialog-text');
    const showLine = () => {
      const [who, txt] = lines[i].split('|');
      nameEl.textContent = who; full = txt; textEl.textContent = '';
      let k = 0;
      clearInterval(typing);
      typing = setInterval(() => {
        k += 2; textEl.textContent = full.slice(0, k);
        if (k >= full.length) { clearInterval(typing); typing = null; }
      }, 22);
    };
    const next = () => {
      if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; return; }
      i++;
      if (i >= lines.length) { close(); return; }
      showLine();
    };
    const onKey = (e) => {
      if (!['KeyE', 'Space', 'Enter'].includes(e.code)) return;
      e.preventDefault(); e.stopImmediatePropagation(); // oyun girdisine sızmasın
      if (!e.repeat) next();
    };
    const onClick = () => next();
    const close = () => {
      removeEventListener('keydown', onKey, true);
      $('dialog').removeEventListener('click', onClick);
      ui.hide('dialog'); ui.dialogOpen = false;
      // aynı tuş basışı oyunda etkileşimi tetiklemesin
      setTimeout(() => cb && cb(), 0);
    };
    addEventListener('keydown', onKey, true);
    $('dialog').addEventListener('click', onClick);
    showLine();
  },

  // ---------- Minimap ----------
  initMinimap() {
    const c = $('minimap'), g = c.getContext('2d');
    const W = c.width, H = c.height;
    const sx = W / (BOUNDS.maxX - BOUNDS.minX), sz = H / (BOUNDS.maxZ - BOUNDS.minZ);
    const tx = (x) => (x - BOUNDS.minX) * sx, tz = (z) => (z - BOUNDS.minZ) * sz;
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const b = base.getContext('2d');
    b.fillStyle = '#3d5c2e'; b.fillRect(0, 0, W, H);
    const col = { giris: '#bdb8ad', ust: '#e24b4a', orta: '#d4537e', alt: '#7fb83a', ara: '#ef9f27', ustIc: '#c8a072' };
    for (const [n, r] of Object.entries(ROADS)) {
      b.strokeStyle = col[n] || '#bbb'; b.lineWidth = Math.max(1, r.w * sx * 0.9); b.lineJoin = 'round';
      b.beginPath(); r.pts.forEach(([x, z], i) => (i ? b.lineTo(tx(x), tz(z)) : b.moveTo(tx(x), tz(z)))); b.stroke();
    }
    b.strokeStyle = '#9a978f'; b.lineWidth = 1;
    for (const [x1, z1, x2, z2] of WALLS) { b.beginPath(); b.moveTo(tx(x1), tz(z1)); b.lineTo(tx(x2), tz(z2)); b.stroke(); }
    for (const bd of BUILDINGS) {
      b.fillStyle = bd.id === 'dk' ? '#8a2a4a' : bd.id === 'hazirlik' ? '#c06a3a' : '#d8d2c4';
      b.fillRect(tx(bd.x - bd.w / 2), tz(bd.z - bd.d / 2), bd.w * sx, bd.d * sz);
    }
    b.fillStyle = '#6b4a2f'; b.fillRect(tx(KAHVE.x - 5), tz(KAHVE.z - 4), 10 * sx, 8 * sz);
    ui._mm = { g, base, tx, tz, W, H };
    g.drawImage(base, 0, 0);
  },
  drawMinimap(player, yaw, marks = []) {
    const m = ui._mm; if (!m) return;
    const { g, base, tx, tz } = m;
    g.drawImage(base, 0, 0);
    for (const mk of marks) {
      g.fillStyle = mk.color; g.fillRect(tx(mk.x) - 2, tz(mk.z) - 2, 4, 4);
    }
    const px = tx(player.pos.x), pz = tz(player.pos.z);
    g.save(); g.translate(px, pz); g.rotate(-player.facing + Math.PI);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -4); g.lineTo(3, 3); g.lineTo(-3, 3); g.closePath(); g.fill();
    g.restore();
  },
};
