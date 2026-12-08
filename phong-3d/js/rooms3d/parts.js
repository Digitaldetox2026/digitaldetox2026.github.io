// Đồ dùng chung cho nội thất các phòng (rooms3d/): vật liệu, nhãn chữ, ván gỗ, ghế bành, bàn tròn, cây chậu, vầng sáng.
// Chỉ dùng hình khối đơn giản (low-poly) và hình vẽ trong máy; không có file ngoài.
import * as THREE from 'three';
import { textPlane, chauGom, tanLa } from '../scene.js';
import { vatLieu, vatLieuVua, hopBo, bongMem } from '../real/vatlieu.js';

export const mat = (c, r = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });

/** Nhãn chữ nhỏ gắn vào vật thể (chỉ là tên ngắn, việc chọn thật làm bằng cách chạm vật). */
export function label(text, w = 1.5, color = '#8a5a33') {
  const size = Math.min(70, Math.floor(470 / (Math.max(1, text.length) * 0.56))); // chữ dài thì thu nhỏ cho vừa nhãn
  return textPlane([{ text, size, y: 70 }], color, 520, 140, w);
}

/** Vùng chạm vô hình rộng hơn vật nhỏ, để dễ chạm bằng ngón tay. */
export function proxy(r, y = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.y = y; return m;
}

/** Hướng quay (rotation.y) để vật có "mặt trước" ở -z nhìn về phía (dx, dz). Cũng là yaw của camera. */
export const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);

let wood = null;
/** Ván sàn gỗ vẽ trong máy (8 tấm). */
export function woodTex(repeat = 4) {
  if (!wood) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); let s = 5; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 8; i++) {
      const l = 190 + Math.floor(r() * 26); g.fillStyle = `rgb(${l},${l - 38},${l - 88})`; g.fillRect(0, i * 32, 256, 32);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(90,55,25,${0.05 + r() * 0.09})`; g.fillRect(r() * 256, i * 32 + r() * 30, 40 + r() * 120, 1); }
      g.fillStyle = 'rgba(60,35,15,.55)'; g.fillRect(0, i * 32, 256, 2);
    }
    wood = new THREE.CanvasTexture(cv); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.colorSpace = THREE.SRGBColorSpace; wood.anisotropy = 4;
  }
  wood.repeat.set(repeat, repeat);
  return wood;
}

let haloT = null;
/** Vầng sáng mềm (dùng giả ánh đèn thay cho đèn thật, để máy yếu vẫn chạy mượt). */
export function glow(color, size, opacity = 0.7) {
  if (!haloT) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    haloT = new THREE.CanvasTexture(cv); haloT.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size); return s;
}

let poolT = null;
/** Vệt sáng ấm trên sàn/bàn (hình tròn mờ nằm phẳng). */
export function lightPool(color, radius, opacity = 0.35) {
  if (!poolT) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); poolT = new THREE.CanvasTexture(cv);
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolT, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
}

/** Gỗ ván có vân thật, nhuộm màu (dùng chung vật liệu theo màu). */
export const go = (tint = 0xffffff, lap = [1, 1]) => vatLieu('go', lap, { color: new THREE.Color(tint).multiplyScalar(1.4), emissive: 0x2a190c, emissiveIntensity: 0.35 });
/** Vải có hạt (ghế, gối, thảm). */
export const vai = (hex, hat = 0.14) => vatLieuVua(hex, { roughness: 1, hat, lap: [2, 2], emissive: 0.16 });
const bo = (w, h, d, r, x, y, z, m, parent) => { const o = new THREE.Mesh(hopBo(w, h, d, r, 3), m); o.position.set(x, y, z); parent.add(o); return o; };

/** Ghế bành bọc vải: mặt trước ở -z, mặt ngồi cao ~0,45, rộng 0,92. Đệm bo, tay vịn, chân gỗ thon, gối tựa, bóng mềm. */
export function armchair(fabric = 0xc9805f, woodC = 0x7a4a28) {
  const g = new THREE.Group(), hex = '#' + new THREE.Color(fabric).getHexString(), f = vai(hex), fd = vai('#' + new THREE.Color(fabric).multiplyScalar(0.85).getHexString()), w = go(new THREE.Color(woodC).lerp(new THREE.Color(0xffffff), 0.35));
  g.add(bongMem(1.7, 1.7, 0.5));
  for (const [x, z] of [[-0.38, -0.36], [0.38, -0.36], [-0.38, 0.36], [0.38, 0.36]]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.16, 8), w); l.position.set(x, 0.08, z); l.rotation.set(z * 0.12, 0, -x * 0.12); g.add(l);
  }
  bo(0.92, 0.2, 0.9, 0.05, 0, 0.26, 0, fd, g);                       // khung ghế
  bo(0.64, 0.14, 0.7, 0.06, 0, 0.42, -0.05, f, g);                    // đệm ngồi
  const back = bo(0.92, 0.62, 0.2, 0.08, 0, 0.72, 0.38, f, g); back.rotation.x = -0.14;  // lưng tựa
  for (const s of [-1, 1]) bo(0.15, 0.3, 0.84, 0.06, s * 0.385, 0.5, 0.0, f, g);          // tay vịn
  const pil = bo(0.34, 0.32, 0.1, 0.05, 0.2, 0.68, 0.22, vai('#f1e3c8'), g); pil.rotation.set(-0.2, 0.25, 0.15);
  return g;
}

/** Bàn tròn gỗ thấp (mặt bàn cao 0,56): mặt bo mép, chân trụ, đế tròn, vân gỗ thật. */
export function roundTable(r = 0.78, color = 0xa56f3f) {
  const g = new THREE.Group(), tint = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.4), w = go(tint, [1, 1]), wd = go(new THREE.Color(0xb59676), [1, 1]);
  g.add(bongMem(r * 2.9, r * 2.9, 0.5));
  const top = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.5], [r - 0.03, 0.5], [r, 0.52], [r, 0.57], [r - 0.03, 0.59], [0, 0.59]].map(([x, y]) => new THREE.Vector2(x, y)), 36), w); g.add(top);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.5, 14), wd); stem.position.y = 0.25; g.add(stem);
  const foot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.45, 0.02], [0.44, 0.05], [0.2, 0.08], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 24), wd); g.add(foot);
  return g;
}

/** Cây chậu: chậu gốm bo + tán lá thật (kenneyUrl không còn dùng, giữ cho khỏi đổi chỗ gọi). */
export function pottedPlant(h = 1.3) {
  const g = new THREE.Group();
  const pot = chauGom(0.3, 0.46, '#d9a07a'); g.add(pot);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, h * 0.5, 5), new THREE.MeshStandardMaterial({ color: 0x4a3a22 })); st.position.y = 0.45 + h * 0.25; g.add(st);
  const leaf = tanLa(h * 0.95); leaf.position.y = 0.42; g.add(leaf);
  return g;
}
