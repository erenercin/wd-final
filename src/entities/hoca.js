// Ders hocası: elinde balta, oyuncuyu takip eder, yakındaki zombilere girişir, ara sıra laf atar.
import * as THREE from 'three';
import { makeHumanoid, makeAxe } from './humanoid.js';
import { H } from '../world/layout.js';
import { collide } from '../world/collision.js';
import { hitZombie } from './zombie.js';
import { lerpAngle } from './player.js';

const QUIPS = [
  'Hoca|Bu dönem devamsızlıktan kalan çok olacak...',
  'Hoca|Baltayı böyle tutma evladım, bilek gider!',
  'Hoca|Final haftasından beter bu.',
  'Hoca|Köpek benden daha disiplinli.',
  'Hoca|Not ortalamanı kurtarmak istiyorsan sağ tarafı temizle!',
];

export function createHoca(scene, x, z) {
  const h = makeHumanoid({ shirt: 0x6b5a44, pants: 0x3a3a40, hair: 0x9a9a94, skin: 0xd9a983 });
  // gözlük + sakal
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  glass.position.set(0, 0.25, 0.16); h.head.add(glass);
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.06), h.mats.hair);
  beard.position.set(0, 0.04, 0.14); h.head.add(beard);
  h.handR.add(makeAxe());
  scene.add(h.root);

  const o = { h, pos: new THREE.Vector3(x, 0, z), facing: Math.PI, following: false, swingT: -1, cd: 0, quipT: 25, target: null };
  o.update = (dt, player, zombies, toast) => {
    o.cd -= dt; o.quipT -= dt;
    let tx = o.pos.x, tz = o.pos.z, foe = null, best = o.following ? 9 : 6;
    for (const zb of zombies) {
      if (!zb.alive) continue;
      const dd = Math.hypot(zb.pos.x - o.pos.x, zb.pos.z - o.pos.z);
      if (dd < best) { best = dd; foe = zb; }
    }
    if (foe) { tx = foe.pos.x; tz = foe.pos.z; }
    else if (o.following) { tx = player.pos.x + Math.cos(player.facing) * 1.6; tz = player.pos.z - Math.sin(player.facing) * 1.6; }
    const dx = tx - o.pos.x, dz = tz - o.pos.z, dist = Math.hypot(dx, dz);
    let speed = 0;
    if (dist > (foe ? 1.6 : 1.4)) {
      if (o.following && !foe && dist > 35) o.pos.set(tx, 0, tz);
      speed = foe ? 4 : Math.min(6.5, dist * 1.8);
      o.facing = lerpAngle(o.facing, Math.atan2(dx, dz), Math.min(1, dt * 8));
      o.pos.x += Math.sin(o.facing) * speed * dt; o.pos.z += Math.cos(o.facing) * speed * dt;
      collide(o.pos, 0.4);
    } else if (foe && o.cd <= 0 && o.swingT < 0) {
      o.swingT = 0; o.cd = 1.3; o.target = foe;
      o.facing = Math.atan2(dx, dz);
    }
    if (o.swingT >= 0) {
      o.swingT += dt / 0.55;
      if (o.target && o.swingT >= 0.42 && o.target.alive) { hitZombie(o.target, 1, o.pos.x, o.pos.z); o.target = null; }
      if (o.swingT >= 1) o.swingT = -1;
    }
    h.swing(o.swingT < 0 ? 1 : o.swingT);
    if (o.following && o.quipT <= 0) { o.quipT = 30 + Math.random() * 20; toast && toast(QUIPS[(Math.random() * QUIPS.length) | 0].split('|')[1]); }
    h.anim(dt, speed);
    h.root.position.set(o.pos.x, H(o.pos.x, o.pos.z), o.pos.z);
    h.root.rotation.y = o.facing;
  };
  o.update(0, { pos: o.pos, facing: 0 }, [], null);
  return o;
}
