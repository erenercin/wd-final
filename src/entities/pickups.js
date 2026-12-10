// Yerdeki eşyalar: can paketi, yemekhane fişi, anahtar/kumanda, balta.
import * as THREE from 'three';
import { psxMat } from '../render/psx.js';
import { makeAxe } from './humanoid.js';
import { H } from '../world/layout.js';
import { makeShotgun, makeM4 } from './dog.js';

export const pickups = [];

function model(type) {
  const g = new THREE.Group();
  if (type === 'can') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.35), psxMat({ color: 0xf2f0ea })));
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.37), psxMat({ color: 0xd2322a }));
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.37), psxMat({ color: 0xd2322a }));
    g.add(c1, c2);
  } else if (type === 'fis') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.24), psxMat({ color: 0xf2c94c, emissive: 0x3a2a00 }));
    m.rotation.x = 0.5; g.add(m);
  } else if (type === 'kumanda') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.08), psxMat({ color: 0x222a33 })));
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.1), psxMat({ color: 0xd2322a, emissive: 0x501010 }));
    b.position.y = 0.06; g.add(b);
  } else if (type === 'm4') {
    const s = makeM4(); s.rotation.z = 0.3; g.add(s);
  } else if (type === 'kart') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), psxMat({ color: 0x2f6fd0, emissive: 0x10306a })));
  } else if (type === 'pompali') {
    const s = makeShotgun(); s.rotation.z = 0.3; g.add(s);
  } else if (type === 'balta') {
    const a = makeAxe(); a.rotation.set(0.3, 0, Math.PI / 2.4); a.position.set(0, 0, -0.35); g.add(a);
  }
  return g;
}

// auto: üstünden geçince alınsın mı (false ise E ile)
export function spawnPickup(scene, type, x, z, onTake, { auto = true, y = 0.7 } = {}) {
  const g = model(type);
  g.position.set(x, y + H(x, z), z);
  scene.add(g);
  // yerde parlama halkası
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 10),
    new THREE.MeshBasicMaterial({ color: type === 'can' ? 0xff6a5a : 0xffd45a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.1 + H(x, z), z);
  scene.add(ring);
  const p = { type, g, ring, x, z, y, auto, onTake, taken: false, t: Math.random() * 6 };
  pickups.push(p);
  return p;
}

export function updatePickups(dt, player, scene) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.t += dt;
    p.g.rotation.y += dt * 1.6;
    p.g.position.y = p.y + H(p.x, p.z) + Math.sin(p.t * 3) * 0.08;
    p.ring.material.opacity = 0.35 + Math.sin(p.t * 4) * 0.2;
    if (!p.auto) continue;
    if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 1.2) take(p, scene, i);
  }
}

export function take(p, scene, i = pickups.indexOf(p)) {
  if (p.taken) return;
  p.taken = true;
  scene.remove(p.g); scene.remove(p.ring);
  if (i >= 0) pickups.splice(i, 1);
  p.onTake && p.onTake(p);
}
