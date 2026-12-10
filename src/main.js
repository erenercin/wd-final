// Işık'ta Karanlık — giriş noktası
import * as THREE from 'three';
import { createRenderer } from './render/psx.js';
import { createTextures } from './render/textures.js';
import { buildCampus } from './world/campus.js';
import { START, H } from './world/layout.js';
import { createPlayer } from './entities/player.js';
import { zombies, updateZombies, hitZombie } from './entities/zombie.js';
import { updatePickups, take } from './entities/pickups.js';
import { initInput, input, endFrame, hit } from './input.js';
import { ui } from './ui/hud.js';
import { createStory } from './game/story.js';
import { createDog } from './entities/dog.js';
import { createHoca } from './entities/hoca.js';
import { buildInterior } from './world/interior.js';

// ---------- Sahne ----------
const canvas = document.getElementById('view');
const { renderer, resize } = createRenderer(canvas);
const scene = new THREE.Scene();
const SKY = 0x1a2238; // gece ama okunur (lacivert)
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 18, 95);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 400);
resize(camera);
addEventListener('resize', () => resize(camera));

scene.add(new THREE.HemisphereLight(0x7d8fc0, 0x3a2c20, 1.35));
const sun = new THREE.DirectionalLight(0xb4c4ff, 0.9); // ay ışığı
sun.position.set(-60, 100, 40);
scene.add(sun);

const T = createTextures();
const campus = buildCampus(scene, T);
initInput(canvas);

// ---------- Oyuncu ----------
const player = createPlayer(scene, START);
// oyuncunun etrafında sıcak ışık (fener/sokak lambası hissi)
const torch = new THREE.PointLight(0xffc27a, 3, 22, 1);
scene.add(torch);
const cam = { yaw: Math.PI / 2, pitch: 0.28, dist: 4.6, shake: 0 };

// ---------- Etkileşim ----------
const interactables = [];
const interact = { add: (o) => interactables.push(o) };
let dog = null, hoca = null;
const interior = buildInterior(scene, T, campus.blockers);

// ---------- Parçacıklar (vuruş) ----------
const particles = [];
const partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const partMat = new THREE.MeshBasicMaterial({ color: 0x8a1a12 });
function burst(x, y, z, n = 8) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(partGeo, partMat);
    m.position.set(x, y, z); scene.add(m);
    particles.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5), t: 0.6 });
  }
}

// ---------- Ekranlar ----------
let state = 'menu'; // menu | play | dead | end
const story = createStory({
  scene, player, ui, barriers: campus.barriers, interact,
  takePickup: (p) => take(p, scene),
  spawnDog: (x, z) => (dog = createDog(scene, x, z)),
  spawnHoca: (x, z) => (hoca = createHoca(scene, x, z)),
  getHoca: () => hoca, interior, zombies: () => zombies,
  // ışınla: oyuncu + yanındakiler
  teleport: (x, z, yaw) => {
    player.pos.set(x, 0, z); cam.yaw = yaw;
    if (dog) dog.pos.set(x + 1, 0, z - 1);
    if (hoca && hoca.following) hoca.pos.set(x - 1, 0, z - 1);
  },
  endGame: (title, text) => {
    state = 'end';
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-text').textContent = text;
    ui.show('screen-end'); document.exitPointerLock?.();
  },
});

document.getElementById('btn-start').onclick = () => {
  ui.hide('screen-start'); ui.show('hud');
  state = 'play';
  ui.initMinimap(); ui.setHp(player.hp, player.maxHp);
  story.start();
  canvas.requestPointerLock?.()?.catch?.(() => {});
};
document.getElementById('btn-retry').onclick = () => location.reload();
document.getElementById('btn-end').onclick = () => { sessionStorage.clear(); location.reload(); };

// ---------- Kamera ----------
const ray = new THREE.Raycaster();
const tmpV = new THREE.Vector3(), target = new THREE.Vector3();
function updateCamera(dt) {
  cam.yaw -= input.dx * 0.0032;
  cam.pitch = Math.max(-0.35, Math.min(1.1, cam.pitch + input.dy * 0.0026));
  target.set(player.pos.x, H(player.pos.x, player.pos.z) + 1.6, player.pos.z);
  // omuz kaydırma (sağ omuz)
  const rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
  target.x += rx * 0.55; target.z += rz * 0.55;
  const back = tmpV.set(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
  let dist = cam.dist;
  ray.set(target, back); ray.far = cam.dist;
  const hits = ray.intersectObjects(campus.blockers, false);
  if (hits.length) dist = Math.max(0.6, hits[0].distance - 0.3);
  camera.position.copy(target).addScaledVector(back, dist);
  // duvara sıkışınca kamerayı yukarı al (omuz üstünden bak), karakterin içine girmesin
  if (dist < cam.dist) camera.position.y += (cam.dist - dist) * 0.45;
  const gy = H(camera.position.x, camera.position.z) + 0.3;
  if (camera.position.y < gy) camera.position.y = gy;
  if (cam.shake > 0) {
    cam.shake = Math.max(0, cam.shake - dt * 2.5);
    camera.position.x += (Math.random() - 0.5) * cam.shake * 0.4;
    camera.position.y += (Math.random() - 0.5) * cam.shake * 0.4;
  }
  camera.lookAt(target);
}

// ---------- Saldırı ----------
function swingHit() {
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  let any = false;
  for (const z of zombies) {
    if (!z.alive) continue;
    const dx = z.pos.x - player.pos.x, dz = z.pos.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > 2.5 + z.radius) continue;
    if ((dx * fx + dz * fz) / (d || 1) < 0.15 && d > 0.9) continue;
    hitZombie(z, 1, player.pos.x, player.pos.z);
    burst(z.pos.x, z.pos.y + 1.3 * (z.boss ? 1.3 : 1), z.pos.z, z.alive ? 7 : 14);
    any = true;
  }
  if (any) cam.shake = 0.5;
}

// Pompalı: 11m menzil, ~35 derece koni, yakına daha çok hasar
const flash = new THREE.PointLight(0xffd080, 0, 14); scene.add(flash);
function shoot(kind = 'pompali') {
  const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
  const y = H(player.pos.x, player.pos.z) + 1.3;
  flash.position.set(player.pos.x + fx, y, player.pos.z + fz); flash.intensity = kind === 'm4' ? 3 : 6;
  cam.shake = kind === 'm4' ? 0.15 : 0.6;
  if (kind === 'm4') { // tek hedef, uzun menzil
    let best = null, bd = 30;
    for (const z of zombies) {
      if (!z.alive) continue;
      const dx = z.pos.x - player.pos.x, dz = z.pos.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.93) { bd = d; best = z; }
    }
    if (best) { hitZombie(best, 1, player.pos.x, player.pos.z); burst(best.pos.x, best.pos.y + 1.3, best.pos.z, 4); }
    return;
  }
  for (const z of zombies) {
    if (!z.alive) continue;
    const dx = z.pos.x - player.pos.x, dz = z.pos.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > 11 || (dx * fx + dz * fz) / (d || 1) < 0.82) continue;
    hitZombie(z, d < 5 ? 3 : 2, player.pos.x, player.pos.z);
    burst(z.pos.x, z.pos.y + 1.3, z.pos.z, 10);
  }
}

// Nişan yardımı: kameranın baktığı yöne yakın en yakın zombiye dön
function aim(camYaw, range = 4) {
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  let best = null, bs = Infinity;
  for (const z of zombies) {
    if (!z.alive) continue;
    const dx = z.pos.x - player.pos.x, dz = z.pos.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > range) continue;
    const dot = (dx * fx + dz * fz) / (d || 1);
    if (dot < -0.1) continue;
    const score = d - dot * 1.5;
    if (score < bs) { bs = score; best = Math.atan2(dx, dz); }
  }
  return best ?? camYaw;
}

// ---------- Döngü ----------
const clock = new THREE.Clock();
let lastHp = player.hp;
function frame() {
  requestAnimationFrame(frame);
  tick(Math.min(0.05, clock.getDelta()));
}
function tick(dt) {

  if (state === 'play' && !ui.dialogOpen) {
    player.update(dt, cam.yaw, swingHit, aim, shoot);
    if (dog) dog.update(dt, player, zombies);
    if (hoca) hoca.update(dt, player, zombies, (t) => ui.toast(t, 2600));
    interior.update(dt);
    flash.intensity = Math.max(0, flash.intensity - dt * 40);
    if (player.emptyHand) { player.emptyHand = false; ui.toast('Elin boş! Önce bir silah bul.', 1200); }
    updateZombies(dt, player, scene);
    updatePickups(dt, player, scene);
    for (const b of Object.values(campus.barriers)) b.update(dt);

    // etkileşim
    let best = null, bd = Infinity;
    for (const o of interactables) {
      if (o.enabled && !o.enabled()) continue;
      const d = Math.hypot(player.pos.x - o.x, player.pos.z - o.z);
      if (d < o.r && d < bd) { bd = d; best = o; }
    }
    ui.prompt(best ? `<b>E</b> ${best.label}` : null);
    if (best && hit('KeyE')) { ui.prompt(null); best.use(); }

    story.update();

    if (player.hp < lastHp) { ui.hurt(); ui.setHp(player.hp, player.maxHp); cam.shake = 0.7; }
    lastHp = player.hp;
    if (player.dead) {
      state = 'dead';
      setTimeout(() => { ui.show('screen-dead'); document.exitPointerLock?.(); }, 1200);
    }
    ui.drawMinimap(player, cam.yaw, story.marks);
  }
  if (state === 'dead') { player.h.die(Math.min(1, (player.deadT = (player.deadT || 0) + dt))); updateZombies(dt, player, scene); }
  torch.position.set(player.pos.x, H(player.pos.x, player.pos.z) + 3, player.pos.z);
  if (state === 'play' || state === 'dead') updateCamera(dt);
  else {
    // menü: kampüs üzerinde yavaş dönen kamera
    const t = performance.now() * 0.00004;
    camera.position.set(-20 + Math.cos(t) * 60, 30, 0 + Math.sin(t) * 45);
    camera.lookAt(-10, 8, 0);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t -= dt; p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    const fy = H(p.m.position.x, p.m.position.z) + 0.05;
    if (p.m.position.y < fy) { p.m.position.y = fy; p.v.set(0, 0, 0); }
    if (p.t <= 0) { scene.remove(p.m); particles.splice(i, 1); }
  }

  renderer.render(scene, camera);
  endFrame();
}
frame();

// hata ayıklama için
window.__game = { scene, player, zombies, camera, cam, story, input, tick, barriers: campus.barriers };
