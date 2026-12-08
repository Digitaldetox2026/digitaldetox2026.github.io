// Vỏ nội thất phòng Trò chơi ("Phòng luyện chú ý"): sàn gỗ, tường sơn có hạt, ô cửa sổ có ánh sáng, thảm, kệ sách, cây, đèn thả,
// bóng mềm dưới chân đồ vật, bụi nắng bay chậm. Ánh sáng ấm dịu. Mọi thứ ghép gọn để ít lệnh vẽ.
import * as THREE from 'three';
import { vatLieu, hopBo, bongMem, taiTruoc } from '../real/vatlieu.js';
import { glow, lightPool, mat } from './parts.js';
import { bake } from './games-util.js';

const HALF = 8;
export const TABLE = { x: -4.0, z: -2.8 };   // bàn tình huống (trục dài theo x)
export const RACK = { x: 3.7, z: -3.8 };     // giá đèn lồng
const SHELF_Z = -4.2;                       // kệ sách sát tường trái (tránh cửa sổ của vỏ phòng ở z=1,6)

/** Cây chậu ghép gọn (2 lệnh vẽ): chậu đất nung + tán lá tô màu theo đỉnh. */
function plant(h = 1.3) {
  const pot = new THREE.Mesh(bake([
    { geo: new THREE.CylinderGeometry(0.3, 0.22, 0.45, 12), pos: [0, 0.225, 0], color: 0xc2693c },
    { geo: new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12), pos: [0, 0.45, 0], color: 0x4a3322 },
  ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  const k = h / 1.3, parts = [];
  [[0, 0.95, 0, 0.42, 0x3f9456], [-0.2, 0.75, 0.1, 0.3, 0x4fa764], [0.22, 0.8, -0.1, 0.32, 0x4fa764], [0.05, 1.2, 0.1, 0.28, 0x3f9456], [-0.1, 1.05, -0.2, 0.25, 0x58b06c]]
    .forEach(([x, y, z, r, c]) => parts.push({ geo: new THREE.IcosahedronGeometry(r * k, 1), pos: [x * k, y * k, z * k], color: c }));
  const leaves = new THREE.Mesh(bake(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  const g = new THREE.Group(); g.add(pot, leaves); g.userData.leaves = leaves;
  return g;
}

/** Thảm dệt chữ nhật: nền kem, viền đôi, sọc dịu. */
function rugMesh(w, d, c1, c2) {
  const px = 512, py = Math.round(512 * d / w);
  const cv = document.createElement('canvas'); cv.width = px; cv.height = py;
  const g = cv.getContext('2d');
  g.fillStyle = '#f1e3c8'; g.fillRect(0, 0, px, py);
  g.strokeStyle = c1; g.lineWidth = 22; g.strokeRect(14, 14, px - 28, py - 28);
  g.strokeStyle = c2; g.lineWidth = 8; g.strokeRect(46, 46, px - 92, py - 92);
  g.fillStyle = 'rgba(120,80,40,.07)';
  for (let i = 0; i < 1400; i++) g.fillRect(Math.random() * px, Math.random() * py, 1 + Math.random() * 6, 1);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: t, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.y = 0.02; return m;
}

export function buildGamesProps({ built, ctx }) {
  const group = built.group, c = built.center;
  const addObs = (x, z, r, extra = {}) => { const o = { x: c.x + x, z: c.z + z, r, ...extra }; built.obstacles.push(o); return o; };
  taiTruoc(['go']);

  // ẩn bệ, khối xoay, thảm, bảng tên, cây mặc định của phòng chung
  for (const k of ['shape', 'pedestal', 'rug']) built.parts[k].visible = false;   // bảng tên phòng của vỏ chung giữ nguyên
  const pi = built.obstacles.indexOf(built.parts.pedObstacle); if (pi >= 0) built.obstacles.splice(pi, 1);
  for (const p of built.parts.plants) p.group.visible = false;
  // bảng tên phòng dời sang trái, nhỏ lại một chút: giá đèn lồng và bảng "Đèn chú ý" ở bên phải không che nữa
  built.parts.sign.position.x = -2.3; built.parts.sign.position.y = 3.35; built.parts.sign.scale.setScalar(0.78);

  /* tường: vỏ phòng chung đã có sàn, trần, cửa sổ, tường vữa; ở đây chỉ thêm ván ốp gỗ + nẹp để phòng ấm hơn */
  const panel = vatLieu('go', [5, 0.7], { color: 0xd9b88c });
  const wainscot = new THREE.Mesh(bake([
    { geo: hopBo(15.8, 1.1, 0.1, 0.02), pos: [0, 0.55, -HALF + 0.05] },
    { geo: hopBo(0.1, 1.1, 15.8, 0.02), pos: [-HALF + 0.05, 0.55, 0] },
    { geo: hopBo(0.1, 1.1, 15.8, 0.02), pos: [HALF - 0.05, 0.55, 0] },
  ]), panel);
  group.add(wainscot);
  const rail = new THREE.Mesh(bake([
    { geo: hopBo(15.9, 0.07, 0.14, 0.02), pos: [0, 1.12, -HALF + 0.07] },
    { geo: hopBo(0.14, 0.07, 15.9, 0.02), pos: [-HALF + 0.07, 1.12, 0] },
    { geo: hopBo(0.14, 0.07, 15.9, 0.02), pos: [HALF - 0.07, 1.12, 0] },
  ]), vatLieu('goToi', [6, 1]));
  group.add(rail);

  /* thảm */
  { const r1 = rugMesh(5.2, 3.0, '#c9805f', '#8fb59a'); r1.position.set(TABLE.x, 0.02, TABLE.z + 0.4); group.add(r1);
    const r2 = rugMesh(6.4, 2.6, '#6f9fb5', '#e3c46b'); r2.position.set(RACK.x, 0.02, RACK.z + 1.0); group.add(r2); }

  /* kệ sách sát tường trái: khung gỗ + sách tô màu + hộp trò chơi, ghép thành 2 lệnh vẽ */
  { const sh = new THREE.Group(); sh.position.set(-HALF + 0.3, 0, SHELF_Z); group.add(sh);
    const frame = [{ geo: hopBo(0.4, 0.06, 2.6, 0.015), pos: [0, 0.03, 0] }];
    for (let row = 0; row < 4; row++) frame.push({ geo: hopBo(0.4, 0.05, 2.6, 0.012), pos: [0, 0.4 + row * 0.5, 0] });
    frame.push({ geo: hopBo(0.4, 2.1, 0.06, 0.015), pos: [0, 1.05, -1.27] }, { geo: hopBo(0.4, 2.1, 0.06, 0.015), pos: [0, 1.05, 1.27] }, { geo: hopBo(0.04, 2.1, 2.6, 0.01), pos: [-0.18, 1.05, 0] });
    sh.add(new THREE.Mesh(bake(frame), vatLieu('goToi', [1, 1])));
    let s = 21; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const cols = [0xc9805f, 0x6f9fb5, 0xe3c46b, 0x8fb59a, 0xb58fb5, 0xd9d2c3, 0xa6523f];
    const books = [];
    for (let row = 0; row < 4; row++) {
      let z = -1.15; const y0 = 0.425 + row * 0.5;
      while (z < 1.0) {
        const w = 0.05 + r() * 0.08, hh = 0.26 + r() * 0.15;
        if (row === 2 && r() < 0.18) { books.push({ geo: hopBo(0.3, 0.1, 0.34, 0.01), pos: [0, y0 + 0.05, z + 0.2], color: cols[Math.floor(r() * cols.length)] }); z += 0.4; continue; }   // hộp trò chơi nằm
        books.push({ geo: hopBo(0.26, hh, w, 0.008), pos: [0.02, y0 + hh / 2, z + w / 2], rot: [0, 0, r() < 0.1 ? 0.12 : 0], color: cols[Math.floor(r() * cols.length)] });
        z += w + 0.008;
      }
    }
    sh.add(new THREE.Mesh(bake(books), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
    for (const dz of [-1, 0, 1]) addObs(-HALF + 0.3, SHELF_Z + dz, 0.55);
    const bg = bongMem(1.4, 3.4, 0.4); bg.position.set(0.25, 0.012, 0); sh.add(bg);
  }

  /* hai gối ngồi sàn cạnh thảm giữa phòng */
  const pouf = new THREE.Mesh(bake([
    { geo: new THREE.CylinderGeometry(0.34, 0.38, 0.36, 18), pos: [-0.6, 0.18, 1.1], color: 0xc9805f },
    { geo: new THREE.CylinderGeometry(0.3, 0.34, 0.3, 18), pos: [0.35, 0.15, 1.4], color: 0x8fb59a },
  ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  group.add(pouf);
  addObs(-0.6, 1.1, 0.4, { guideOk: true }); addObs(0.35, 1.4, 0.36, { guideOk: true });
  for (const [x, z, w] of [[-0.6, 1.1, 1.0], [0.35, 1.4, 0.9]]) { const b = bongMem(w, w, 0.45); b.position.set(x, 0.013, z); group.add(b); }

  /* cây chậu ở các góc */
  const plants = [];
  for (const [x, z, h] of [[-6.6, -6.6, 1.6], [6.6, -6.6, 1.5], [6.6, 4.4, 1.3], [-6.6, 5.2, 1.2]]) {
    const p = plant(h); p.position.set(x, 0, z); group.add(p); plants.push(p);
    addObs(x, z, 0.4);
    const b = bongMem(1.0, 1.0, 0.4); b.position.set(x, 0.013, z); group.add(b);
  }

  /* đèn thả giữa phòng + ánh đèn ấm (một đèn thật, tầm ngắn) */
  { const cx = 0, cz = -2.0;
    const lamp = new THREE.Group(); lamp.position.set(cx, 0, cz); group.add(lamp);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2), mat(0x3a2a20, 0.8)); cord.position.y = 3.58; lamp.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffdba4, side: THREE.DoubleSide, toneMapped: false })); shade.position.y = 2.88; lamp.add(shade);
    const gl = glow(0xffcf92, 2.6, 0.5); gl.position.y = 2.76; lamp.add(gl);
    const pool = lightPool(0xffcf92, 2.6, 0.2); pool.position.y = 0.03; lamp.add(pool);
    group.userData.lamp = lamp;
  }
  // KHÔNG dùng PointLight (tụt ~14 fps, xem docs/QUY_TAC.md mục 9): ánh ấm là quầng sáng giả cộng màu trên sàn
  const warmPool = lightPool(0xffd29a, 7, 0.1); warmPool.position.set(0, 0.025, -2.5); group.add(warmPool);
  const warm = { set intensity(v) { warmPool.material.opacity = 0.1 * v / 3.2; }, get intensity() { return warmPool.material.opacity * 32; } };

  /* bụi nắng bay rất chậm trong chùm sáng cửa sổ (không theo nhịp) */
  const DUST = 40, dpos = new Float32Array(DUST * 3), dseed = [];
  for (let i = 0; i < DUST; i++) { dseed.push([Math.random() * 6.28, 0.05 + Math.random() * 0.1, Math.random() * 6.28]); dpos[i * 3] = (Math.random() - 0.5) * 3.2; dpos[i * 3 + 1] = 0.4 + Math.random() * 2.6; dpos[i * 3 + 2] = -7 + Math.random() * 3.6; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dot = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(255,248,220,1)'); r.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: dot, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  group.add(dust);

  return {
    warm,
    setLite(l) { dust.visible = !l; },
    update(t, active) {
      warm.intensity = active ? 3.2 + Math.sin(t * 0.9) * 0.15 : 0;
      if (!active) return;
      for (let i = 0; i < DUST; i++) {
        const s = dseed[i];
        dpos[i * 3] += Math.sin(t * s[1] + s[0]) * 0.0016; dpos[i * 3 + 1] += Math.cos(t * s[1] * 0.7 + s[2]) * 0.0008; dpos[i * 3 + 2] += Math.sin(t * s[1] * 0.5 + s[2]) * 0.0012;
      }
      dg.attributes.position.needsUpdate = true;
      plants.forEach((p, i) => { p.userData.leaves.rotation.z = Math.sin(t * 0.5 + i * 1.7) * 0.012; });
    },
  };
}
