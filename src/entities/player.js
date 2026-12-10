// Oyuncu: TPS hareket + balta savurma.
import * as THREE from 'three';
import { makeHumanoid, makeAxe } from './humanoid.js';
import { collide } from '../world/collision.js';
import { allowed, H } from '../world/layout.js';
import { input, down, hit } from '../input.js';
import { makeShotgun, makeM4 } from './dog.js';

const WALK = 4.6, RUN = 7.8, RADIUS = 0.4;
const SWING_TIME = 0.5, HIT_AT = 0.42;

export function createPlayer(scene, start) {
  const h = makeHumanoid({ shirt: 0xc8402f, pants: 0x2d3a55, hair: 0x2a1c12, skin: 0xe2b791 });
  // kapüşon detayı
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), h.mats.shirt);
  hood.position.set(0, 0.02, -0.18); h.chest.add(hood);
  scene.add(h.root);
  const axe = makeAxe(); axe.visible = false; h.handR.add(axe);
  const gun = makeShotgun(); gun.visible = false; gun.rotation.x = Math.PI / 2; gun.position.set(0, 0, 0.05); h.handR.add(gun);
  const m4 = makeM4(); m4.visible = false; m4.rotation.x = Math.PI / 2; m4.position.set(0, 0, 0.05); h.handR.add(m4);

  const p = {
    h, pos: new THREE.Vector3(start.x, 0, start.z), yaw: Math.PI / 2, facing: Math.PI / 2,
    vel: new THREE.Vector3(), hp: 100, maxHp: 100, hasAxe: false, dead: false,
    swingT: -1, didHit: false, hurtT: 0, invuln: 0, knock: new THREE.Vector3(),
    fis: 0, items: new Set(),
    weapon: 'balta', hasShotgun: false, shootCd: 0,
    giveAxe() { p.hasAxe = true; axe.visible = true; },
    giveShotgun() { p.hasShotgun = true; p.setWeapon('pompali'); },
    hasM4: false,
    giveM4() { p.hasM4 = true; p.setWeapon('m4'); },
    setWeapon(w) { p.weapon = w; axe.visible = w === 'balta' && p.hasAxe; gun.visible = w === 'pompali'; m4.visible = w === 'm4'; h.busyArms = w !== 'balta'; },
    damage(n, fromX, fromZ) {
      if (p.invuln > 0 || p.dead) return false;
      p.hp = Math.max(0, p.hp - n); p.hurtT = 0.35; p.invuln = 0.5;
      const dx = p.pos.x - fromX, dz = p.pos.z - fromZ, d = Math.hypot(dx, dz) || 1;
      p.knock.set(dx / d * 7, 0, dz / d * 7);
      if (p.hp <= 0) p.dead = true;
      return true;
    },
  };

  h.root.position.set(p.pos.x, H(p.pos.x, p.pos.z), p.pos.z); h.root.rotation.y = p.facing; // diyalog sırasında da yerinde dursun

  // cam: kameranın yaw'ı (main.js'den gelir). onSwingHit: vuruş anında çağrılır
  p.update = (dt, camYaw, onSwingHit, aim, onShoot) => {
    p.shootCd = Math.max(0, p.shootCd - dt);
    if (hit('Digit1') && p.hasAxe) p.setWeapon('balta');
    if (hit('Digit2') && p.hasShotgun) p.setWeapon('pompali');
    if (hit('Digit3') && p.hasM4) p.setWeapon('m4');
    p.invuln = Math.max(0, p.invuln - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    h.setHurt(p.hurtT > 0 ? 0.6 : 0);
    if (p.dead) return;

    // hareket girdisi (kameraya göre)
    let mx = 0, mz = 0;
    if (down('KeyW')) mz += 1;
    if (down('KeyS')) mz -= 1;
    if (down('KeyA')) mx += 1;
    if (down('KeyD')) mx -= 1;
    const len = Math.hypot(mx, mz);
    const running = down('ShiftLeft') || down('ShiftRight');
    let speed = 0;
    if (len > 0) {
      mx /= len; mz /= len;
      // kamera ileri yönü: (sin yaw, cos yaw)
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      const wx = fx * mz + fz * mx, wz = fz * mz - fx * mx;
      speed = (running ? RUN : WALK) * (p.swingT >= 0 ? 0.45 : 1);
      p.vel.x = wx * speed; p.vel.z = wz * speed;
      if (p.swingT < 0) p.facing = lerpAngle(p.facing, Math.atan2(wx, wz), Math.min(1, dt * 12));
    } else {
      p.vel.x = p.vel.z = 0;
    }

    // geri itme
    p.knock.multiplyScalar(Math.max(0, 1 - dt * 8));
    const nx = p.pos.x + (p.vel.x + p.knock.x) * dt;
    const nz = p.pos.z + (p.vel.z + p.knock.z) * dt;
    if (allowed(nx, p.pos.z)) p.pos.x = nx;
    if (allowed(p.pos.x, nz)) p.pos.z = nz;
    collide(p.pos, RADIUS);

    // saldırı
    const atk = input.attack || hit('KeyF');
    if (p.weapon === 'pompali' || p.weapon === 'm4') {
      const m4w = p.weapon === 'm4';
      const trig = m4w ? (input.held || down('KeyF') || atk) : atk;
      if (trig && p.shootCd <= 0) { p.shootCd = m4w ? 0.11 : 0.85; p.facing = aim ? aim(camYaw, m4w ? 25 : 11) : camYaw; onShoot && onShoot(p.weapon); }
      // silahı önde tut, ateşte geri tepme
      h.armR.rotation.x = -1.5 + p.shootCd * 0.5; h.armL.rotation.x = -1.35 + p.shootCd * 0.4; h.armL.rotation.z = 0.5;
    } else if (atk && p.swingT < 0) {
      if (p.hasAxe) {
        p.swingT = 0; p.didHit = false;
        p.facing = aim ? aim(camYaw) : camYaw; // yakındaki zombiye dön (nişan yardımı)
      } else p.emptyHand = true;
    }
    if (p.swingT >= 0) {
      p.swingT += dt / SWING_TIME;
      if (!p.didHit && p.swingT >= HIT_AT) { p.didHit = true; onSwingHit && onSwingHit(); }
      if (p.swingT >= 1) p.swingT = -1;
    }
    if (p.weapon === 'balta') { h.armL.rotation.z = 0; h.swing(p.swingT < 0 ? 1 : p.swingT); }

    h.anim(dt, speed);
    h.root.position.set(p.pos.x, H(p.pos.x, p.pos.z), p.pos.z);
    h.root.rotation.y = p.facing;
  };
  return p;
}

export function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
