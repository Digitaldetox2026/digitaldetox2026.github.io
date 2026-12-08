// Khu vườn của phòng "Ngoài màn hình": hiên gỗ, cỏ lay, cây lá ảnh thật, hàng rào + cổng, bướm, chim, lá rơi, tia nắng.
// Cố ý nhẹ máy: mọi thứ lặp lại là InstancedMesh, khối đứng yên gộp thành một lệnh vẽ, bóng đổ là các vệt mờ vẽ sẵn (không bật shadowMap).
import * as THREE from 'three';
import * as ve from '../real/ve.js';
import { taiAnh, vatLieu, hopBo } from '../real/vatlieu.js';
import { SPOT, KEEP, onPath, uTime, rai, gop, lay, chum, canvasTex } from './offscreen-kit.js';

const LA = ['la-xanh', 'la-vang', 'duongxi', 'loi'];
const SUN_AWAY = [-0.34, -0.48];   // bóng đổ về phía ngược mặt trời (đèn chung ở phía +x,+z)

/** Ảnh lá, tạo cụm lá trong suốt: dùng cho tán cây, bụi, cây chậu. Trả về vật liệu + hàm tạo texture. */
export async function loadLeafKit() {
  const [hinh, xi] = await Promise.all([
    Promise.all(LA.map(async (n) => [n, await taiAnh(n)])).then(Object.fromEntries),
    fetch(new URL('../../assets/real/duongxi.json', import.meta.url)).then((r) => r.json()),
  ]);
  const r = ve.taoNgauNhien(77);
  const boXanh = ve.boLa(hinh['la-xanh']), boVang = ve.boLa(hinh['la-vang'], [150, 72, 0]);
  const maps = [ve.cumLa(THREE, r, boXanh, boVang, 0), ve.cumLa(THREE, r, boXanh, boVang, 0.015)];
  const laCay = (map, gio, theoCao = false) => lay(new THREE.MeshBasicMaterial({ map, alphaTest: 0.38, side: THREE.DoubleSide }), uTime, { gio, theoCao });
  return { hinh, xi, maps, boVang, laCay, mats: [] };
}

export function buildGarden({ root, built, kit, lite }) {
  const r = ve.taoNgauNhien(2027);
  const { hinh, maps, laCay, xi } = kit;
  const obstacles = [];      // vật cản cho người chơi (toạ độ trong phòng)
  const liteMeshes = [];     // [InstancedMesh, tỉ lệ giữ lại ở chế độ nhẹ]
  const tintMats = kit.mats;  // vật liệu lá không chịu đèn: đổi màu khi trời chiều (dùng chung với cây chậu trong offscreen-props.js)
  const shadows = [];

  /* ---------- bóng đổ vẽ sẵn ---------- */
  const addShadow = (x, z, w, d = w, dx = 0, dz = 0) => shadows.push({ p: [x + dx, 0.016, z + dz], s: [w, 1, d] });

  /* ---------- đất cỏ ---------- */
  const lawn = canvasTex(256, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = ve.nhieuNhieuLop(x / 40, y / 40, 1, 4), f = ve.nhieu(x / 4, y / 4, 2), vang = Math.max(0, ve.nhieuNhieuLop(x / 70, y / 70, 9, 3) - 0.55) * 2.2;
      const k = n * 0.8 + f * 0.2, i = (y * w + x) * 4;
      im.data[i] = 86 + k * 60 + vang * 40; im.data[i + 1] = 120 + k * 50 + vang * 14; im.data[i + 2] = 52 + k * 26; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { repeat: true });
  lawn.wrapS = lawn.wrapT = THREE.MirroredRepeatWrapping; lawn.repeat.set(15, 15);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: lawn }));
  ground.position.set(0, -0.005, -6); root.add(ground);

  const pathTex = ve.loiDat(THREE, hinh.loi); pathTex.wrapS = pathTex.wrapT = THREE.RepeatWrapping; pathTex.repeat.set(1, 4);
  pathTex.repeat.set(1, 9);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pathTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  path.position.set(0, 0.012, -10.2); root.add(path);   // lối đất từ thềm nhà tới cổng vườn rồi đi tiếp ra ngoài

  /* ---------- cây ---------- */
  const trunk = new THREE.CylinderGeometry(0.55, 1, 1, 8, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < trunk.attributes.uv.count; i++) trunk.attributes.uv.setY(i, trunk.attributes.uv.getY(i) * 3);
  const barkMat = vatLieu('vo', [1, 1], { color: 0xd9ccb8 });
  const tans = [[], []], than = [], canh = [], ringTrees = [];
  const { clamp } = THREE.MathUtils;
  function tanLa(list, [cx, cy, cz], rx, ry, rz, n, co0, co1, toi = 0) {
    for (let i = 0; i < n; i++) {
      const u = r.khoang(-1, 1), a = r() * 6.28, k = 0.45 + 0.55 * Math.sqrt(r()), v = Math.sqrt(1 - u * u);
      const ox = Math.cos(a) * v * k * rx, oz = Math.sin(a) * v * k * rz;
      const sang = clamp(0.7 + u * 0.28 + (ox * 0.85 + oz * 0.53) / (rx + 0.01) * 0.13 + r.khoang(-0.1, 0.1) - toi, 0.34, 1), s = r.khoang(co0, co1);
      list.push({ p: [cx + ox, cy + u * k * ry, cz + oz], q: [r.khoang(-0.7, 0.7), r() * 6.28, r.khoang(-0.6, 0.6)], s: [s, s, s], mau: [sang, sang, sang * 0.95] });
    }
  }
  function nhanh(A, B, day) {
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], dai = Math.hypot(dx, dy, dz);
    canh.push({ p: A, q: [Math.acos(dy / dai), Math.atan2(dx, dz), 0], s: [day, dai, day] });
  }
  function cay(x, z, { h, rong, loai = 0, cua = true, toi = 0 }) {
    const day = 0.1 + h * 0.03, list = tans[loai];
    than.push({ p: [x, -0.15, z], q: [r.khoang(-0.05, 0.05), r() * 6, r.khoang(-0.05, 0.05)], s: [day, h + 0.3, day] });
    const soCum = cua ? 4 : 3, ban = rong * 0.5;
    for (let k = 0; k < soCum; k++) {
      const a = (k / soCum) * 6.28 + r.khoang(-0.4, 0.4), d = ban * r.khoang(0.75, 1.1);
      const lx = x + Math.cos(a) * d, lz = z + Math.sin(a) * d, ly = h + r.khoang(-0.1, 0.7) + 0.5;
      if (cua) nhanh([x, h * 0.7, z], [lx, ly - 0.4, lz], day * 0.5);
      tanLa(list, [lx, ly, lz], rong * 0.62, rong * 0.46, rong * 0.62, cua ? 12 : 9, rong * 0.5, rong * 0.9, toi);
    }
    tanLa(list, [x, h + rong * 0.6, z], rong * 0.62, rong * 0.42, rong * 0.62, cua ? 10 : 8, rong * 0.5, rong * 0.85, toi);
    addShadow(x, z, rong * 2.5, rong * 2.2, (h + rong * 0.4) * SUN_AWAY[0], (h + rong * 0.4) * SUN_AWAY[1]);
    ringTrees.push([x, z, h, rong]);
  }
  // hai cây lớn trong vườn (xe đạp dựa vào cây trái)
  cay(SPOT.caoLon.x, SPOT.caoLon.z, { h: 3.9, rong: 3.1, loai: 0 }); obstacles.push({ x: SPOT.caoLon.x, z: SPOT.caoLon.z, r: 0.55 });
  cay(SPOT.caoLon2.x, SPOT.caoLon2.z, { h: 3.7, rong: 2.8, loai: 1 }); obstacles.push({ x: SPOT.caoLon2.x, z: SPOT.caoLon2.z, r: 0.5 });
  // vòng cây ngoài hàng rào: gần thì cao, xa thì thấp dần; chừa lối nhìn thẳng qua cổng
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283 + r.khoang(-0.08, 0.08), d = r.khoang(10.5, 22), x = Math.sin(a) * d, z = -5 - Math.cos(a) * d * 0.9;
    if (Math.abs(x) < 3.4 && z < -9) continue;
    if (z > 0 && Math.abs(x) < 10) continue;   // phía sau lưng (cửa ra): không để thân cây chắn lối
    cay(x, z, { h: r.khoang(5, 7.5), rong: r.khoang(3.2, 4.4), loai: i % 2, cua: false, toi: d > 16 ? 0.1 : 0 });
  }
  // cây thấp hai bên hiên cho khung cảnh có chiều sâu
  for (const [x, z] of [[-9.6, 2.5], [9.6, 1.5], [-9.5, -6], [9.4, -9]]) cay(x, z, { h: r.khoang(4.6, 6), rong: 3.4, loai: x < 0 ? 1 : 0, cua: false });
  rai(trunk, barkMat, than.concat(canh), root);
  const treeMeshes = tans.map((l, i) => {
    for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } // xáo trộn để chế độ nhẹ thưa đều mọi cây
    const mt = laCay(maps[i], 0.04); tintMats.push(mt);
    const m = rai(new THREE.PlaneGeometry(1, 1), mt, l, root); liteMeshes.push([m, 0.55]); return m;
  });
  void treeMeshes;

  /* ---------- bụi cây thấp dọc hàng rào (mặt trong) ---------- */
  {
    const bu = [], BU = laCay(maps[1], 0.03, true); tintMats.push(BU);
    const bush = (x, z, rong) => { tanLa(bu, [x, 0.45 + rong * 0.25, z], rong * 0.7, rong * 0.35, rong * 0.7, 7, rong * 0.45, rong * 0.8, -0.05); addShadow(x, z, rong * 1.8, rong * 1.4, -0.3, -0.35); };
    for (let x = -7.2; x <= 7.2; x += r.khoang(1.3, 2.1)) { if (Math.abs(x) < 1.9) continue; bush(x, -7.0 + r.khoang(-0.2, 0.2), r.khoang(0.9, 1.4)); }
    for (let z = -6.3; z < 3.0; z += r.khoang(1.5, 2.3)) { bush(-7.05 + r.khoang(-0.15, 0.15), z, r.khoang(0.8, 1.2)); bush(7.05 + r.khoang(-0.15, 0.15), z, r.khoang(0.8, 1.2)); }
    liteMeshes.push([rai(new THREE.PlaneGeometry(1, 1), BU, bu, root), 0.6]);
  }

  /* ---------- cỏ, hoa dại, dương xỉ ---------- */
  {
    const blade = chum();
    const co = [];
    const free = (x, z) => !onPath(x, z, 0.95) && !KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr);
    for (let i = 0; i < 14000 && co.length < 5200; i++) {
      const x = r.khoang(-7.4, 7.4), z = r.khoang(-7.3, 3.4);
      if (!free(x, z)) continue;
      const m = r.khoang(0.8, 1.15), w = r.khoang(0.3, 0.5);
      co.push({ p: [x, -0.02, z], q: [0, r() * 6.28, 0], s: [w, r.khoang(0.12, 0.3), w], mau: [m, m, m * 0.85] });
    }
    for (let i = 0; i < 3000 && co.length < 6200; i++) { // thảm cỏ xa, cao hơn, kéo ra ngoài hàng rào
      const a = r() * 6.28, d = r.khoang(8.5, 24), x = Math.cos(a) * d, z = -6 + Math.sin(a) * d;
      if (z > 3.2 && Math.abs(x) < 9) continue;
      const m = r.khoang(0.75, 1.1);
      co.push({ p: [x, -0.02, z], q: [0, r() * 6.28, 0], s: [r.khoang(0.5, 0.9), r.khoang(0.3, 0.7), r.khoang(0.5, 0.9)], mau: [m, m, m * 0.85] });
    }
    const gm = lay(new THREE.MeshLambertMaterial({ map: ve.coCo(THREE, r, false), alphaTest: 0.35, color: '#a8f06c' }), uTime, { gio: 0.03, theoCao: true });
    liteMeshes.push([rai(blade, gm, co, root), 0.3]);

    const flowerTex = canvasTex(256, 256, (g) => {
      const cols = ['#fff6e5', '#f4a7b9', '#f7d154', '#b9a4e8', '#ffffff'];
      for (let i = 0; i < 11; i++) {
        const x = 30 + r() * 196, top = 40 + r() * 110, c = cols[i % cols.length];
        g.strokeStyle = '#3f7f3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + r() * 20 - 10, 256); g.quadraticCurveTo(x, 256 - (256 - top) * 0.5, x, top); g.stroke();
        g.fillStyle = c; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * 10, top + Math.sin(a) * 10, 8, 5, a, 0, 6.3); g.fill(); }
        g.fillStyle = '#e29a1c'; g.beginPath(); g.arc(x, top, 5, 0, 6.3); g.fill();
      }
    });
    const fl = [];
    for (const [cx, cz, n] of [[-1.9, -6.2, 9], [2.0, -6.3, 9], [5.6, -0.8, 6], [-6.0, 3.0, 6], [0.9, -2.2, 3], [-0.9, 1.0, 3], [6.2, 2.8, 5], [-3.6, -3.4, 5]]) {
      for (let i = 0; i < n; i++) {
        const x = cx + r.khoang(-0.9, 0.9), z = cz + r.khoang(-0.7, 0.7);
        if (!free(x, z) && !onPath(x, z, 1.3)) continue;
        if (onPath(x, z, 1.05)) continue;
        const s = r.khoang(0.42, 0.7), m = r.khoang(0.9, 1.1);
        fl.push({ p: [x, -0.01, z], q: [0, r() * 6.28, 0], s: [s, s, s], mau: [m, m, m] });
      }
    }
    const fm = lay(new THREE.MeshLambertMaterial({ map: flowerTex, alphaTest: 0.4, side: THREE.DoubleSide }), uTime, { gio: 0.02, theoCao: true });
    liteMeshes.push([rai(blade, fm, fl, root), 0.5]);

    const mapXi = ve.anhThat(THREE, hinh.duongxi); mapXi.flipY = false;
    const xiMat = lay(new THREE.MeshBasicMaterial({ map: mapXi, alphaTest: 0.38, side: THREE.DoubleSide }), uTime, { gio: 0.02, theoCao: false }); tintMats.push(xiMat);
    const cho = [[], []];
    for (const [cx, cz, n] of [[-5.6, -3.9, 4], [-6.5, -0.9, 3], [6.3, -3.6, 4], [5.7, -6.3, 3], [-4.9, -6.2, 3], [0, -7.1, 0]]) {
      for (let i = 0; i < n; i++) {
        const x = cx + r.khoang(-0.8, 0.8), z = cz + r.khoang(-0.8, 0.8); if (KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
        const s = r.khoang(0.5, 0.95), m = r.khoang(0.85, 1.15);
        cho[i % 2].push({ p: [x, 0, z], q: [0, r() * 6.28, 0], s: [s, s, s], mau: [m, m, m * 0.9] });
      }
    }
    [2, 3].forEach((vi, i) => {
      if (!cho[i].length) return;
      const k = xi[vi], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.uv, 2)); g.setIndex(k.i);
      liteMeshes.push([rai(g, xiMat, cho[i], root), 0.5]);
    });
  }

  /* ---------- hàng rào gỗ, cổng, đồi xa ---------- */
  {
    const bag = gop(), fenceMat = vatLieu('go', [1, 1], { color: 0xe4d6bd });
    const picket = hopBo(0.1, 1.0, 0.035, 0.01, 1).translate(0, 0.5, 0);
    for (let x = -7.6; x <= 7.65; x += 0.34) { if (Math.abs(x) < 1.35) continue; bag.add(picket, fenceMat, x, 0, -7.55); }
    for (let z = -7.3; z <= 3.3; z += 0.34) { bag.add(picket, fenceMat, -7.65, 0, z, 0, Math.PI / 2); bag.add(picket, fenceMat, 7.65, 0, z, 0, Math.PI / 2); }
    for (const y of [0.3, 0.72]) {
      bag.add(hopBo(6.3, 0.07, 0.05, 0.01, 1), fenceMat, -4.5, y, -7.5); bag.add(hopBo(6.3, 0.07, 0.05, 0.01, 1), fenceMat, 4.5, y, -7.5);
      for (const sx of [-7.6, 7.6]) bag.add(hopBo(0.05, 0.07, 11.2, 0.01, 1), fenceMat, sx, y, -2.05);
    }
    // cổng: hai trụ gỗ + vòm, hai cánh mở hé
    const post = vatLieu('go', [1, 2], { color: 0xb68a5e });
    for (const s of [-1, 1]) {
      bag.add(hopBo(0.2, 1.9, 0.2, 0.025, 1), post, s * 1.25, 0.95, -7.55);
      bag.add(hopBo(0.28, 0.07, 0.28, 0.015, 1), post, s * 1.25, 1.93, -7.55);
      bag.add(hopBo(0.07, 1.0, 0.04, 0.01, 1), fenceMat, s * 1.62, 0.55, -7.2, 0, s * 1.15);   // cánh cổng mở
      bag.add(hopBo(0.07, 1.0, 0.04, 0.01, 1), fenceMat, s * 1.78, 0.55, -7.12, 0, s * 1.15);
      bag.add(hopBo(0.06, 0.07, 0.62, 0.01, 1), fenceMat, s * 1.7, 0.75, -7.16, 0, s * 1.15 + Math.PI / 2 - 0.3 * s);
    }
    bag.add(hopBo(2.75, 0.14, 0.2, 0.03, 1), post, 0, 2.05, -7.55);
    bag.add(new THREE.TorusGeometry(1.25, 0.05, 6, 20, Math.PI).translate(0, 2.0, -7.55), post);
    bag.build(root);
    // đồi xa xanh nhạt (hiệu ứng "xa thì nhạt") quanh chân trời
    const hill = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const hills = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + r.khoang(-0.15, 0.15), d = r.khoang(42, 52); hills.push({ p: [Math.sin(a) * d, -1, -6 - Math.cos(a) * d], s: [r.khoang(14, 22), r.khoang(6, 11), r.khoang(12, 16)], q: [0, r() * 6, 0] }); }
    const hm = new THREE.MeshBasicMaterial({ map: canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#86ad8c'); gr.addColorStop(0.6, '#b4cfb6'); gr.addColorStop(1, '#d3e2dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) });
    rai(hill, hm, hills, root);
  }

  /* ---------- hiên gỗ: sàn, mái, cột (tường nhà phía sau là tường trước của vỏ phòng) ---------- */
  {
    const bag = gop(), wood = vatLieu('go', [5, 1.5]), woodD = vatLieu('go', [1, 1], { color: 0x9b7552 }), roofM = vatLieu('ngoi', [6, 2]);
    bag.add(hopBo(16.4, 0.14, 4.7, 0.02, 1), wood, 0, 0.06, 5.65);
    bag.add(hopBo(6.4, 0.08, 0.5, 0.02, 1), wood, 0, 0.0, 3.1);                    // bậc thềm
    for (const x of [-7.4, -3.5, 3.5, 7.4]) bag.add(hopBo(0.16, 3.2, 0.16, 0.02, 1), woodD, x, 1.6, 3.55);
    for (const y of [3.1]) bag.add(hopBo(16.2, 0.2, 0.18, 0.02, 1), woodD, 0, y, 3.55);
    for (let x = -7.6; x <= 7.7; x += 1.9) bag.add(hopBo(0.12, 0.16, 4.6, 0.02, 1), woodD, x, 3.05, 5.7);
    for (const x of [-6.2, -4.9]) bag.add(hopBo(0.07, 0.07, 0.07, 0.01, 1), woodD, x, 0.2, 5);
    bag.build(root);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.12, 5.3), [roofM, roofM, roofM, woodD, roofM, roofM]);
    roof.position.set(0, 3.5, 5.55); roof.rotation.x = -0.145; root.add(roof);
  }

  /* ---------- bóng đổ (một lệnh vẽ) ---------- */
  const sh = { mesh: null };
  const finishShadows = (extra = []) => {
    const q = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(10,25,5,.9)'); gr.addColorStop(0.55, 'rgba(10,25,5,.45)'); gr.addColorStop(1, 'rgba(10,25,5,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const m = new THREE.MeshBasicMaterial({ map: q, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    sh.mesh = rai(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, [...shadows, ...extra], root); sh.mesh.renderOrder = 1;
  };

  /* ---------- bướm, chim, lá rơi (tính chuyển động trong GPU) ---------- */
  const flyers = [];
  {
    function bay(geo, lieu, { vay = 9, bien = 0.6 }) {
      const n = lieu.length, g = new THREE.InstancedBufferGeometry();
      g.index = geo.index; g.setAttribute('position', geo.attributes.position);
      const tamO = new Float32Array(n * 3), ts = new Float32Array(n * 4), mau = new Float32Array(n * 3);
      lieu.forEach((l, i) => { tamO.set(l.tam, i * 3); ts.set([l.bk, l.toc, r() * 6.28, l.co], i * 4); const m = new THREE.Color(l.mau); mau.set([m.r, m.g, m.b], i * 3); });
      g.setAttribute('iTam', new THREE.InstancedBufferAttribute(tamO, 3)); g.setAttribute('iTS', new THREE.InstancedBufferAttribute(ts, 4)); g.setAttribute('iMau', new THREE.InstancedBufferAttribute(mau, 3));
      g.instanceCount = n;
      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, fog: false, uniforms: { uTime, uVay: { value: vay }, uBien: { value: bien } },
        vertexShader: `uniform float uTime, uVay, uBien; attribute vec3 iTam, iMau; attribute vec4 iTS; varying vec3 vC;
          void main() {
            float a = iTS.z + uTime * iTS.y, dau = sign(iTS.y);
            vec3 c = iTam + vec3(cos(a) * iTS.x, sin(a * 2.0 + iTS.z) * 0.5 + sin(uTime * 0.9 + iTS.z) * 0.2, sin(a) * iTS.x * 0.75);
            float yaw = atan(-sin(a) * dau, cos(a) * 0.75 * dau);
            vec3 p = position * iTS.w;
            p.y += abs(p.x) * sin(uTime * uVay + iTS.z * 5.0) * uBien;
            float cy = cos(yaw), sy = sin(yaw);
            p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
            vC = iMau;
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(c + p, 1.0);
          }`,
        fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}',
      });
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; root.add(m); return m;
    }
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, -0.55, 0, -0.04, -0.03, 0, -0.14, 0, 0, 0.14, 0.55, 0, -0.04, 0.03, 0, -0.14, -0.04, 0, -0.14, 0.04, 0, -0.14, 0, 0, -0.3], 3));
    const birds = [];
    for (let i = 0; i < 7; i++) birds.push({ tam: [r.khoang(-8, 8), r.khoang(11, 18), r.khoang(-24, -6)], bk: r.khoang(8, 20), toc: r.khoang(0.07, 0.14) * (r() < 0.5 ? 1 : -1), co: r.khoang(0.8, 1.1), mau: r.chon(['#2a3239', '#323c44', '#f2f2ee']) });
    flyers.push(bay(wing, birds, { vay: 8, bien: 0.75 }));
    const bw = new THREE.BufferGeometry();
    bw.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.1, -0.2, 0, 0.12, -0.17, 0, -0.1, 0, 0, 0.1, -0.17, 0, -0.1, 0, 0, -0.08, 0, 0, 0.1, 0.2, 0, 0.12, 0.17, 0, -0.1, 0, 0, 0.1, 0.17, 0, -0.1, 0, 0, -0.08], 3));
    const bu = [];
    for (const [x, z] of [[-1.9, -6.2], [2.0, -6.3], [5.6, -0.8], [-6.0, 3.0], [0.9, -2.2]]) for (let i = 0; i < 2; i++) bu.push({ tam: [x + r.khoang(-1, 1), 0.8 + r.khoang(0, 0.7), z + r.khoang(-0.5, 0.5)], bk: r.khoang(0.8, 2.2), toc: r.khoang(0.5, 1.0) * (r() < 0.5 ? 1 : -1), co: r.khoang(0.32, 0.45), mau: r.chon(['#ffb347', '#f7f26a', '#ffffff', '#ff8fb1']) });
    const bm = bay(bw, bu, { vay: 24, bien: 1.7 }); flyers.push(bm);
    // lá rơi chậm từ hai cây lớn
    const roi = (nguon, soLuong) => {
      const g = new THREE.InstancedBufferGeometry(), nen = new THREE.PlaneGeometry(1, 1);
      g.index = nen.index; g.setAttribute('position', nen.attributes.position); g.setAttribute('uv', nen.attributes.uv);
      const tamO = new Float32Array(soLuong * 3), ts = new Float32Array(soLuong * 4), mm = new Float32Array(soLuong * 3);
      for (let i = 0; i < soLuong; i++) {
        const [x, z, h, rong] = r.chon(nguon);
        tamO.set([x + r.khoang(-rong, rong) * 0.6, h + r.khoang(0.4, 1.3), z + r.khoang(-rong, rong) * 0.6], i * 3);
        ts.set([r.khoang(9, 15), r.khoang(0.5, 0.9), r(), r.khoang(0.07, 0.12)], i * 4);
        const m = new THREE.Color(r.chon(['#ffffff', '#e8f0a8', '#f0d98a'])); mm.set([m.r, m.g, m.b], i * 3);
      }
      g.setAttribute('iTam', new THREE.InstancedBufferAttribute(tamO, 3)); g.setAttribute('iTS', new THREE.InstancedBufferAttribute(ts, 4)); g.setAttribute('iMau', new THREE.InstancedBufferAttribute(mm, 3));
      g.instanceCount = soLuong;
      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, fog: false, uniforms: { uTime, map: { value: ve.laRoi(THREE, kit.boVang) } },
        vertexShader: `uniform float uTime; attribute vec3 iTam, iMau; attribute vec4 iTS; varying vec2 vUv; varying vec3 vC;
          void main() {
            float T = iTS.x, tt = mod(uTime + iTS.z * T, T), k = tt / T;
            vec3 c = iTam; c.y = mix(iTam.y, 0.05, min(k * 1.12, 1.0));
            float bay = 1.0 - step(0.89, k);
            c.x += (sin(tt * 1.3 + iTS.z * 9.0) * iTS.y + tt * 0.25) * (0.4 + 0.6 * bay);
            c.z += cos(tt * 1.0 + iTS.z * 7.0) * iTS.y * 0.7 * (0.4 + 0.6 * bay);
            float a = tt * 2.0 + iTS.z * 20.0;
            vec3 p = vec3(position.x, position.y, 0.0) * iTS.w * (1.0 - smoothstep(0.95, 1.0, k));
            float ca = cos(a), sa = sin(a); p = vec3(p.x * ca, p.y, p.x * sa);
            float tx = (1.0 - bay) * 1.5708 + bay * sin(a * 0.8 + 1.0) * 0.9;
            p = vec3(p.x, p.y * cos(tx), p.y * sin(tx)); vUv = uv; vC = iMau;
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(c + p, 1.0);
          }`,
        fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec3 vC; void main() { vec4 t = texture2D(map, vUv); if (t.a < 0.4) discard; gl_FragColor = vec4(t.rgb * vC, 1.0);\n#include <colorspace_fragment>\n}',
      });
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; root.add(m); return m;
    };
    flyers.push(roi([[SPOT.caoLon.x, SPOT.caoLon.z, 3.9, 3.1], [SPOT.caoLon2.x, SPOT.caoLon2.z, 3.7, 2.8]], 14));
  }

  /* ---------- tia nắng xiên qua tán lá + ánh hoàng hôn phía sau cổng ---------- */
  const beams = [], glowSun = {};
  {
    const g1 = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(0.2, 'rgba(255,240,190,.9)'); gr.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
    const bm = new THREE.MeshBasicMaterial({ map: g1, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const bl = [[-1.5, -4.0, 1.7], [2.6, -3.4, 1.3], [-4.2, 0.4, 1.5]].map(([x, z, w]) => ({ p: [x, 3.6, z], q: [0, 0.5 + x * 0.1, -0.42], s: [w, 7.5, 1] }));
    const m = rai(new THREE.PlaneGeometry(1, 1), bm, bl, root); m.renderOrder = 3; m.userData.base = 0.13; beams.push(m);
    const gs = canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,190,110,.95)'); gr.addColorStop(0.4, 'rgba(255,170,100,.4)'); gr.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), new THREE.MeshBasicMaterial({ map: gs, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    gm.position.set(0, 9, -28); gm.renderOrder = 2; root.add(gm); glowSun.mesh = gm;
  }

  return {
    obstacles, addShadow, finishShadows, tintMats,
    setLite(l) { for (const [m, k] of liteMeshes) m.count = l ? Math.max(1, Math.floor(m.userData.full * k)) : m.userData.full; flyers[1].visible = !l; if (sh.mesh) sh.mesh.visible = true; },
    /** w: 0 = nắng ban ngày, 1 = chiều tà ấm. */
    setWarm(w) {
      for (const m of tintMats) m.color.setRGB(1 - 0.06 * w, 1 - 0.26 * w, 1 - 0.55 * w);
      glowSun.mesh.material.opacity = 0.7 * w; glowSun.mesh.visible = w > 0.01;
      for (const b of beams) b.material.opacity = b.userData.base * (1 - 0.3 * w);
    },
  };
}
