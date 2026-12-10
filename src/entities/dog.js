// Okulun köpeği: oyuncuyu takip eder, yakındaki zombilere saldırır. (İleride Sketchfab GLTF ile değişecek)
import * as THREE from 'three';
import { psxMat } from '../render/psx.js';
import { H } from '../world/layout.js';
import { collide } from '../world/collision.js';
import { hitZombie } from './zombie.js';
import { lerpAngle } from './player.js';

export function createDog(scene, x, z) {
  const fur = psxMat({ color: 0xc89a5a }), dark = psxMat({ color: 0x3a2a1c });
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.85), fur); body.position.y = 0.55; root.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.8, 0.5); root.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.32), fur));
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.18), dark); snout.position.set(0, -0.05, 0.22); head.add(snout);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.05), dark); e.position.set(s * 0.11, 0.18, -0.04); head.add(e); }
  const legs = [];
  for (const [lx, lz] of [[-0.13, 0.3], [0.13, 0.3], [-0.13, -0.3], [0.13, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(lx, 0.42, lz); root.add(piv);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), fur); l.position.y = -0.21; piv.add(l); legs.push(piv);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.35), fur); tail.position.set(0, 0.72, -0.55); tail.rotation.x = 0.6; root.add(tail);

  const d = { root, pos: new THREE.Vector3(x, 0, z), facing: 0, phase: 0, cd: 0 };
  d.update = (dt, player, zombies) => {
    d.cd -= dt;
    // hedef: oyuncuya yakın en yakın zombi, yoksa oyuncu
    let tx = player.pos.x - Math.sin(player.facing) * 2, tz = player.pos.z - Math.cos(player.facing) * 2, foe = null, best = 8;
    for (const zb of zombies) {
      if (!zb.alive) continue;
      const dd = Math.hypot(zb.pos.x - player.pos.x, zb.pos.z - player.pos.z);
      if (dd < best) { best = dd; foe = zb; }
    }
    if (foe) { tx = foe.pos.x; tz = foe.pos.z; }
    const dx = tx - d.pos.x, dz = tz - d.pos.z, dist = Math.hypot(dx, dz);
    let speed = 0;
    if (dist > (foe ? 1.1 : 1.5)) {
      speed = Math.min(9, dist * 2.5);
      if (dist > 40) { d.pos.set(tx, 0, tz); } // çok geride kaldıysa yanına ışınla
      d.facing = lerpAngle(d.facing, Math.atan2(dx, dz), Math.min(1, dt * 10));
      d.pos.x += Math.sin(d.facing) * speed * dt; d.pos.z += Math.cos(d.facing) * speed * dt;
      collide(d.pos, 0.35);
    } else if (foe && d.cd <= 0) {
      d.cd = 1.1; hitZombie(foe, 1, d.pos.x, d.pos.z); head.rotation.x = -0.5;
      if (d.onBite) d.onBite();
    }
    head.rotation.x *= Math.max(0, 1 - dt * 6);
    d.phase += dt * (3 + speed * 2);
    const a = Math.min(1, speed / 4) * 0.7;
    legs.forEach((l, i) => (l.rotation.x = Math.sin(d.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * a));
    tail.rotation.y = Math.sin(d.phase * 2) * 0.5;
    root.position.set(d.pos.x, H(d.pos.x, d.pos.z), d.pos.z);
    root.rotation.y = d.facing;
  };
  d.update(0, { pos: d.pos, facing: 0 }, []);
  return d;
}

export function makeM4() {
  const g = new THREE.Group(), k = psxMat({ color: 0x1d1f22 }), k2 = psxMat({ color: 0x3a3d40 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.7), k); body.position.z = 0.25; g.add(body);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.4), k2); barrel.position.set(0, 0.03, 0.78); g.add(barrel);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.09), k2); mag.position.set(0, -0.15, 0.3); mag.rotation.x = 0.2; g.add(mag);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.28), k); stock.position.set(0, -0.03, -0.22); g.add(stock);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.2), k2); sight.position.set(0, 0.1, 0.3); g.add(sight);
  return g;
}

export function makeShotgun() {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), psxMat({ color: 0x2b2b2e }));
  barrel.position.set(0, 0.02, 0.4); g.add(barrel);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.4), psxMat({ color: 0x6a4026 }));
  stock.position.set(0, -0.04, -0.1); g.add(stock);
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.22), psxMat({ color: 0x4a2e1c }));
  pump.position.set(0, -0.04, 0.45); g.add(pump);
  return g;
}
