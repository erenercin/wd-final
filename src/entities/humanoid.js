// Low-poly kutu insan. İleride GLTF modellerle değiştirilecek; arayüz aynı kalsın:
// root (Group), anim(dt, speed), swing(t 0..1), setHurt(f), die(t 0..1)
import * as THREE from 'three';
import { psxMat } from '../render/psx.js';

// Düşük poligon PS1 tarzı (Tomb Raider gibi): 6 kenarlı sivri uzuvlar, dokulu yüz.
function cyl(rt, rb, h, mat, sides = 6) {
  const g = new THREE.CylinderGeometry(rt, rb, h, sides);
  g.translate(0, -h / 2, 0); // tepe noktası pivot
  return new THREE.Mesh(g, mat);
}
function box(w, h, d, mat, y = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, y, 0);
  return new THREE.Mesh(g, mat);
}
const faceCache = {};
function faceTex(kind, skin) {
  const key = kind + skin;
  if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  g.fillStyle = '#' + skin.toString(16).padStart(6, '0'); g.fillRect(0, 0, 16, 16);
  if (kind === 'zombie') {
    g.fillStyle = '#2a1a12'; g.fillRect(3, 5, 4, 1); g.fillRect(9, 5, 4, 1);
    g.fillStyle = '#e8e04a'; g.fillRect(4, 6, 2, 2); g.fillRect(10, 6, 2, 2);
    g.fillStyle = '#3a0c0a'; g.fillRect(5, 11, 6, 3);
    g.fillStyle = '#8a1a12'; g.fillRect(6, 12, 2, 3); g.fillRect(11, 9, 1, 4);
  } else {
    g.fillStyle = '#3a2416'; g.fillRect(3, 5, 4, 1); g.fillRect(9, 5, 4, 1);
    g.fillStyle = '#ffffff'; g.fillRect(4, 7, 2, 2); g.fillRect(10, 7, 2, 2);
    g.fillStyle = '#1a1210'; g.fillRect(5, 7, 1, 2); g.fillRect(10, 7, 1, 2);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(7, 8, 2, 3);
    g.fillStyle = '#8a3a2e'; g.fillRect(6, 12, 4, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return (faceCache[key] = t);
}

export function makeHumanoid(c = {}) {
  const s = c.scale || 1;
  const skinCol = c.skin ?? 0xe0b48f;
  const mats = {
    skin: psxMat({ color: skinCol, noCache: true }),
    shirt: psxMat({ color: c.shirt ?? 0x3f5f8f, noCache: true }),
    pants: psxMat({ color: c.pants ?? 0x2d2d38, noCache: true }),
    hair: psxMat({ color: c.hair ?? 0x2a1c12, noCache: true }),
    shoe: psxMat({ color: c.shoe ?? 0x1b1b1b, noCache: true }),
    face: psxMat({ map: faceTex(c.zombie ? 'zombie' : 'human', skinCol), noCache: true }),
  };
  const root = new THREE.Group();
  const body = new THREE.Group(); // ölüm animasyonunda devrilen kısım
  root.add(body);
  body.scale.setScalar(s);
  const bulk = c.bulk || 1; // büyük zombi için kalın gövde

  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const pelvis = cyl(0.2 * bulk, 0.17 * bulk, 0.22, mats.pants); pelvis.position.y = 0.12; pelvis.scale.z = 0.7; hips.add(pelvis);
  const torso = cyl(0.31 * bulk, 0.2 * bulk, 0.62, mats.shirt); torso.position.y = 0.68; torso.scale.z = 0.62; hips.add(torso);
  const chest = new THREE.Group(); chest.position.y = 0.66; hips.add(chest);
  const neck = cyl(0.07, 0.08, 0.1, mats.skin); neck.position.y = 0.1; chest.add(neck);

  const head = new THREE.Group(); head.position.y = 0.06; chest.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.3), [mats.skin, mats.skin, mats.hair, mats.skin, mats.face, mats.hair]);
  skull.position.y = 0.19; head.add(skull);
  if (!c.bald) {
    const hairTop = box(0.33, 0.08, 0.33, mats.hair, 0.38); head.add(hairTop);
  }
  const jaw = cyl(0.14, 0.1, 0.06, mats.skin, 5); jaw.position.y = 0.03; jaw.scale.z = 0.9; head.add(jaw);

  // kol: omuz -> dirsek tek parça, sivrilen; el kutusu
  const limb = (x, y, parent, rTop, rBot, h, mat, endMat, endSize) => {
    const piv = new THREE.Group(); piv.position.set(x, y, 0); parent.add(piv);
    piv.add(cyl(rTop, rBot, h, mat));
    if (endMat) piv.add(box(endSize[0], endSize[1], endSize[2], endMat, -h - endSize[1] / 2 + 0.02));
    return piv;
  };
  const aw = 0.33 * bulk;
  const armL = limb(-aw, -0.02, chest, 0.085 * bulk, 0.055 * bulk, 0.6, mats.shirt, mats.skin, [0.09, 0.14, 0.11]);
  const armR = limb(aw, -0.02, chest, 0.085 * bulk, 0.055 * bulk, 0.6, mats.shirt, mats.skin, [0.09, 0.14, 0.11]);
  const legL = limb(-0.12, 0, hips, 0.11 * bulk, 0.065, 0.86, mats.pants, mats.shoe, [0.12, 0.1, 0.24]);
  const legR = limb(0.12, 0, hips, 0.11 * bulk, 0.065, 0.86, mats.pants, mats.shoe, [0.12, 0.1, 0.24]);
  legL.children[1].position.z = legR.children[1].position.z = 0.05;
  // el bağlantı noktası (silah buraya)
  const handR = new THREE.Group(); handR.position.set(0, -0.68, 0.02); armR.add(handR);

  // blob gölge
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45 * s, 8),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.09; root.add(shadow);

  let phase = 0;
  const zombie = !!c.zombie;
  const H = {
    root, body, head, chest, armL, armR, legL, legR, handR, mats,
    // speed: m/s
    anim(dt, speed) {
      phase += dt * (2 + speed * 1.7);
      const amp = Math.min(1, speed / 4) * 0.75;
      legL.rotation.x = Math.sin(phase) * amp;
      legR.rotation.x = -Math.sin(phase) * amp;
      hips.position.y = 0.95 + Math.abs(Math.cos(phase)) * amp * 0.06;
      if (zombie) {
        armL.rotation.x = -1.35 + Math.sin(phase * 0.5) * 0.15;
        armR.rotation.x = -1.4 + Math.cos(phase * 0.5) * 0.15;
        chest.rotation.x = 0.15; head.rotation.z = Math.sin(phase * 0.3) * 0.25;
      } else if (!H.busyArms) {
        armL.rotation.x = -Math.sin(phase) * amp * 0.8;
        armR.rotation.x = Math.sin(phase) * amp * 0.8;
      }
    },
    // balta savuruşu: t 0..1
    swing(t) {
      H.busyArms = t > 0 && t < 1;
      if (!H.busyArms) { chest.rotation.y = 0; return; }
      // kaldır (0-0.3) -> indir (0.3-0.6) -> toparla
      let a;
      // negatif x = kol öne/yukarı; -3.3 başın üstü, -0.7 önde aşağı
      if (t < 0.3) a = -3.3 * (t / 0.3);
      else if (t < 0.55) a = -3.3 + 2.6 * ((t - 0.3) / 0.25);
      else a = -0.7 * (1 - (t - 0.55) / 0.45);
      armR.rotation.x = a; armR.rotation.z = -0.15;
      armL.rotation.x = a * 0.6;
      chest.rotation.y = t < 0.3 ? 0.35 * (t / 0.3) : 0.35 * (1 - (t - 0.3) / 0.7);
    },
    // zombi saldırı hazırlığı (kolları kaldır) t 0..1
    windup(t) {
      armL.rotation.x = -1.35 - t * 1.2; armR.rotation.x = -1.4 - t * 1.2;
      chest.rotation.x = 0.15 - t * 0.35;
    },
    setHurt(f) {
      for (const k of ['skin', 'shirt', 'pants', 'hair']) mats[k].emissive.setRGB(f * 0.9, f * 0.15, f * 0.1);
    },
    die(t) {
      body.rotation.x = -Math.min(1, t * 1.6) * Math.PI / 2;
      body.position.y = Math.min(1, t * 1.6) * 0.15 * s;
    },
  };
  return H;
}

export function makeAxe() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.95), psxMat({ color: 0x8a5a32 }));
  handle.position.z = 0.32; g.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.2), psxMat({ color: 0xc8322a }));
  head.position.set(0, 0.12, 0.72); g.add(head);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, 0.22), psxMat({ color: 0xd8dadc }));
  blade.position.set(0, 0.3, 0.72); g.add(blade);
  return g;
}
