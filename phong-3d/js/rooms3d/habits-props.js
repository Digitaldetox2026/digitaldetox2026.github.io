// Nội thất phòng Thói quen: góc học ấm buổi chiều. Cửa sổ nắng, bàn học gỗ + ghế + đèn bàn, tủ thấp và kệ treo có 5 đồ vật đại diện
// việc nhỏ, bàn thấp có 3 đồng hồ cát, kệ sách giấy, bảng "Nếu... thì...", hũ bi thủy tinh, điện thoại trên bàn.
// Chạm vật thể để chọn (picker); chữ lấy từ data/habits.json (D). Đèn bàn là vầng sáng giả (không dùng PointLight: đo trên máy này thì PointLight làm khung hình/giây tụt rõ).
import * as THREE from 'three';
import { vatLieu, vatLieuVua, vanThat, bongMem, hopBo } from '../real/vatlieu.js';
import { label, proxy, glow, pottedPlant } from './parts.js';
import { box, buildShoes, buildBooks, buildMove, buildCan, buildHobby, buildGlass, buildPhone, buildMug } from './habits-things.js';
import { buildJar } from './habits-jar.js';
import { mergeStatic } from './habits-merge.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

const HALF = 8;
const DESK = { x: 1.0, z: -7.55 }, SIDE = { x: -4.6, z: -7.75 }, TABLE = { x: -1.8, z: -4.3 }, SHELF = { x: 4.7, z: -7.8 }, BOARD = { x: 6.4, z: -7.97 };
export const POST = { x: 2.9, z: -2.2 };
const ITEM_BUILD = { giay: buildShoes, sach: buildBooks, tap: buildMove, cay: buildCan, thich: buildHobby };
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

function planeTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { t, cv };
}
function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = test; }
  g.fillText(line, x, y); return y;
}

export function buildHabitsProps({ built, ctx, D, on }) {
  const group = built.group, picker = ctx.picker, c = built.center, rand = rng(77);
  const addObs = (x, z, r, extra = {}) => built.obstacles.push({ x: c.x + x, z: c.z + z, r, ...extra });
  const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; group.add(o); return o; };
  const shadows = [];   // bóng mềm dưới chân đồ: gom lại thành MỘT mesh ở cuối
  const shade = (w, d, x, z, y = 0) => { shadows.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y + 0.012, z)); };

  built.parts.sign.scale.setScalar(0.36); built.parts.sign.position.set(DESK.x, 3.78, -HALF + 0.02);
  for (const k of ['shape', 'pedestal', 'rug', 'floor']) built.parts[k].visible = false;
  const pi = built.obstacles.indexOf(built.parts.pedObstacle); if (pi >= 0) built.obstacles.splice(pi, 1);
  for (const p of built.parts.plants) p.group.visible = false;

  const wood = vatLieu('go', [1, 1], { color: 0xffffff, emissive: 0x6a5238 }), woodD = vatLieu('go', [1, 1], { color: 0xd8c0a0, emissive: 0x33231a });
  const paint = vatLieuVua('#f3ece0', { hat: 0.05, lap: [1, 1] }), cream = vatLieuVua('#f1e4cd', { hat: 0.07, lap: [6, 2], emissive: 0.22 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.7 });

  /* sàn gỗ, tường kem có hạt, chân tường, trần */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 15.8).rotateX(-Math.PI / 2), vatLieu('go', [5, 5], { color: 0xffffff, emissive: 0x5e4630 }));
  floor.position.y = 0.014; group.add(floor);
  const wallP = (w, h, x, y, z, ry, lapX) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), vatLieuVua('#f1e4cd', { hat: 0.07, lap: [lapX, 1.5], emissive: 0.22 })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); };
  wallP(16, 4.2, 0, 2.1, -HALF + 0.015, 0, 5); wallP(16, 4.2, -HALF + 0.015, 2.1, 0, Math.PI / 2, 5); wallP(16, 4.2, HALF - 0.015, 2.1, 0, -Math.PI / 2, 5);
  wallP(6.2, 4.2, -4.9, 2.1, HALF - 0.03, Math.PI, 2); wallP(6.2, 4.2, 4.9, 2.1, HALF - 0.03, Math.PI, 2);
  const skirt = woodD;
  for (const [w, x, z, ry] of [[16, 0, -HALF + 0.04, 0], [16, -HALF + 0.04, 0, Math.PI / 2], [16, HALF - 0.04, 0, Math.PI / 2]]) { const s = box(w, 0.1, 0.03, skirt, x, 0.06, z, group, 0.006); s.rotation.y = ry; }
  const ceil = null;


  /* cửa sổ sau bàn học: ảnh trời thật, khung trắng, rèm, nắng đổ xuống sàn */
  const winG = new THREE.Group(); winG.position.set(DESK.x, 2.25, -HALF + 0.03); group.add(winG);
  const skyT = vanThat('troi'); skyT.repeat.set(0.3, 0.75); skyT.offset.set(0.38, 0.22);
  winG.add(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false })));
  const hills = planeTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rand;
    g.fillStyle = '#7fae78'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, 70 + Math.sin(x * 0.012) * 16 + Math.sin(x * 0.05) * 4); g.lineTo(w, h); g.fill();
    for (let i = 0; i < 22; i++) { const x = r() * w, y = 78 + r() * 20, rr = 10 + r() * 13; g.fillStyle = i % 2 ? '#4a8a58' : '#5a9a62'; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); g.fillStyle = '#6b4a30'; g.fillRect(x - 1.5, y, 3, 18); }
    g.fillStyle = '#5f9a5a'; g.fillRect(0, 108, w, 20);
  });
  const hillM = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.575), new THREE.MeshBasicMaterial({ map: hills.t, transparent: true, toneMapped: false })); hillM.position.set(0, -0.46, 0.005); winG.add(hillM);
  const fr = (w, h, x, y, d = 0.07) => box(w, h, d, white, x, y, 0.04, winG, 0.01);
  fr(2.5, 0.1, 0, 0.8); fr(2.5, 0.1, 0, -0.8); fr(0.1, 1.7, -1.2, 0); fr(0.1, 1.7, 1.2, 0); fr(0.05, 1.5, 0, 0, 0.05); fr(2.3, 0.05, 0, 0.05, 0.05);
  box(2.7, 0.05, 0.22, white, 0, -0.85, 0.12, winG, 0.012);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 3.1, 8).rotateZ(Math.PI / 2), woodD); rod.position.set(0, 1.0, 0.16); winG.add(rod);
  const curtains = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 1.48, 1.0, 0.17); const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.0, 0.03, 9, 1, 1), vatLieuVua('#d9a58f', { hat: 0.1, lap: [2, 1], roughness: 1 })); m.position.set(-s * 0.1, -1.0, 0); g.add(m); winG.add(g); return g; });
  const sunTex = planeTex(256, 256, (g, w, h) => { g.filter = 'blur(7px)'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const [x, y] of [[26, 26], [136, 26], [26, 136], [136, 136]]) g.fillRect(x, y, 94, 94); });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sunTex.t, color: 0xffe0a8, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  sun.position.set(DESK.x + 0.7, 0.025, -5.0); sun.rotation.y = -0.18; group.add(sun);
  const beam = glow(0xfff0cc, 4.5, 0.1); beam.position.set(0, 0, 0.3); winG.add(beam);
  // cửa sổ nhỏ bên trái (chỉ để phòng có thêm sáng), đồng hồ treo tường bên phải
  const win2 = new THREE.Group(); win2.position.set(-HALF + 0.03, 2.2, -1.6); win2.rotation.y = Math.PI / 2; group.add(win2);
  win2.add(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false })));
  { const f = (w, h, x, y) => box(w, h, 0.07, white, x, y, 0.04, win2, 0.01); f(1.8, 0.1, 0, 0.68); f(1.8, 0.1, 0, -0.68); f(0.1, 1.5, -0.85, 0); f(0.1, 1.5, 0.85, 0); f(0.05, 1.3, 0, 0); }
  const clockT = planeTex(256, 256, (g) => {
    g.fillStyle = '#f8f3e8'; g.beginPath(); g.arc(128, 128, 122, 0, 6.3); g.fill(); g.strokeStyle = '#7a4f2c'; g.lineWidth = 12; g.stroke();
    g.fillStyle = '#4a3a2c'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, i % 3 ? 4 : 7, 0, 6.3); g.fill(); }
    g.strokeStyle = '#3a2e24'; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 38, 128 - 12); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 20, 128 - 74); g.stroke();
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), new THREE.MeshBasicMaterial({ map: clockT.t })); clock.position.set(HALF - 0.04, 2.7, -1.4); clock.rotation.y = -Math.PI / 2; group.add(clock);

  /* thảm hoa văn dưới bàn thấp */
  const rugT = planeTex(512, 360, (g, w, h) => {
    g.fillStyle = '#c98b6b'; g.fillRect(0, 0, w, h); g.fillStyle = '#efdcc0'; g.fillRect(22, 22, w - 44, h - 44);
    g.strokeStyle = '#b86d52'; g.lineWidth = 5; g.strokeRect(36, 36, w - 72, h - 72);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? '#c98b6b' : '#8fb5a0'; g.beginPath(); g.moveTo(64 + i * 48, 62 + j * 56); g.lineTo(88 + i * 48, 90 + j * 56); g.lineTo(64 + i * 48, 118 + j * 56); g.lineTo(40 + i * 48, 90 + j * 56); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 1400; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rugT.t, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  rug.position.set(TABLE.x, 0.03, TABLE.z + 0.1); group.add(rug);

  /* bàn học (cao 0,75), ngăn kéo, ghế */
  const desk = new THREE.Group(); at(desk, DESK.x, 0, DESK.z);
  box(1.6, 0.04, 0.72, wood, 0, 0.73, 0, desk, 0.012);
  for (const [x, z] of [[-0.74, -0.31], [0.74, -0.31], [-0.74, 0.31], [0.74, 0.31]]) box(0.05, 0.71, 0.05, woodD, x, 0.355, z, desk, 0.008);
  box(1.5, 0.05, 0.04, woodD, 0, 0.62, 0.31, desk, 0.006);
  box(0.46, 0.2, 0.6, wood, -0.5, 0.58, 0, desk, 0.01); box(0.4, 0.15, 0.01, woodD, -0.5, 0.58, 0.3, desk, 0.004); cylHandle(desk, -0.5, 0.58, 0.31);
  function cylHandle(p, x, y, z) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.7 })); h.position.set(x, y, z); p.add(h); }
  shade(2.0, 1.1, DESK.x, DESK.z + 0.1, 0);
  addObs(DESK.x, DESK.z + 0.1, 0.5);
  const chair = new THREE.Group(); at(chair, DESK.x - 0.15, 0, DESK.z + 1.0, 0.35);
  box(0.46, 0.05, 0.44, vatLieuVua('#7aa58a', { hat: 0.1, lap: [1, 1] }), 0, 0.45, 0, chair, 0.02);
  box(0.44, 0.34, 0.04, wood, 0, 0.72, 0.21, chair, 0.015);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) box(0.035, 0.44, 0.035, woodD, x, 0.22, z, chair, 0.006);
  shade(0.7, 0.7, DESK.x - 0.15, DESK.z + 1.0, 0, 0.35);
  addObs(DESK.x - 0.15, DESK.z + 1.0, 0.35, { guideOk: true });

  // đồ trên bàn
  const topY = 0.75;
  const jar = buildJar(D.jar.max); jar.group.scale.setScalar(1.3); jar.group.position.set(0.28, topY, -0.05); desk.add(jar.group);
  shade(0.34, 0.34, DESK.x + 0.28, DESK.z - 0.05, topY + 0.004);
  const jarEntry = picker.register({ object: jar.group, reach: 4.5, haloAt: [0, 0.13, 0], haloSize: 0.7, haloColor: 0xfde7a8, onTap: () => on.jar() });
  const jarTag = label(D.jar.label, 0.5, '#8a5a33'); jarTag.position.set(0.28, topY + 0.5, -0.05); desk.add(jarTag);
  const phone = buildPhone(); phone.position.set(-0.22, topY, 0.12); phone.rotation.y = 0.35; desk.add(phone); phone.add(proxy(0.13, 0.03));
  const phoneEntry = picker.register({ object: phone, reach: 4.5, haloAt: [0, 0.04, 0], haloSize: 0.45, haloColor: 0xcfe3ff, onTap: () => on.phone() });
  { const nb = new THREE.Group(); box(0.21, 0.014, 0.28, std2(0x6f9fb5), 0, 0.007, 0, nb, 0.004); box(0.2, 0.01, 0.27, std2(0xf6efde), 0.006, 0.019, 0, nb, 0.003); at2(nb, desk, -0.45, topY, -0.05, 0.25);
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6).rotateZ(Math.PI / 2), std2(0xd8624f)); pen.position.set(-0.3, topY + 0.006, 0.11); pen.rotation.y = 0.5; desk.add(pen); }
  { const m = buildMug(); m.position.set(0.6, topY, 0.18); desk.add(m); }
  // đèn bàn (cần gập, chụp đèn) + vầng sáng giả
  const lamp = new THREE.Group(); lamp.position.set(0.62, topY, -0.22); desk.add(lamp);
  const metal = new THREE.MeshStandardMaterial({ color: 0x40464e, roughness: 0.4, metalness: 0.6 });
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 18), metal); lb.position.y = 0.01; lamp.add(lb);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.34, 6), metal); arm1.position.set(0, 0.18, 0); arm1.rotation.z = 0.2; lamp.add(arm1);
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 6), metal); arm2.position.set(-0.1, 0.37, 0); arm2.rotation.z = -1.0; lamp.add(arm2);
  const shd = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xe0705a, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffb070, emissiveIntensity: 0.35 })); shd.position.set(-0.22, 0.42, 0); shd.rotation.z = 0.3; lamp.add(shd);
  const bulb = glow(0xffcf92, 0.6, 0.8); bulb.position.set(-0.21, 0.38, 0); lamp.add(bulb);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  pool.position.set(-0.12, topY + 0.003, 0.12); desk.add(pool);
  function std2(col) { return new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }); }
  function at2(o, parent, x, y, z, ry) { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); }

  /* tủ thấp + kệ treo: 5 đồ vật đại diện việc nhỏ */
  const side = new THREE.Group(); at(side, SIDE.x, 0, SIDE.z);
  box(1.9, 0.75, 0.42, wood, 0, 0.405, 0, side, 0.012); box(1.94, 0.04, 0.45, woodD, 0, 0.8, 0, side, 0.01);
  for (const x of [-0.47, 0.47]) { box(0.9, 0.62, 0.01, woodD, x, 0.4, 0.215, side, 0.006); cylHandle(side, x + (x < 0 ? 0.36 : -0.36), 0.4, 0.225); }
  box(0.05, 0.06, 0.05, woodD, -0.9, 0.03, 0.15, side); box(0.05, 0.06, 0.05, woodD, 0.9, 0.03, 0.15, side);
  shade(2.2, 0.9, SIDE.x, SIDE.z + 0.1, 0, 0.4);
  const shelfU = new THREE.Group(); at(shelfU, SIDE.x, 1.5, SIDE.z - 0.06);
  box(1.9, 0.035, 0.28, woodD, 0, 0, 0, shelfU, 0.01);
  for (const x of [-0.78, 0.78]) box(0.03, 0.14, 0.22, woodD, x, -0.09, 0, shelfU, 0.006);
  const itemPos = { giay: [-0.62, 0.82, SIDE.x, 0], tap: [0.0, 0.82, 0, 0], cay: [0.62, 0.82, 0, 0], sach: [-0.45, 1.5175, 0, 0], thich: [0.4, 1.5175, 0, 0] };
  const items = {};
  D.items.forEach((it) => {
    const [ox, oy] = itemPos[it.id], g = new THREE.Group(); g.add(ITEM_BUILD[it.id]());
    g.position.set(SIDE.x + ox, oy, SIDE.z + (oy > 1 ? -0.06 : 0.02)); g.rotation.y = it.id === 'cay' ? 0.4 : 0; g.scale.setScalar(1.3); group.add(g);
    g.add(proxy(0.3, 0.13));
    const tag = label(it.label, 0.55, '#8a5a33'); tag.position.set(0, oy > 1 ? 0.36 : 0.34, 0.06); g.add(tag);
    const e = picker.register({ object: g, reach: 4.5, haloAt: [0, 0.14, 0], haloSize: 0.75, haloColor: 0xfde7a8, selected: () => items[it.id].on, onTap: () => on.item(it.id) });
    items[it.id] = { g, tag, on: false, k: 0, y0: g.position.y, e };
    if (oy < 1) shade(0.5, 0.35, g.position.x, g.position.z, 0.805, 0.25);
  });

  /* bàn thấp + thảm: 3 đồng hồ cát (5 / 10 / 20 phút) */
  const tbl = new THREE.Group(); at(tbl, TABLE.x, 0, TABLE.z);
  box(1.5, 0.05, 0.55, wood, 0, 0.48, 0, tbl, 0.014);
  for (const [x, z] of [[-0.66, -0.2], [0.66, -0.2], [-0.66, 0.2], [0.66, 0.2]]) box(0.05, 0.46, 0.05, woodD, x, 0.23, z, tbl, 0.008);
  shade(1.8, 0.85, TABLE.x, TABLE.z, 0.03, 0.4);
  addObs(TABLE.x - 0.45, TABLE.z, 0.45); addObs(TABLE.x + 0.45, TABLE.z, 0.45);
  const glasses = {};
  D.glasses.forEach((gl, i) => {
    const k = [0.8, 1.0, 1.25][i], x = [-0.45, 0, 0.45][i], g = new THREE.Group(); g.add(buildGlass(k)); g.position.set(TABLE.x + x, 0.505, TABLE.z); group.add(g);
    g.add(proxy(0.2, 0.15));
    const tag = label(gl.label, 0.45, '#8a5a33'); tag.position.set(0, 0.26 * k + 0.2, 0.08); g.add(tag);
    const e = picker.register({ object: g, reach: 4.5, haloAt: [0, 0.13 * k, 0], haloSize: 0.5, haloColor: 0xfde7a8, selected: () => glasses[gl.minutes].on, onTap: () => on.glass(gl.minutes) });
    glasses[gl.minutes] = { g, on: false, k: 0, y0: g.position.y, e, tilt: 0 };
    shade(0.2 * k + 0.1, 0.2 * k + 0.1, g.position.x, g.position.z, 0.505, 0.3);
  });

  /* kệ sách giấy: ~50 cuốn bằng 1 InstancedMesh */
  const shelf = new THREE.Group(); at(shelf, SHELF.x, 0, SHELF.z);
  box(0.05, 2.1, 0.34, woodD, -0.8, 1.05, 0, shelf, 0.01); box(0.05, 2.1, 0.34, woodD, 0.8, 1.05, 0, shelf, 0.01); box(1.65, 2.1, 0.02, wood, 0, 1.05, -0.16, shelf, 0.006);
  const rows = [0.04, 0.5, 0.96, 1.42, 1.88], bookRows = [];
  rows.forEach((y) => box(1.6, 0.03, 0.34, woodD, 0, y, 0, shelf, 0.008));
  const colors = [0xc9684f, 0x3f7f9a, 0xd9b04e, 0x6f9a6f, 0x9c7fb5, 0xefe3cf, 0xb85c5c, 0x4a6f8f];
  const books = new THREE.InstancedMesh(hopBo(1, 1, 1, 0.06, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 70);
  let bi = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
  for (let r = 0; r < 4; r++) {
    let x = -0.74; const base = rows[r] + 0.015;
    while (x < 0.7 && bi < 70) {
      const w = 0.03 + rand() * 0.035, h = 0.26 + rand() * 0.14, tilt = rand() < 0.06 ? 0.15 : 0;
      if (r === 2 && x > 0.1 && x < 0.45) { x += 0.35; continue; }                          // chừa chỗ cho chậu nhỏ
      m4.compose(new THREE.Vector3(x + w / 2, base + h / 2, 0.01), q.setFromEuler(new THREE.Euler(0, 0, tilt)), new THREE.Vector3(w, h, 0.22)); books.setMatrixAt(bi, m4);
      books.setColorAt(bi++, cc.setHex(colors[Math.floor(rand() * colors.length)]).multiplyScalar(0.85 + rand() * 0.2)); x += w + 0.004;
    }
  }
  books.count = bi; shelf.add(books);
  { const p = pottedPlant(0.55, null); p.scale.setScalar(0.45); p.position.set(0.28, rows[2] + 0.015, 0); shelf.add(p); }
  shade(2.0, 0.8, SHELF.x, SHELF.z + 0.1, 0, 0.4);

  /* bảng gỗ "Nếu... thì..." */
  const board = new THREE.Group(); board.position.set(BOARD.x, 1.65, BOARD.z); group.add(board);
  box(1.1, 0.8, 0.04, woodD, 0, 0, 0, board, 0.012);
  const noteT = planeTex(512, 360, () => {}); const noteM = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.703), new THREE.MeshBasicMaterial({ map: noteT.t, toneMapped: false })); noteM.position.z = 0.025; board.add(noteM);
  for (const [x, y] of [[-0.45, 0.3], [0.45, 0.3]]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8624f, roughness: 0.4 })); pin.position.set(x, y, 0.035); board.add(pin); }
  board.add(proxy(0.55, 0));
  const boardEntry = picker.register({ object: board, reach: 5, haloAt: [0, 0, 0.1], haloSize: 1.2, haloColor: 0xfde7a8, onTap: () => on.board() });
  function setBoard(line) {
    const g = noteT.cv.getContext('2d'), w = 512, h = 360;
    g.fillStyle = '#f6edd3'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(138,90,51,.18)'; g.lineWidth = 2; for (let y = 110; y < h; y += 44) { g.beginPath(); g.moveTo(26, y); g.lineTo(w - 26, y); g.stroke(); }
    g.fillStyle = '#8a5a33'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '700 40px "Be Vietnam Pro", system-ui, sans-serif'; g.fillText(D.plan.boardTitle, w / 2, 62);
    g.fillStyle = line ? '#3a2e24' : '#8a7a68'; g.font = `${line ? 600 : 500} ${line ? 34 : 28}px "Be Vietnam Pro", system-ui, sans-serif`; wrap(g, line || D.plan.boardEmpty, w / 2, line ? 140 : 160, w - 70, line ? 46 : 40);
    noteT.t.needsUpdate = true;
  }
  setBoard('');

  /* cây chậu */
  const plantNodes = [];
  for (const [x, z, h] of [[-0.95, -7.2, 1.3], [-7.1, -7.1, 1.5], [7.1, -5.5, 1.3], [-7.0, 3.0, 1.2]]) { const p = pottedPlant(h, null); at(p, x, 0, z); plantNodes.push(p); shade(0.8, 0.8, x, z, 0); addObs(x, z, 0.38); }

  /* hạt bụi nắng trôi chậm quanh tia nắng (không theo nhịp) */
  const dotT = planeTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const NM = 30, mp = new Float32Array(NM * 3), mseed = [];
  for (let i = 0; i < NM; i++) mseed.push([rand() * 6.3, 0.2 + rand() * 0.3, rand() * 6.3]);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ color: 0xfff3d0, size: 0.022, map: dotT.t, alphaTest: 0.02, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  motes.frustumCulled = false; group.add(motes);
  let moteN = NM;

  /* giảm lệnh vẽ: gộp khối đứng yên cùng chất liệu; bóng gom một mesh */
  curtains.forEach((g) => { g.userData.keep = true; });
  for (const o of [...Object.values(items), ...Object.values(glasses)]) mergeStatic(o.g, [o.g]);
  mergeStatic(group, [desk, chair, side, shelfU, tbl, shelf, winG, win2, board, ...plantNodes]);
  { const sm = bongMem(1, 1, 0.38), geo = mergeGeometries(shadows, false); const mesh = new THREE.Mesh(geo, sm.material); mesh.renderOrder = 1; group.add(mesh); }

  let active = false;
  function setSelected(pick, mins) {
    for (const [id, it] of Object.entries(items)) it.on = id === pick;
    for (const [m, g] of Object.entries(glasses)) g.on = Number(m) === mins;
  }
  return {
    jar, items, glasses, jarEntry, phoneEntry, boardEntry, setSelected, setBoard,
    setActive(on) { active = on; },
    setLite(on) { moteN = on ? 0 : NM; motes.visible = !on; sun.visible = !on; beam.visible = !on; },
    update(t, dt) {
      jar.update(dt);
      for (const o of [...Object.values(items), ...Object.values(glasses)]) {
        o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 5));                  // ease ~0,6 giây
        o.g.position.y = o.y0 + o.k * 0.03;
      }
      curtains[0].rotation.y = Math.sin(t * 0.5) * 0.025; curtains[1].rotation.y = Math.sin(t * 0.43 + 1) * -0.025;
      for (let i = 0; i < moteN; i++) { const s = mseed[i]; mp[i * 3] = DESK.x + 0.8 + Math.sin(t * s[1] * 0.6 + s[0]) * 1.5; mp[i * 3 + 1] = 0.8 + ((t * 0.04 * s[1] + s[2]) % 1) * 2.2; mp[i * 3 + 2] = -5.0 + Math.cos(t * s[1] * 0.5 + s[2]) * 1.8; }
      motes.geometry.attributes.position.needsUpdate = true;
    },
  };
}
