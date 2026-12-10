// Basit 2D (XZ düzlemi) çarpışma: döndürülebilir kutular (OBB) + daireler.
export const colliders = [];

// cx,cz merkez; w,d boyut; rot (radyan, Y ekseni etrafında)
export function addBox(cx, cz, w, d, rot = 0, tag = null) {
  const c = { type: 'box', cx, cz, hw: w / 2, hd: d / 2, cos: Math.cos(rot), sin: Math.sin(rot), tag, on: true };
  colliders.push(c);
  return c;
}

export function addCircle(x, z, r, tag = null) {
  const c = { type: 'circle', x, z, r, tag, on: true };
  colliders.push(c);
  return c;
}

export function removeCollider(c) {
  const i = colliders.indexOf(c);
  if (i >= 0) colliders.splice(i, 1);
}

// pos: {x, z} (Vector3 de olur). Çarpışmadan dışarı iter. true = bir şeye değdi.
export function collide(pos, r) {
  let hit = false;
  for (const c of colliders) {
    if (!c.on) continue;
    if (c.type === 'circle') {
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const min = r + c.r, d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2), push = (min - d) / d;
        pos.x += dx * push; pos.z += dz * push; hit = true;
      }
      continue;
    }
    // kutunun yerel uzayına çevir
    const dx = pos.x - c.cx, dz = pos.z - c.cz;
    const lx = dx * c.cos - dz * c.sin;
    const lz = dx * c.sin + dz * c.cos;
    if (Math.abs(lx) > c.hw + r || Math.abs(lz) > c.hd + r) continue;
    const qx = Math.max(-c.hw, Math.min(c.hw, lx));
    const qz = Math.max(-c.hd, Math.min(c.hd, lz));
    let ex = lx - qx, ez = lz - qz;
    let d2 = ex * ex + ez * ez;
    let nx, nz, pen;
    if (d2 > 1e-8) {
      if (d2 >= r * r) continue;
      const d = Math.sqrt(d2);
      nx = ex / d; nz = ez / d; pen = r - d;
    } else {
      // merkez kutunun içinde: en yakın kenardan çık
      const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz);
      if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; pen = px + r; }
      else { nx = 0; nz = Math.sign(lz) || 1; pen = pz + r; }
    }
    // dünya uzayına geri döndür
    const wx = nx * c.cos + nz * c.sin;
    const wz = -nx * c.sin + nz * c.cos;
    pos.x += wx * pen; pos.z += wz * pen; hit = true;
  }
  return hit;
}
