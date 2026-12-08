// Vách đá + thác nước: khối núi dựng bằng lưới độ cao (mặt trước dựng đứng, đỉnh bằng phủ cây), ảnh vách đá thật `vach`.
// Thác là dải nước bám theo mặt vách, shader nước chảy (học rung-nui/phu.js của skill).
import * as THREE from 'three';
import { noise2 } from '../nature-parts.js';
import { A } from './anh.js';
import { luoi } from './dung.js';

/** Ảnh vách đá: bớt đỏ nâu, thành đá xám ấm (ảnh gốc `vach` hơi đất sét). */
function anhVach() {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.filter = 'saturate(0.32) brightness(1.18) contrast(1.05)'; try { g.drawImage(A.vach, 0, 0, S, S); } catch (e) { g.fillStyle = '#8a8a82'; g.fillRect(0, 0, S, S); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const FALL_Z = -34;
export const FACE_Z = FALL_Z - 5;                 // mép trước của vách ở giữa
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const zf = (x) => FACE_Z + (x / 38) ** 2 * 6 + (noise2(x * 0.35 + 11, 3) - 0.5) * 3.2 * smooth(2.5, 6, Math.abs(x));   // mép trước cong ôm quảng trường, lồi lõm

/** Độ cao khối núi tại (x, s): s = khoảng cách lùi vào trong từ mép trước. */
export function caoVach(x, s) {
  const ax = Math.abs(x);
  const hm = 31 * (1 - smooth(14, 41, ax)) + 4 * (1 - smooth(26, 42, ax));
  const kenh = 2.3 * Math.exp(-(x * x) / 4.5) * smooth(1.5, 7, s);         // lòng suối cắt vào đỉnh
  const nhieu = (noise2(x * 0.3 + 4, s * 0.45 + 2) - 0.5) * 5 + (noise2(x * 0.9, s * 0.9 + 7) - 0.5) * 1.6 + (noise2(x * 1.15 + 3, s * 0.18) - 0.5) * 4 + (Math.abs(noise2(x * 0.5, s * 0.6 + 9) - 0.5) - 0.25) * 6;
  const ban = smooth(2.5, 6, ax) * (1 - smooth(30, 39, ax));               // giữa giữ mịn để dải nước bám sát; hai đầu vách cũng mịn (gờ đá ở |x| ~38 nhìn từ toàn cảnh thành vệt nâu dài)
  const dau = s <= 0 ? -0.4 * -s : 1 - Math.exp(-s / (1.5 + 7 * smooth(20, 34, ax)));   // hai đầu vách thoải thành dốc cỏ (mép dựng đứng ở đó nhìn từ toàn cảnh thành vệt nâu)
  const sau = 1 - smooth(22, 42, s);
  const bien = smooth(0, 8, 40 - ax) * smooth(0, 3, 44 - s);                // mép khối chìm xuống dưới đất
  return (hm - kenh) * dau * sau + nhieu * ban * Math.min(1, dau * 2) * 0.55 * sau - (1 - bien) * 1.2;
}

export function taoVach(group) {
  const NX = 96, X0 = -42, X1 = 42;
  const ss = [-2, -1, -0.4, 0, 0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 3, 4, 5.3, 7, 9, 12, 16, 21, 27, 34, 42];
  const pos = [], uv = [], col = [], idx = [];
  const c = new THREE.Color();
  ss.forEach((s) => {
    for (let i = 0; i <= NX; i++) {
      const x = X0 + (i / NX) * (X1 - X0), y = caoVach(x, s);
      pos.push(x, y, zf(x) - s); uv.push(x / 8, y / 8 + s * 0.1);
    }
  });
  const W = NX + 1;
  for (let j = 0; j < ss.length - 1; j++) for (let i = 0; i < NX; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nrm = g.attributes.normal, p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const ny = nrm.getY(k), y = p.getY(k), flat = smooth(0.55, 0.88, ny);
    const rem = noise2(p.getX(k) * 0.22 + 5, y * 0.3 + 3) * smooth(0.45, 0.8, ny);                 // rêu loang trên mặt thoải
    const duoi = (1 - smooth(5, 15, y)) * smooth(25, 32, Math.abs(p.getX(k)));                    // hai đầu vách thấp: phủ cỏ cho liền với đất (không thành vệt đá nâu khi nhìn toàn cảnh)
    c.setRGB(0.78, 0.8, 0.77).lerp(new THREE.Color(0.40, 0.66, 0.30), Math.max(flat * 0.9, (rem - 0.5) * 2.2, duoi));
    c.multiplyScalar((0.7 + 0.3 * smooth(0, 5, y)) * (0.9 + noise2(p.getX(k) * 0.5, y * 0.5) * 0.2));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, (() => { const mp = anhVach(); return new THREE.MeshLambertMaterial({ map: mp, vertexColors: true, color: 0xffffff, emissive: 0x8a8c86, emissiveMap: mp, emissiveIntensity: 0.5 }); })());
  group.add(mesh);
  return mesh;
}

/** Dải nước thác bám theo vách. */
export function taoThac(group, uTime) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: { uTime, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
      void main() {
        float roi = pow(vUv.y, 0.8) * 10.0;
        float soi = n(vec2(vUv.x * 17.0, roi * 0.9 - uTime * 2.4)) * 0.55 + n(vec2(vUv.x * 41.0 + 3.0, roi * 2.1 - uTime * 4.6)) * 0.45;
        float mang = n(vec2(vUv.x * 5.0, roi * 1.7 - uTime * 3.2));
        float mep = smoothstep(0.0, 0.26, vUv.x + (mang - 0.5) * 0.26) * smoothstep(0.0, 0.26, 1.0 - vUv.x + (n(vec2(9.0, roi * 1.5 - uTime * 3.0)) - 0.5) * 0.26);
        float a = mep * clamp(0.3 + smoothstep(0.34, 0.74, soi) * 0.8 + (mang - 0.5) * 0.4, 0.0, 0.95) * smoothstep(0.0, 0.03, vUv.y);
        vec3 mau = mix(vec3(0.52, 0.68, 0.74), vec3(0.98, 0.99, 1.0), smoothstep(0.35, 0.8, soi));
        gl_FragColor = vec4(pow(mau, vec3(2.2)), a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const N = 44, S = (k) => 8.5 * Math.pow(1 - k / N, 1.7) - 0.7;
  const g = luoi(10, N, (u, v) => {
    const s = S(v * N), w = 3.7 + 1.5 * v, x = (u - 0.5) * w + Math.sin(v * 6 + 1) * 0.12;
    const y = Math.max(0.08, caoVach(x, s) + 0.2);
    return [x, y, zf(x) - s + 0.34 + (s > 3 ? 0.1 : 0)];
  }, [1, 1]);
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3; group.add(mesh);
  return mesh;
}
