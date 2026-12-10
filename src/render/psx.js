// PSX görünümü: 320x240 hissi + vertex snapping + AFFINE doku eğilmesi + 15-bit renk/dither + gouraud ışık.
// (Tomb Raider / PS1 referansı: dokular yakından "kayar", köşeler titrer.)
import * as THREE from 'three';

export const INTERNAL_HEIGHT = 240;
const SNAP = { value: new THREE.Vector2(160, 120) };

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  function resize(camera) {
    const aspect = window.innerWidth / window.innerHeight;
    const h = INTERNAL_HEIGHT, w = Math.round(h * aspect);
    renderer.setSize(w, h, false);
    // PS1'de köşeler tam piksele oturur; biraz daha kaba ızgara titremeyi belirginleştirir
    SNAP.value.set(w / 2.6, h / 2.6);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  return { renderer, resize };
}

function addPsx(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSnap = SNAP;
    shader.vertexShader = 'uniform vec2 uSnap;\nvarying float vAffW;\n' + shader.vertexShader.replace(
      '#include project_vertex',
      `#include project_vertex
       vec4 sp = gl_Position;
       sp.xyz /= sp.w;
       sp.xy = floor(sp.xy * uSnap + 0.5) / uSnap;
       sp.xyz *= sp.w;
       gl_Position = sp;
       vAffW = gl_Position.w;
       #ifdef USE_MAP
         vMapUv *= vAffW;
       #endif`
    );
    shader.fragmentShader = 'varying float vAffW;\n' + shader.fragmentShader
      .replace('#include map_fragment',
        `#ifdef USE_MAP
           vec4 sampledDiffuseColor = texture2D( map, vMapUv / vAffW ); // affine (perspektifsiz) doku
           diffuseColor *= sampledDiffuseColor;
         #endif`)
      .replace('#include dithering_fragment',
        `#include dithering_fragment
         { vec2 q = mod(floor(gl_FragCoord.xy), 4.0);
           float b = (mod(q.x * 3.0 + q.y * 7.0, 16.0) / 16.0 - 0.5) * 0.6;
           gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + 0.5 + b) / 31.0; }`);
  };
  return mat;
}

const matCache = new Map();
export function psxMat(opts = {}) {
  const key = JSON.stringify({ ...opts, map: opts.map ? opts.map.uuid : null });
  if (!opts.noCache && matCache.has(key)) return matCache.get(key);
  const { noCache, ...rest } = opts;
  const m = addPsx(new THREE.MeshLambertMaterial({ ...rest }));
  if (!noCache) matCache.set(key, m);
  return m;
}

export function psxBasic(opts = {}) { return addPsx(new THREE.MeshBasicMaterial(opts)); }

// Dünya ölçekli UV'li kutu. Affine bozulma büyük yüzlerde aşırı olmasın diye ~seg metrede bölünür.
export function worldBox(w, h, d, sx = 4, sy = sx, seg = 5) {
  const n = (v) => Math.max(1, Math.min(12, Math.ceil(v / seg)));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  const uv = g.attributes.uv, nr = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i));
    const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a / sx, uv.getY(i) * b / sy);
  }
  return g;
}
