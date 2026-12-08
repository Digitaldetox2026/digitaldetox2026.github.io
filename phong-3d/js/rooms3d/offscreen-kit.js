// Đồ nghề dùng chung cho phòng "Ngoài màn hình" (offscreen-*.js): toạ độ các vật, gộp khối cho ít lệnh vẽ, lát cỏ/lá bằng InstancedMesh.
// Mọi toạ độ là toạ độ TRONG PHÒNG (tâm phòng = 0,0; mặt trước/lối ra ở z = +8; cổng vườn ở phía -z).
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

export const uTime = { value: 0 };   // giờ chạy cho gió lay lá và đàn chim/bướm (cập nhật mỗi khung hình)

/** Chỗ đặt các vật chạm được. yaw: hướng mặt trước (mặt trước của vật quay về -z khi yaw = 0). */
export const SPOT = {
  sach:   { x: -3.7, z: 1.2,  yaw: -0.55 },
  xe:     { x: -5.55, z: -1.35, yaw: 0 },
  bong:   { x: 3.0,  z: -0.9, yaw: 0 },
  ve:     { x: 5.2,  z: -3.1, yaw: 0.5 },
  picnic: { x: 3.9,  z: 1.7,  yaw: 0.2 },
  cay:    { x: -2.9, z: -5.2, yaw: 0.15 },
  cong:   { x: 0,    z: -7.4 },                 // cổng vườn ở tường sau
  caoLon: { x: -6.1, z: -2.9 },                 // cây lớn bên trái (xe đạp dựa vào)
  caoLon2: { x: 6.2, z: -5.3 },
};
/** Vòng tròn cấm cỏ/hoa (vật nằm trên đất) để cỏ không xuyên vào đồ. [x, z, bánKính] */
export const KEEP = [
  [SPOT.sach.x, SPOT.sach.z, 1.0], [SPOT.xe.x, SPOT.xe.z, 0.9], [SPOT.bong.x, SPOT.bong.z, 0.9], [SPOT.ve.x, SPOT.ve.z, 0.9],
  [SPOT.picnic.x, SPOT.picnic.z, 1.4], [SPOT.cay.x, SPOT.cay.z, 1.3], [SPOT.caoLon.x, SPOT.caoLon.z, 0.5], [SPOT.caoLon2.x, SPOT.caoLon2.z, 0.5],
];
export const onPath = (x, z, w = 1.0) => Math.abs(x) < w && z < 3.6 && z > -8.5;

const _d = new THREE.Object3D(), _c = new THREE.Color();
/** Rải một lô vật giống nhau bằng một lệnh vẽ. list: [{ p, q, s, mau:[r,g,b] }]. */
export function rai(geo, mat, list, parent) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  list.forEach((it, i) => {
    _d.position.set(...it.p); _d.rotation.set(...(it.q ?? [0, 0, 0]), 'YXZ'); _d.scale.set(...(it.s ?? [1, 1, 1]));
    _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
    if (it.mau) m.setColorAt(i, _c.setRGB(...it.mau, THREE.SRGBColorSpace));
  });
  m.count = list.length; m.userData.full = list.length;
  m.computeBoundingSphere(); m.frustumCulled = true;
  if (parent) parent.add(m);
  return m;
}

/** Vật liệu chung cho mọi khối tô màu bằng màu đỉnh: gộp hàng chục khối khác màu vào MỘT lệnh vẽ. */
export const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
export const VCM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 });   // kim loại (xe đạp, bình tưới)

/**
 * Gộp nhiều khối thành ít lệnh vẽ: bag.add(geo, matHoặcMàu, x,y,z, rx,ry,rz, sx,sy,sz) ... bag.build(parent).
 * Truyền một SỐ MÀU (0xrrggbb) thì khối được tô bằng màu đỉnh và gộp chung vật liệu VC; truyền vật liệu thật thì gộp theo vật liệu đó.
 * metal = true: dùng VCM (kim loại) thay cho VC.
 */
export function gop() {
  const map = new Map(), m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const put = (g, mat) => {
    if (typeof mat === 'number' || (mat && mat.isColor)) {
      col.set(mat); const n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); mat = VC;
    }
    if (!map.has(mat)) map.set(mat, []);
    map.get(mat).push(g);
  };
  const prep = (geo) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  return {
    add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
      const g = prep(geo);
      m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.set(sx, sy, sz)); g.applyMatrix4(m4);
      put(g, mat);
    },
    /** Ống thuôn từ điểm a tới điểm b (mảng [x,y,z]). */
    tube(a, b, r, mat, r2 = r) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
      const g = prep(new THREE.CylinderGeometry(r2, r, len, 7, 1));
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      const mid = A.add(B).multiplyScalar(0.5); g.translate(mid.x, mid.y, mid.z);
      put(g, mat);
    },
    build(parent) {
      const out = [];
      for (const [mat, list] of map) { const mesh = new THREE.Mesh(mergeGeometries(list, false), mat); parent.add(mesh); out.push(mesh); list.forEach((g) => g.dispose()); }
      map.clear(); return out;
    },
  };
}

/** Gió lay lá/cỏ: gắn vào vật liệu có sẵn (chép từ real/nuoc.js để dùng chung uTime của phòng này). */
export { lay } from '../real/nuoc.js';

/** Hai tấm cắt chéo (cỏ, hoa), đáy ở y=0. */
export function chum() {
  const pos = [], uv = [], idx = [], nor = [];
  [0, Math.PI / 2].forEach((a, k) => {
    const c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5;
    pos.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    for (let i = 0; i < 4; i++) nor.push(0, 1, 0);
    const o = k * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o, o + 2, o + 1, o + 2, o + 3, o + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

export const ease = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
export const easeOut = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

/** Tấm vẽ canvas -> texture. */
export function canvasTex(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Hoạ tiết mây tre đan (ghế, giỏ). */
export function wickerTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9a368'; g.fillRect(0, 0, w, h);
    g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 12) {
      g.strokeStyle = 'rgba(110,76,36,.75)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.strokeStyle = 'rgba(235,203,142,.65)'; g.beginPath(); g.moveTo(i + 6, 0); g.lineTo(i + 6 + h, h); g.stroke();
      g.strokeStyle = 'rgba(110,76,36,.55)'; g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke();
    }
  }, { repeat: true });
}
