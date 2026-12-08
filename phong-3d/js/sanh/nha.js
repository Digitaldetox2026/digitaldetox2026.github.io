// 7 tòa nhà/đình nhỏ quanh quảng trường: chân tường đá xây, tường vữa có hạt, mái ngói dốc có diềm, cửa gỗ hai cánh có khung,
// cửa sổ kính, bậc tam cấp. Màu của phòng chỉ dùng ở chi tiết nhấn (khung cửa, diềm mái, mái hiên cửa sổ, viền bảng, ánh trong cửa).
// Toàn bộ phần đứng yên của 7 nhà được gộp theo vật liệu (khoảng 8 lệnh vẽ), chỉ cánh cửa và bảng tên là vật riêng.
import * as THREE from 'three';
import { vatLieu, vatLieuVua } from '../real/vatlieu.js';
import { textPlane } from '../scene.js';
import { hop, tomau, gopMot, gopGeo } from './dung.js';
import { POLAR, STEP } from './dat.js';

export const FACADE = 15.8, DEPTH = 7;
const Z = DEPTH / 2, WALL_TOP = 5.3, RIDGE = 7.5, SO_X = 3.5;

function kinhTrang() { // dải tối mờ dưới mái (bóng vẽ sẵn)
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(30,20,10,0.55)'); gr.addColorStop(1, 'rgba(30,20,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function anhSang() { // ánh sáng ấm trong nhà: giữa sáng, rìa tối dần (không phẳng một màu)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 26, 4, 32, 32, 46); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#f2e6d0'); gr.addColorStop(1, '#b09c80');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tamGiac(day, cao) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-day / 2, 0, 0, day / 2, 0, 0, 0, cao, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([-day / 4.8, 0, day / 4.8, 0, 0, cao / 2.4], 2));
  g.setIndex([0, 1, 2]); return g;
}

export function taoNha(rooms, group) {
  const M = {
    da: vatLieu('daXay', [1, 1], { color: 0xe6dac4 }),
    vua: vatLieuVua('#f1e4cb', { lap: [1, 1], emissive: 0.17, hat: 0.07 }),
    ngoi: vatLieu('ngoi', [1, 1], { color: 0xffe9d8 }),
    go: vatLieu('goToi', [1, 1], { color: 0x6b4f3c }),
    kinh: new THREE.MeshStandardMaterial({ color: 0x86a7b8, emissive: 0x1d2e38, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.2 }),
    nhan: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    sang: new THREE.MeshBasicMaterial({ vertexColors: true, map: anhSang() }),
    toi: new THREE.MeshBasicMaterial({ map: kinhTrang(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    canh: vatLieu('go', [1, 1], { color: 0xd8b48a }),
  };
  M.ngoi.emissiveMap = M.ngoi.map; M.ngoi.emissive.set(0x7a5440); M.ngoi.emissiveIntensity = 0.55;   // nâng sáng ngói để không đen kịt khi nhìn từ trên
  const L = { da: [], vua: [], ngoi: [], go: [], kinh: [], nhan: [], sang: [], toi: [] };
  const doors = [];
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const xf = (x, y, z, ry = 0, rx = 0) => mm.clone().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));

  rooms.forEach((room, i) => {
    const phi = i * STEP, col = new THREE.Color(room.color), dam = col.clone().multiplyScalar(0.9);
    const bm = xf(...POLAR(FACADE + DEPTH / 2, phi).toArray(), phi + Math.PI);
    // đặt hình (toạ độ cục bộ của tòa nhà) vào danh sách của vật liệu k; mat con = ma trận phụ (vd. xoay một bộ phận)
    const put = (k, geo, x, y, z, rx = 0, ry = 0, con = null) => {
      if (con) geo.applyMatrix4(con);
      geo.applyMatrix4(xf(x, y, z, ry, rx)); geo.applyMatrix4(bm); L[k].push(geo);
    };

    /* móng đá + bậc tam cấp (thấp hơn đáy cánh cửa để cánh mở ra không chạm) */
    put('da', hop(10.4, 0.4, 7.4, 0.05, 1.6), 0, 0.2, 0);
    put('da', hop(4.4, 0.22, 0.8, 0.04, 1.6), 0, 0.11, Z + 0.6);
    put('da', hop(5.0, 0.11, 0.7, 0.03, 1.6), 0, 0.055, Z + 1.25);

    /* tường vữa: hai bên + phần trên cửa, chừa ô cửa rộng 2,6 m, cao tới 2,95 m */
    put('vua', hop(3.7, WALL_TOP - 0.4, 7, 0.03, 2.4), -3.15, (WALL_TOP + 0.4) / 2, 0);
    put('vua', hop(3.7, WALL_TOP - 0.4, 7, 0.03, 2.4), 3.15, (WALL_TOP + 0.4) / 2, 0);
    put('vua', hop(2.6, WALL_TOP - 2.95, 7, 0.03, 2.4), 0, (WALL_TOP + 2.95) / 2, 0);
    for (const sx of [-1, 1]) put('vua', tamGiac(7, RIDGE - 0.3 - WALL_TOP), sx * (5 + 0.01), WALL_TOP, 0, 0, sx * Math.PI / 2);

    /* mái ngói dốc hai phía, diềm mái và nóc màu phòng */
    const th = Math.atan2(RIDGE - 5.05, Z + 0.8), len = Math.hypot(RIDGE - 5.05, Z + 0.8);
    for (const s of [1, -1]) {
      put('ngoi', hop(11.4, 0.2, len + 0.1, 0.03, 1.8), 0, (5.05 + RIDGE) / 2 + 0.02, s * (Z + 0.8) / 2, s * th);
      put('nhan', tomau(hop(11.5, 0.26, 0.1, 0.02, 1), dam), 0, 4.92, s * (Z + 0.86));
    }
    put('nhan', tomau(hop(11.6, 0.3, 0.5, 0.06, 1), dam), 0, RIDGE + 0.06, 0);

    /* ô cửa: khung màu phòng, nền sáng phía trong, sàn đá */
    put('nhan', tomau(hop(0.22, 2.58, 0.6, 0.03, 1), col), -1.41, 0.4 + 1.29, Z - 0.2);
    put('nhan', tomau(hop(0.22, 2.58, 0.6, 0.03, 1), col), 1.41, 0.4 + 1.29, Z - 0.2);
    put('nhan', tomau(hop(3.04, 0.3, 0.6, 0.04, 1), col), 0, 3.1, Z - 0.2);
    put('sang', tomau(new THREE.PlaneGeometry(2.6, 2.55), col.clone().lerp(new THREE.Color(0xffd9a0), 0.82)), 0, 0.4 + 1.275, Z - 0.62);
    put('da', hop(2.6, 0.06, 0.6, 0.01, 1.2), 0, 0.43, Z - 0.3);

    /* cửa sổ mặt tiền (2 bên cửa) + hai bên hông: kính, khung gỗ, thanh chia, bệ đá; mái hiên vải màu phòng ở mặt tiền */
    const cuaSo = (x, z, ry, hien) => {
      const w = new THREE.Matrix4().multiplyMatrices(xf(x, 2.2, z, ry), new THREE.Matrix4());
      const lo = (k, geo, ox, oy, oz, rx = 0) => { geo.applyMatrix4(xf(ox, oy, oz, 0, rx)); geo.applyMatrix4(w); geo.applyMatrix4(bm); L[k].push(geo); };
      lo('kinh', new THREE.PlaneGeometry(1.46, 1.9), 0, 0, 0.012);
      lo('go', hop(1.7, 0.12, 0.12, 0.02, 1), 0, 1.0, 0.03); lo('go', hop(1.7, 0.12, 0.12, 0.02, 1), 0, -1.0, 0.03);
      lo('go', hop(0.12, 2.1, 0.12, 0.02, 1), -0.8, 0, 0.03); lo('go', hop(0.12, 2.1, 0.12, 0.02, 1), 0.8, 0, 0.03);
      lo('go', hop(0.05, 1.9, 0.06, 0.01, 1), 0, 0, 0.04); lo('go', hop(1.5, 0.05, 0.06, 0.01, 1), 0, 0.15, 0.04);
      lo('da', hop(2.0, 0.1, 0.3, 0.03, 1.2), 0, -1.12, 0.1);
      if (hien) {
        lo('nhan', tomau(hop(2.0, 0.07, 0.95, 0.02, 1), col), 0, 1.38, 0.5, 0.42);
        lo('nhan', tomau(hop(2.0, 0.14, 0.05, 0.02, 1), col.clone().lerp(new THREE.Color(0xffffff), 0.55)), 0, 1.17, 0.9, 0.42);
      }
    };
    for (const sx of [-1, 1]) { cuaSo(sx * SO_X, Z, 0, true); cuaSo(sx * 5, 0, sx * Math.PI / 2, false); }

    /* bóng vẽ sẵn dưới mái hiên, trên mặt tiền */
    put('toi', new THREE.PlaneGeometry(10, 0.9), 0, WALL_TOP - 0.45, Z + 0.012);

    /* bảng tên gỗ có khung, viền màu phòng (chữ đọc từ giữa quảng trường) */
    const b = new THREE.Group(); b.matrixAutoUpdate = false; b.matrix.copy(bm); b.matrixWorldNeedsUpdate = true; group.add(b);
    const label = textPlane([
      { text: room.icon + ' ' + room.name, size: room.name.length > 12 ? 72 : 88, y: room.demo ? 86 : 112 },
      ...(room.demo ? [{ text: 'Bản demo', size: 56, fill: '#b45309', y: 172 }] : []),
    ], room.color, 640, 230, 5.0);
    label.position.set(0, 4.12, Z + 0.095); b.add(label);
    put('go', hop(5.25, 1.98, 0.1, 0.03, 1), 0, 4.14, Z + 0.03);

    /* hai cánh cửa gỗ, quay quanh bản lề, mở ra phía quảng trường */
    const leafMat = M.canh;
    const mk = (side) => {
      const pivot = new THREE.Group(); pivot.position.set(side * 1.3, 0, Z + 0.12);
      const knob = new THREE.SphereGeometry(0.06, 8, 6).translate(-side * 0.51, 1.2 - 1.675, 0.07);   // núm cửa gộp chung cánh (đỡ một lệnh vẽ)
      const leaf = new THREE.Mesh(gopGeo([hop(1.28, 2.45, 0.08, 0.02, 1.4), knob]), leafMat);
      leaf.position.set(-side * 0.64, 0.45 + 1.225, 0); pivot.add(leaf);
      b.add(pivot); return pivot;
    };
    const left = mk(-1), right = mk(1);
    doors.push({ room, phi, pos: POLAR(FACADE, phi), back: POLAR(12.4, phi), left, right, open: 0 });
  });

  for (const k of Object.keys(L)) gopMot(L[k], M[k], group);
  return { doors };
}
