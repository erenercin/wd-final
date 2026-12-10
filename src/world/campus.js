// Kampüsü kodla kurar: zemin, yollar, binalar, duvarlar, bariyerler, ağaçlar, dekor.
import * as THREE from 'three';
import { psxMat, worldBox } from '../render/psx.js';
import { addBox, addCircle, removeCollider } from './collision.js';
import {
  ROADS, BUILDINGS, WALLS, BARRIERS, KAHVE, PLAZA_HAZ, BOUNDS, GATE, JUNCTION, distToPolyline, SLOPE,
} from './layout.js';

let seed = 4242;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function buildCampus(scene, T) {
  const blockers = [];       // kamera çarpışması için
  const world = new THREE.Group();
  scene.add(world);

  // ---------- Zemin ----------
  const groundGeo = new THREE.PlaneGeometry(700, 700, 100, 100); // affine için sık bölünmüş
  groundGeo.rotateX(-Math.PI / 2);
  const uv = groundGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 700 / 6, uv.getY(i) * 700 / 6);
  const ground = new THREE.Mesh(groundGeo, psxMat({ map: T.grass }));
  world.add(ground);

  // ---------- Yollar (dünya hizalı UV: kesişimlerde titreme olmaz) ----------
  const layers = {
    kaldirim: { tex: T.kaldirim, y: 0.03, s: 2, pos: [], uv: [] },
    parke:    { tex: T.parke,    y: 0.06, s: 2, pos: [], uv: [] },
    seritler: { tex: T.parkeRed, y: 0.075, s: 2, pos: [], uv: [] },
    asfalt:   { tex: T.asphalt,  y: 0.05, s: 3, pos: [], uv: [] },
  };
  // uzun parçaları ~5m'lik dilimlere böl (affine doku bozulması abartılmasın)
  const quad = (L, ax, az, bx, bz, w) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 5));
    for (let i = 0; i < n; i++) quad1(L, ax + (bx - ax) * i / n, az + (bz - az) * i / n, ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n, w);
  };
  const quad1 = (L, ax, az, bx, bz, w) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const nx = -dz / len * w / 2, nz = dx / len * w / 2;
    const p = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    for (const i of [0, 1, 2, 0, 2, 3]) { // yukarı bakan yüz
      L.pos.push(p[i][0], L.y, p[i][1]);
      L.uv.push(p[i][0] / L.s, p[i][1] / L.s);
    }
  };
  const disc = (L, cx, cz, r, seg = 12) => {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const pts = [[cx, cz], [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r]];
      for (const [x, z] of pts) { L.pos.push(x, L.y, z); L.uv.push(x / L.s, z / L.s); }
    }
  };
  const rect = (L, x0, z0, x1, z1) => quad(L, x0, (z0 + z1) / 2, x1, (z0 + z1) / 2, Math.abs(z1 - z0));

  for (const [name, r] of Object.entries(ROADS)) {
    const pts = r.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      quad(layers.kaldirim, ax, az, bx, bz, r.w + 3);
      quad(layers.parke, ax, az, bx, bz, r.w);
      // fotoğraflardaki kırmızı enine şeritler
      if (r.w >= 8) {
        const len = Math.hypot(bx - ax, bz - az);
        for (let s = 6; s < len - 3; s += 14) {
          const t0 = s / len, t1 = (s + 1.6) / len;
          quad(layers.seritler, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, r.w);
        }
      }
    }
    for (let i = 0; i < pts.length; i++) {
      disc(layers.kaldirim, pts[i][0], pts[i][1], (r.w + 3) / 2);
      disc(layers.parke, pts[i][0], pts[i][1], r.w / 2);
    }
  }
  disc(layers.kaldirim, JUNCTION.x, JUNCTION.z, 11);
  disc(layers.parke, JUNCTION.x, JUNCTION.z, 9);
  disc(layers.kaldirim, PLAZA_HAZ.x, PLAZA_HAZ.z, PLAZA_HAZ.r, 16);
  rect(layers.asfalt, -12, -61, 44, -47.5);   // DK otoparkı (mavi)
  rect(layers.kaldirim, -18, -64, 42, -61);   // DK önü kaldırım

  for (const L of Object.values(layers)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2));
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, psxMat({ map: L.tex })));
  }

  // ---------- Binalar ----------
  const roofTex = T.roof.clone(); roofTex.needsUpdate = true; roofTex.repeat.set(10, 10);
  const roofMat = psxMat({ map: roofTex });
  const flatMat = psxMat({ map: T.concrete });
  const plain = psxMat({ color: 0xe6e1d5 });
  for (const b of BUILDINGS) {
    const facadeMat = psxMat({ map: T[b.tex] });
    const geo = worldBox(b.w, b.h, b.d, 3.5, 3.5);
    const mesh = new THREE.Mesh(geo, [facadeMat, facadeMat, b.roof === 'flat' ? flatMat : plain, plain, facadeMat, facadeMat]);
    mesh.position.set(b.x, b.h / 2, b.z);
    mesh.rotation.y = b.rot || 0;
    world.add(mesh); blockers.push(mesh);
    addBox(b.x, b.z, b.w, b.d, b.rot || 0, 'bina');
    if (b.roof === 'flat') {
      // parapet
      const par = new THREE.Mesh(worldBox(b.w + 0.6, 1, b.d + 0.6, 4), psxMat({ color: 0xf1ede4 }));
      par.position.set(b.x, b.h + 0.2, b.z); par.scale.set(1, 1, 1);
      world.add(par);
    } else {
      const rg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
      rg.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(rg, roofMat);
      roof.scale.set(b.w + 1.6, Math.min(5, b.d * 0.35), b.d + 1.6);
      roof.position.set(b.x, b.h + roof.scale.y / 2, b.z);
      world.add(roof);
    }
  }

  // DK: girişte cam kule (fotoğraftaki yuvarlak tuğla merdiven kulesi)
  {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 22, 8), psxMat({ map: T.brickWall }));
    tower.position.set(-14, 11, -62); world.add(tower); blockers.push(tower);
    addCircle(-14, -62, 3.1);
  }

  // Hazırlık: tabela + kapı
  {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), psxMat({ map: T.signHaz }));
    sign.position.set(80, 9.6, 59.1); world.add(sign);
    const door = new THREE.Mesh(new THREE.BoxGeometry(5, 3.4, 0.4), psxMat({ color: 0x3e5664 }));
    door.position.set(80, 1.7, 59.1); world.add(door);
    // havuz (fotoğraftaki mavi havuz)
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.7, 12), psxMat({ color: 0xd9d4c8 }));
    pool.position.set(108, 0.35, 52); world.add(pool);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.05, 12), psxMat({ color: 0x4f9ccf }));
    water.position.set(108, 0.72, 52); world.add(water);
    addCircle(108, 52, 5);
  }

  // ---------- Kahve köşesi ----------
  {
    const g = new THREE.Group();
    g.position.set(KAHVE.x, 0, KAHVE.z); g.rotation.y = KAHVE.rot; world.add(g);
    const body = new THREE.Mesh(worldBox(KAHVE.w, 3.4, KAHVE.d, 3), [plain, plain, roofMat, plain, plain, plain]);
    body.position.y = 1.7; g.add(body); blockers.push(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(KAHVE.w + 1, 0.4, KAHVE.d + 1), psxMat({ color: 0x7a3326 }));
    roof.position.y = 3.6; g.add(roof);
    // önde tente + direkler (fotoğraftaki beyaz tente)
    const tent = new THREE.Mesh(new THREE.BoxGeometry(KAHVE.w + 2, 0.2, 6), psxMat({ color: 0xefe6c8 }));
    tent.position.set(0, 3.1, KAHVE.d / 2 + 3); g.add(tent);
    const postMat = psxMat({ color: 0xf4f1ea });
    for (const px of [-KAHVE.w / 2 - 0.5, 0, KAHVE.w / 2 + 0.5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), postMat);
      p.position.set(px, 1.5, KAHVE.d / 2 + 5.8); g.add(p);
    }
    // masalar + kırmızı sandalyeler
    const tableMat = psxMat({ color: 0x3b2f27 }), chairMat = psxMat({ color: 0xc8322a });
    for (let i = 0; i < 4; i++) {
      const tx = -4.5 + i * 3, tz = KAHVE.d / 2 + 2.6 + (i % 2) * 1.6;
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), tableMat); t.position.set(tx, 0.4, tz); g.add(t);
      for (const s of [-1, 1]) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), chairMat); c.position.set(tx + s * 0.95, 0.45, tz); g.add(c);
      }
    }
    // kahvenin çarpışması (gövde)
    addBox(KAHVE.x, KAHVE.z, KAHVE.w, KAHVE.d, KAHVE.rot);
    // tabela
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
    const cg = cv.getContext('2d'); cg.fillStyle = '#2c1d14'; cg.fillRect(0, 0, 128, 32);
    cg.fillStyle = '#f2b43c'; cg.font = 'bold 20px Arial'; cg.textAlign = 'center'; cg.fillText('KAHVE', 64, 23);
    const st = new THREE.CanvasTexture(cv); st.magFilter = st.minFilter = THREE.NearestFilter; st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), psxMat({ map: st }));
    sign.position.set(0, 4.3, KAHVE.d / 2 + 0.55); g.add(sign);
  }

  // ---------- Giriş kapısı (fotoğraftaki: beyaz kolon, tuğla, mavi tabela) ----------
  {
    const brick = psxMat({ map: T.brickWall }), white = psxMat({ color: 0xf1eee7 });
    const gx = GATE.x;
    for (const side of [-1, 1]) {
      const zc = GATE.z + side * 9;
      const blk = new THREE.Mesh(worldBox(8, 4.2, 6, 2), brick);
      blk.position.set(gx, 2.1, zc); world.add(blk); blockers.push(blk);
      addBox(gx, zc, 8, 6);
    }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 25), white);
    slab.position.set(gx, 5.1, GATE.z); world.add(slab);
    const roofG = new THREE.Mesh(new THREE.BoxGeometry(11, 0.5, 26), roofMat);
    roofG.position.set(gx, 5.85, GATE.z); world.add(roofG);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), psxMat({ map: T.sign }));
    sign.position.set(gx - 5.05, 4.6, GATE.z); sign.rotation.y = -Math.PI / 2; world.add(sign);
    for (const z of [-3.5, 3.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.6, 0.6), white);
      col.position.set(gx + 4, 2.3, GATE.z + z + (z > 0 ? 1.5 : -1.5)); world.add(col);
    }
    // güvenlik kulübesi (kapının içinde, güneyde)
    const booth = new THREE.Mesh(worldBox(3, 2.8, 3, 1.5), brick);
    booth.position.set(-119, 1.4, 4.8); world.add(booth); blockers.push(booth);
    const bRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6), white);
    bRoof.position.set(-119, 2.95, 4.8); world.add(bRoof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1), psxMat({ color: 0x6f93a6 }));
    win.position.set(-119, 1.9, 3.29); win.rotation.y = Math.PI; world.add(win);
    addBox(-119, 4.8, 3, 3);
    // kırık bariyer kolu
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 5), psxMat({ map: T.tape }));
    arm.position.set(-124, 0.3, -1); arm.rotation.set(0.1, 0.4, 0); world.add(arm);
    // bayraklar (fotoğraftaki direkler)
    const pole = psxMat({ color: 0xb8bcc0 });
    const flagCols = [0xd22f2f, 0xf3f3f3, 0x2f4f9a, 0xf3f3f3, 0x2f4f9a];
    flagCols.forEach((c, i) => {
      const px = -152 + i * 3.2, pz = 4;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 5), pole);
      p.position.set(px, 4.5, pz); world.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), psxMat({ color: c, side: THREE.DoubleSide }));
      f.position.set(px + 0.95, 8.2, pz); world.add(f);
      addCircle(px, pz, 0.2);
    });
  }

  // ---------- İstinat duvarları ----------
  const wallMat = psxMat({ map: T.concrete });
  for (const [x1, z1, x2, z2] of WALLS) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
    const m = new THREE.Mesh(worldBox(len + 0.6, 1.6, 0.6, 2, 1.6), wallMat);
    m.position.set((x1 + x2) / 2, 0.8, (z1 + z2) / 2); m.rotation.y = rot;
    world.add(m);
    addBox((x1 + x2) / 2, (z1 + z2) / 2, len + 0.6, 0.6, rot, 'duvar');
  }

  // ---------- Bölüm bariyerleri ----------
  const barriers = {};
  for (const [name, B] of Object.entries(BARRIERS)) barriers[name] = makeBarrier(world, T, B);

  // ---------- Ağaçlar (instanced) ----------
  const trees = { decid: [], pine: [] };
  const okForTree = (x, z, margin = 2) => {
    for (const r of Object.values(ROADS)) if (distToPolyline(x, z, r.pts) < r.w / 2 + 1.5 + margin) return false;
    for (const b of BUILDINGS) if (Math.abs(x - b.x) < b.w / 2 + 3 && Math.abs(z - b.z) < b.d / 2 + 3) return false;
    for (const [x1, z1, x2, z2] of WALLS) if (distToPolyline(x, z, [[x1, z1], [x2, z2]]) < 1.6) return false;
    if (Math.hypot(x - KAHVE.x, z - KAHVE.z) < 13) return false;
    if (Math.hypot(x - PLAZA_HAZ.x, z - PLAZA_HAZ.z) < PLAZA_HAZ.r + 2) return false;
    if (Math.hypot(x - JUNCTION.x, z - JUNCTION.z) < 14) return false;
    if (x > -64 && x < 50 && z > -66 && z < -44) return false; // otopark
    if (x < -106 && x > -160 && Math.abs(z - GATE.z) < 12) return false;
    return true;
  };
  // yol kenarı ağaç dizileri
  for (const [name, r] of Object.entries(ROADS)) {
    if (name === 'giris') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let s = 5; s < len; s += 11) {
        for (const side of [-1, 1]) {
          const off = r.w / 2 + 4.2 + rnd() * 1.5;
          const x = ax + (bx - ax) * s / len + nx * off * side, z = az + (bz - az) * s / len + nz * off * side;
          if (okForTree(x, z, 0)) trees.decid.push([x, z, 0.9 + rnd() * 0.5, rnd() < 0.3 ? 'bordo' : 'yesil', true]);
        }
      }
    }
  }
  // dağınık ağaçlar
  for (let i = 0; i < 260; i++) {
    const x = BOUNDS.minX + 6 + rnd() * (BOUNDS.maxX - BOUNDS.minX - 12);
    const z = BOUNDS.minZ + 6 + rnd() * (BOUNDS.maxZ - BOUNDS.minZ - 12);
    if (!okForTree(x, z, 3)) continue;
    if (x < -106.5) continue;
    if (rnd() < 0.5) trees.pine.push([x, z, 0.8 + rnd() * 0.6, null, true]);
    else trees.decid.push([x, z, 0.9 + rnd() * 0.6, rnd() < 0.25 ? 'bordo' : 'yesil', true]);
  }
  // harita dışı orman halkası (sınırı saklar)
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2;
    const x = (BOUNDS.minX + BOUNDS.maxX) / 2 + Math.cos(a) * (170 + rnd() * 90);
    const z = (BOUNDS.minZ + BOUNDS.maxZ) / 2 + Math.sin(a) * (120 + rnd() * 90);
    if (Math.abs(z - GATE.z) < 14 && x < BOUNDS.minX) continue;
    trees.pine.push([x, z, 1 + rnd() * 0.8, null, false]);
  }
  for (let i = 0; i < 500; i++) { // sınır içine yakın sık çam şeridi
    const edge = (rnd() * 4) | 0, t = rnd();
    let x, z;
    if (edge === 0) { x = BOUNDS.minX + 52 + t * (BOUNDS.maxX - BOUNDS.minX - 52); z = BOUNDS.minZ - 2 - rnd() * 40; }
    else if (edge === 1) { x = BOUNDS.minX + t * (BOUNDS.maxX - BOUNDS.minX); z = BOUNDS.maxZ + 2 + rnd() * 40; }
    else if (edge === 2) { x = BOUNDS.maxX + 2 + rnd() * 40; z = BOUNDS.minZ + t * (BOUNDS.maxZ - BOUNDS.minZ); }
    else { x = -108 - rnd() * 60; z = (rnd() < 0.5 ? GATE.z - 14 - rnd() * 90 : GATE.z + 14 + rnd() * 90); }
    if (x < -106.5 && x > -160 && Math.abs(z - GATE.z) < 13) continue;
    if (x < -106.5 && x > -156 && z > -32 && z < -12) continue; // yurt binası
    trees.pine.push([x, z, 0.9 + rnd() * 0.8, null, false]);
  }
  plantTrees(world, trees);

  // ---------- Lambalar, banklar, arabalar ----------
  const lampMat = psxMat({ color: 0x4b4f53 }), lampHead = psxMat({ color: 0xfff1c9, emissive: 0xffd27a });
  const lamp = (x, z) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6, 5), lampMat); p.position.set(x, 3, z); world.add(p);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), lampHead); h.position.set(x, 6.1, z); world.add(h);
    addCircle(x, z, 0.2);
  };
  for (const [name, r] of Object.entries(ROADS)) {
    if (r.w < 8) continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let s = 10; s < len - 4; s += 26) {
        const x = ax + (bx - ax) * s / len + nx * (r.w / 2 + 1.2), z = az + (bz - az) * s / len + nz * (r.w / 2 + 1.2);
        lamp(x, z);
      }
    }
  }
  const benchMat = psxMat({ color: 0x6b4a2f }), benchLeg = psxMat({ color: 0x2b2b2b });
  const bench = (x, z, rot) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 0.6), benchMat); seat.position.y = 0.5; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.1), benchMat); back.position.set(0, 0.85, -0.28); g.add(back);
    for (const s of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.6), benchLeg); l.position.set(s, 0.25, 0); g.add(l); }
    world.add(g); addBox(x, z, 2, 0.7, rot);
  };
  bench(88, 62, Math.PI * 0.2); bench(108, 64, -Math.PI * 0.2); bench(-60, 48.5, Math.PI);
  bench(-10, 48.5, Math.PI); bench(30, 23.5, Math.PI); bench(-40, -16.5, 0); bench(20, -17, 0);
  bench(-94, -12, Math.PI * 0.6);

  const carCols = [0xc9cbcf, 0xe9e9e9, 0xb5b8bc, 0x2a2d33, 0xe9e9e9, 0x8a2a22, 0x2c4a7a];
  const car = (x, z, rot) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    const col = carCols[(rnd() * carCols.length) | 0];
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 1.8), psxMat({ color: col })); body.position.y = 0.65; g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.6), psxMat({ color: 0x47606e })); cab.position.set(-0.2, 1.35, 0); g.add(cab);
    const wheelM = psxMat({ color: 0x151515 });
    for (const [wx, wz] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.25), wheelM); w.position.set(wx, 0.3, wz); g.add(w);
    }
    world.add(g); addBox(x, z, 4.3, 1.9, rot, 'araba');
  };
  for (let i = 0; i < 9; i++) car(-6 + i * 5.6, -58, Math.PI / 2 + (rnd() - 0.5) * 0.1);
  for (let i = 0; i < 5; i++) if (rnd() < 0.8) car(-4 + i * 5.6, -50.5, Math.PI / 2);
  car(-112, -10, 0.05); car(-150, -9.5, 0); car(-60, 24.8, 0.02); car(10, 24.9, -0.02); car(60, 15.5, 0.03);
  car(-108.5, 22, Math.PI / 2 + 0.1); car(70, 68, 0.6); car(-30, 68.5, 0); car(112, 0, Math.PI / 2 + 0.4);
  car(40, 76.5, 0.01);

  // ---------- Güney sınırı: duvar + çit (ağaçlar zaten dışarıda) ----------
  {
    const len = 240, cx = 14, cz = 84;
    const wall = new THREE.Mesh(worldBox(len, 1, 0.5, 2, 1), wallMat);
    wall.position.set(cx, 0.5, cz); world.add(wall);
    addBox(cx, cz, len, 0.6, 0, 'duvar');
    const postMat = psxMat({ color: 0x2c3a2c });
    for (let x = cx - len / 2; x <= cx + len / 2; x += 3) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), postMat); p.position.set(x, 1.7, cz); world.add(p);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.06), postMat); rail.position.set(cx, 2.35, cz); world.add(rail);
  }
  // ---------- DK'nın doğusunda büyük otopark ----------
  {
    const L = { tex: T.asphalt, y: 0.05, s: 3, pos: [], uv: [] };
    rect(L, 44, -94, 112, -66);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2));
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, psxMat({ map: L.tex })));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) if (rnd() < 0.55) car(50 + i * 6, -90 + r * 9, Math.PI / 2 + (rnd() - 0.5) * 0.15);
  }
  // ---------- Arkada dağ ----------
  {
    const rock = psxMat({ color: 0x3d4636, flatShading: true }), rock2 = psxMat({ color: 0x4a4a44, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const r = 45 + rnd() * 40, h = 35 + rnd() * 45;
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 2), i % 3 ? rock : rock2);
      m.position.set(-160 + i * 42 + rnd() * 20, h / 2 - 4, -150 - rnd() * 50);
      world.add(m);
    }
  }

  // eğim: dikeyleri bozmadan kaydırma (shear) matrisi -> y += SLOPE * (100 - z)
  world.matrixAutoUpdate = false;
  world.matrix.set(1, 0, 0, 0, 0, 1, -SLOPE, SLOPE * 100, 0, 0, 1, 0, 0, 0, 0, 1);
  world.updateMatrixWorld(true);
  return { world, blockers, barriers };
}

function makeBarrier(world, T, B) {
  const [ax, az] = B.a, [bx, bz] = B.b;
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
  const g = new THREE.Group();
  g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.rotation.y = rot;
  const hz = psxMat({ map: T.hazard });
  const post = psxMat({ color: 0x2b2b2b });
  for (const y of [0.55, 1.15]) {
    const rail = new THREE.Mesh(worldBox(len, 0.35, 0.2, 1.4, 0.35), hz);
    rail.position.y = y; g.add(rail);
  }
  const n = Math.max(2, Math.round(len / 3));
  for (let i = 0; i <= n; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.5), post);
    p.position.set(-len / 2 + (len * i) / n, 0.7, 0); g.add(p);
  }
  // biraz dağınıklık: devrik koni + bant
  const tape = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.02), psxMat({ map: T.tape }));
  tape.position.set(0, 1.55, 0.15); tape.rotation.z = 0.04; g.add(tape);
  const coneM = psxMat({ color: 0xe8642c });
  for (const s of [-0.35, 0.3]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 5), coneM);
    c.position.set(len * s, 0.4, 0.9); g.add(c);
  }
  world.add(g);
  const col = addBox((ax + bx) / 2, (az + bz) / 2, len, 0.8, rot, 'bariyer');
  let opening = 0;
  return {
    group: g, x: (ax + bx) / 2, z: (az + bz) / 2, open: false,
    openNow() { this.open = true; removeCollider(col); opening = 0.001; },
    update(dt) {
      if (!opening || opening >= 1) return;
      opening = Math.min(1, opening + dt * 0.8);
      g.position.y = -opening * 1.8;
      g.rotation.z = opening * 0.3;
      if (opening >= 1) g.visible = false;
    },
  };
}

function plantTrees(world, trees) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 1, 5);
  const crownGeo = new THREE.IcosahedronGeometry(1, 0);
  const pineGeo = new THREE.ConeGeometry(1, 1, 6);
  const trunkMat = psxMat({ color: 0x5a4332 });
  const crownMat = psxMat({ color: 0xffffff, noCache: true });
  const total = trees.decid.length + trees.pine.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, total);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, trees.decid.length);
  const pines = new THREE.InstancedMesh(pineGeo, crownMat, trees.pine.length);
  let ti = 0;
  trees.decid.forEach(([x, z, s, kind, col], i) => {
    dummy.position.set(x, 1.4 * s, z); dummy.scale.set(s, 2.8 * s, s); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
    dummy.position.set(x, 3.8 * s, z); dummy.scale.set(2.3 * s, 2.1 * s, 2.3 * s); dummy.rotation.y = x * 7.1; dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    color.set(kind === 'bordo' ? 0x6e2230 : [0x4f8a32, 0x5d9a3a, 0x6aa242][i % 3]);
    crowns.setColorAt(i, color);
    if (col) addCircle(x, z, 0.4 * s);
  });
  trees.pine.forEach(([x, z, s, , col], i) => {
    dummy.position.set(x, 0.8 * s, z); dummy.scale.set(s, 1.6 * s, s); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
    dummy.position.set(x, 4.4 * s, z); dummy.scale.set(2.2 * s, 6.5 * s, 2.2 * s); dummy.rotation.y = z * 3.3; dummy.updateMatrix();
    pines.setMatrixAt(i, dummy.matrix);
    color.set([0x2f5a2c, 0x376534, 0x2a4f27][i % 3]);
    pines.setColorAt(i, color);
    if (col) addCircle(x, z, 0.35 * s);
  });
  for (const m of [trunks, crowns, pines]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; world.add(m); }
}
