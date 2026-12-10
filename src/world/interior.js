// Bina 3 içi: harita dışında ayrı bir oda (z=300). Kapıdan girince oyuncu buraya ışınlanır.
// Kullanıcı iç mekan fotoğraflarını çekince dokular onlara göre güncellenecek.
import * as THREE from 'three';
import { psxMat, worldBox } from '../render/psx.js';
import { addBox } from './collision.js';
import { INTERIOR, H } from './layout.js';

export function buildInterior(scene, T, blockers) {
  const { x: cx, z: cz, w, d } = INTERIOR;
  const g = new THREE.Group();
  g.position.set(0, H(cx, cz), 0);
  scene.add(g);

  const floor = new THREE.Mesh(worldBox(w, 0.2, d, 2, 2, 3), psxMat({ map: T.parke }));
  floor.position.set(cx, -0.1, cz); g.add(floor);
  const ceil = new THREE.Mesh(worldBox(w, 0.2, d, 4, 4, 3), psxMat({ color: 0x8c877c }));
  ceil.position.set(cx, 3.6, cz); g.add(ceil);

  const wallMat = psxMat({ map: T.facade });
  const wall = (x, z, ww, dd) => {
    const m = new THREE.Mesh(worldBox(ww, 3.6, dd, 3.5, 3.6, 2.5), wallMat);
    m.position.set(x, 1.8, z); g.add(m); blockers.push(m);
    addBox(x, z, ww, dd);
  };
  wall(cx, cz - d / 2, w + 0.6, 0.4);               // kuzey (tahta)
  wall(cx - w / 2, cz, 0.4, d);                     // batı
  wall(cx + w / 2, cz, 0.4, d);                     // doğu
  wall(cx - w / 4 - 1, cz + d / 2, w / 2 - 2, 0.4);  // güney (kapının iki yanı)
  wall(cx + w / 4 + 1, cz + d / 2, w / 2 - 2, 0.4);

  // kara tahta
  const board = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 0.1), psxMat({ color: 0x24402e }));
  board.position.set(cx, 1.9, cz - d / 2 + 0.25); g.add(board);
  // kapı (çıkış)
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.15), psxMat({ color: 0x5a3a24 }));
  door.position.set(cx, 1.4, cz + d / 2 + 0.1); g.add(door); blockers.push(door); // kamera kapının arkasına geçmesin

  // sıralar: bazıları devrik
  const deskMat = psxMat({ color: 0x9a7448 }), legMat = psxMat({ color: 0x333333 });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
    const x = cx - 7.5 + i * 5, z = cz - 2.5 + r * 3;
    const desk = new THREE.Group(); desk.position.set(x, 0, z);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.8), deskMat); top.position.y = 0.75; desk.add(top);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.7), legMat); l.position.set(s, 0.375, 0); desk.add(l); }
    if ((r + i) % 3 === 0) { desk.rotation.z = 1.2; desk.position.y = 0.4; desk.rotation.y = 0.4; }
    g.add(desk);
    addBox(x, z, 2.2, 0.8);
  }
  // hocanın masası
  const tdesk = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 1.1), deskMat);
  tdesk.position.set(cx + 4, 0.45, cz - d / 2 + 2.2); g.add(tdesk);
  addBox(cx + 4, cz - d / 2 + 2.2, 3, 1.1);

  // titreyen floresan
  const light = new THREE.PointLight(0xdfe8ff, 3.5, 22, 1);
  light.position.set(cx, 3.2, cz); g.add(light);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 0.2), psxMat({ color: 0xffffff, emissive: 0xdfe8ff }));
  tube.position.set(cx, 3.45, cz); g.add(tube);
  let t = 0;
  return {
    group: g,
    entry: { x: cx, z: cz + d / 2 - 1.5 },
    exitDoor: { x: cx, z: cz + d / 2 - 0.6 },
    update(dt) {
      t += dt;
      light.intensity = Math.random() < 0.02 ? 0.4 : 3.5 + Math.sin(t * 40) * 0.2;
    },
  };
}
