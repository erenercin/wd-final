// Zombiler + boss. Durumlar: bekle/gezin -> kovala -> hazırlan -> vur -> sersemle -> öl
import * as THREE from 'three';
import { makeHumanoid } from './humanoid.js';
import { collide } from '../world/collision.js';
import { allowed, H } from '../world/layout.js';
import { lerpAngle } from './player.js';

const SHIRTS = [0x6f7a5a, 0x7a4a3a, 0x3f4f6a, 0x8a8172, 0x5b3d55, 0x4a5f4a, 0x9a6a3a];
const SKINS = [0x8fa37a, 0x9aa883, 0x7f9670, 0xa3ad8c];

export const zombies = [];

export function spawnZombie(scene, x, z, opt = {}) {
  const boss = !!opt.boss;
  const h = makeHumanoid({
    zombie: true,
    skin: opt.skin ?? SKINS[(Math.random() * SKINS.length) | 0],
    shirt: opt.shirt ?? SHIRTS[(Math.random() * SHIRTS.length) | 0],
    pants: opt.pants ?? 0x34363d,
    hair: opt.hair ?? 0x2b2520,
    bulk: opt.bulk, bald: opt.bald,
    eye: 0xd8e04a,
    scale: opt.scale ?? (0.92 + Math.random() * 0.16),
  });
  if (opt.hat) { // bekçi şapkası
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.48), h.mats.shirt);
    cap.position.set(0, 0.47, 0.03); h.head.add(cap);
  }
  h.root.position.set(x, H(x, z), z);
  h.root.rotation.y = Math.random() * Math.PI * 2;
  scene.add(h.root);
  const zb = {
    h, pos: h.root.position, boss, name: opt.name,
    hp: opt.hp ?? 3, maxHp: opt.hp ?? 3,
    speed: opt.speed ?? (2.4 + Math.random() * 0.8),
    dmg: opt.dmg ?? 9, reach: boss || opt.bulk ? 2.0 : 1.5,
    sight: opt.sight ?? 20, radius: boss || opt.bulk ? 0.65 : 0.4,
    state: 'idle', t: 0, wander: Math.random() * 6.28, facing: h.root.rotation.y,
    knock: new THREE.Vector3(), hurtT: 0, deadT: 0, alive: true, home: { x, z },
    onDeath: opt.onDeath,
  };
  zombies.push(zb);
  return zb;
}

export function hitZombie(zb, dmg, fromX, fromZ) {
  if (!zb.alive) return;
  zb.hp -= dmg;
  zb.hurtT = 0.25;
  const dx = zb.pos.x - fromX, dz = zb.pos.z - fromZ, d = Math.hypot(dx, dz) || 1;
  const k = zb.boss ? 3 : 8;
  zb.knock.set(dx / d * k, 0, dz / d * k);
  if (zb.state !== 'windup' || !zb.boss) { zb.state = 'stagger'; zb.t = zb.boss ? 0.2 : 0.45; }
  if (zb.hp <= 0) {
    zb.alive = false; zb.state = 'dead'; zb.deadT = 0;
    zb.onDeath && zb.onDeath(zb);
  }
}

export function updateZombies(dt, player, scene) {
  for (let i = zombies.length - 1; i >= 0; i--) {
    const zb = zombies[i], h = zb.h;
    zb.hurtT = Math.max(0, zb.hurtT - dt);
    h.setHurt(zb.hurtT > 0 ? 0.8 : 0);

    if (zb.state === 'dead') {
      zb.deadT += dt;
      h.die(zb.deadT);
      h.root.position.y = H(zb.pos.x, zb.pos.z) - Math.max(0, zb.deadT - 3) * 0.6;
      if (zb.deadT > 5) { scene.remove(h.root); zombies.splice(i, 1); }
      continue;
    }

    const dx = player.pos.x - zb.pos.x, dz = player.pos.z - zb.pos.z;
    const dist = Math.hypot(dx, dz);
    let move = 0, wantFace = zb.facing;
    zb.t -= dt;

    switch (zb.state) {
      case 'idle':
        if (zb.t <= 0) { zb.wander += (Math.random() - 0.5) * 2; zb.t = 2 + Math.random() * 3; }
        // eve çok uzaksa geri dön
        if (Math.hypot(zb.pos.x - zb.home.x, zb.pos.z - zb.home.z) > 8)
          zb.wander = Math.atan2(zb.home.x - zb.pos.x, zb.home.z - zb.pos.z);
        move = 0.6; wantFace = zb.wander;
        if (!player.dead && dist < zb.sight) zb.state = 'chase';
        break;
      case 'chase':
        if (player.dead || dist > zb.sight * 1.8) { zb.state = 'idle'; break; }
        wantFace = Math.atan2(dx, dz); move = zb.speed;
        // takıldıysa engelin etrafından dolan
        zb.stuckT = (zb.stuckT || 0) + dt;
        if (zb.stuckT > 0.5) {
          const moved = Math.hypot(zb.pos.x - (zb.lastX ?? 0), zb.pos.z - (zb.lastZ ?? 0));
          if (moved < zb.speed * 0.5 * 0.35 && !(zb.detourT > 0)) { zb.detour = Math.random() < 0.5 ? -1 : 1; zb.detourT = 1.3; }
          zb.lastX = zb.pos.x; zb.lastZ = zb.pos.z; zb.stuckT = 0;
        }
        if (zb.detourT > 0) { zb.detourT -= dt; wantFace += zb.detour * 1.3; }
        if (dist < zb.reach + 0.3) { zb.state = 'windup'; zb.t = zb.boss ? 0.65 : 0.5; }
        break;
      case 'windup':
        wantFace = Math.atan2(dx, dz);
        h.windup(1 - Math.max(0, zb.t) / (zb.boss ? 0.65 : 0.5));
        if (zb.t <= 0) {
          if (dist < zb.reach + 0.5 && !player.dead) player.damage(zb.dmg, zb.pos.x, zb.pos.z);
          zb.state = 'recover'; zb.t = zb.boss ? 0.7 : 0.8;
        }
        break;
      case 'recover':
        wantFace = Math.atan2(dx, dz); move = 0.4;
        if (zb.t <= 0) zb.state = 'chase';
        break;
      case 'stagger':
        if (zb.t <= 0) zb.state = 'chase';
        break;
    }

    zb.facing = lerpAngle(zb.facing, wantFace, Math.min(1, dt * 6));
    zb.knock.multiplyScalar(Math.max(0, 1 - dt * 7));
    const vx = Math.sin(zb.facing) * move + zb.knock.x, vz = Math.cos(zb.facing) * move + zb.knock.z;
    const nx = zb.pos.x + vx * dt, nz = zb.pos.z + vz * dt;
    if (allowed(nx, zb.pos.z)) zb.pos.x = nx;
    if (allowed(zb.pos.x, nz)) zb.pos.z = nz;
    // birbirinden ayrıl
    for (const o of zombies) {
      if (o === zb || !o.alive) continue;
      const ox = zb.pos.x - o.pos.x, oz = zb.pos.z - o.pos.z, od = Math.hypot(ox, oz), min = zb.radius + o.radius;
      if (od < min && od > 1e-4) { zb.pos.x += ox / od * (min - od) * 0.5; zb.pos.z += oz / od * (min - od) * 0.5; }
    }
    // oyuncunun içine girmesin
    if (dist < zb.radius + 0.4 && dist > 1e-4) {
      const push = (zb.radius + 0.4 - dist);
      zb.pos.x -= dx / dist * push; zb.pos.z -= dz / dist * push;
    }
    collide(zb.pos, zb.radius);
    h.root.position.y = H(zb.pos.x, zb.pos.z);
    h.root.rotation.y = zb.facing;
    if (zb.state !== 'windup') h.anim(dt, move);
  }
}

export function clearZombies(scene) {
  for (const z of zombies) scene.remove(z.h.root);
  zombies.length = 0;
}
