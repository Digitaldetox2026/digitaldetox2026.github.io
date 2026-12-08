// Mặt đất thung lũng (cỏ loang vàng-xanh, đồi thoải ở xa), quảng trường lát đá, lối đi tới 7 cửa, tường đá thấp.
import * as THREE from 'three';
import { noise2 } from '../nature-parts.js';
import { vatLieu } from '../real/vatlieu.js';
import { A } from './anh.js';
import { hop, tomau, dat as dich, gopGeo } from './dung.js';

export const STEP = (2 * Math.PI) / 7;
export const POLAR = (r, phi) => new THREE.Vector3(r * Math.sin(phi), 0, r * Math.cos(phi));
export const PLAZA_R = 15.6, PAVE_R = 8.4;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Độ cao đất tại (x,z): phẳng trong khu đi lại, đồi thoải từ xa. */
export function caoDat(x, z) {
  const r = Math.hypot(x, z);
  return smooth(46, 135, r) * (10 + 26 * noise2(x * 0.018 + 3, z * 0.018 + 9)) + smooth(40, 70, r) * 1.2 * noise2(x * 0.08, z * 0.08);
}

/** Điểm (x,z) có nằm trên lối đi tới một cửa không (để không mọc cỏ lên lối đi). */
export function trenLoi(x, z, rong = 2.1, tu = 7.2) {
  for (let i = 0; i < 7; i++) {
    const phi = i * STEP, dx = Math.sin(phi), dz = Math.cos(phi);
    if (x * dx + z * dz > tu && Math.abs(x * dz - z * dx) < rong) return true;
  }
  return false;
}

/** Ảnh cỏ lát liền: dựng từ ảnh đất thật, nhuộm xanh, loang vàng. */
function anhCo(r) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.filter = 'brightness(1.55) contrast(0.8) saturate(0.7)'; try { g.drawImage(A.dat, 0, 0, S, S); } catch (e) { g.fillStyle = '#6f7f4a'; g.fillRect(0, 0, S, S); } g.filter = 'none';
  g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(112,150,58,0.88)'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over';
  const blob = (x, y, rad, rgba) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, rgba); gr.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  };
  for (let i = 0; i < 26; i++) blob(r() * S, r() * S, r.khoang(40, 110), 'rgba(205,190,90,0.20)');   // mảng cỏ vàng
  for (let i = 0; i < 26; i++) blob(r() * S, r() * S, r.khoang(40, 110), 'rgba(40,100,40,0.18)');    // mảng cỏ đậm
  for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? 'rgba(235,235,150,0.10)' : 'rgba(30,70,30,0.12)'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 2 + r() * 4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function taoDat(r, group) {
  const SIZE = 400, N = 100;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), uv = g.attributes.uv, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = caoDat(x, z);
    p.setY(i, y - 0.02); uv.setXY(i, x / 7, z / 7);
    const n = noise2(x * 0.06, z * 0.06), n2 = noise2(x * 0.17 + 7, z * 0.17);
    c.setRGB(0.92 + n * 0.2 + n2 * 0.06, 0.95 + n * 0.1, 0.8 + (1 - n) * 0.12); // loang nhẹ theo vùng
    c.multiplyScalar(1 - smooth(60, 160, Math.hypot(x, z)) * 0.16 - Math.min(0.12, y * 0.006));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: anhCo(r), vertexColors: true }));
  group.add(ground);
  return ground;
}

/** Quảng trường lát đá quanh hồ, lối đi tới từng cửa (viền màu phòng), tường đá thấp giữa các lối. */
export function taoSan(rooms, group) {
  // sàn lát đá giữa quảng trường
  const lat = vatLieu('daXay', [PAVE_R * 2 / 2.6, PAVE_R * 2 / 2.6], { color: 0xe9dcc6 });
  const pave = new THREE.Mesh(new THREE.CircleGeometry(PAVE_R, 64).rotateX(-Math.PI / 2), lat); pave.position.y = 0.03; group.add(pave);
  // vành đá viền sàn
  const viền = new THREE.Mesh(new THREE.RingGeometry(PAVE_R, PAVE_R + 0.22, 64).rotateX(-Math.PI / 2), vatLieu('da', [24, 1], { color: 0xcfc6b4 }));
  viền.position.y = 0.06; group.add(viền);

  // lối đi: tấm đá + hai dải viền màu phòng (gộp một lệnh vẽ, màu theo đỉnh)
  const tamLoi = [], vienLoi = [];
  const mauVien = (hex) => new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.15);
  rooms.forEach((room, i) => {
    const phi = i * STEP, len = 7.6, mid = 11.1;
    const L = new THREE.PlaneGeometry(3.0, len).rotateX(-Math.PI / 2);
    const u = L.attributes.uv, pp = L.attributes.position;
    for (let k = 0; k < u.count; k++) u.setXY(k, pp.getX(k) / 2.6, pp.getZ(k) / 2.6);
    L.rotateY(phi).translate(Math.sin(phi) * mid, 0.035, Math.cos(phi) * mid); tamLoi.push(L);
    for (const side of [-1, 1]) {
      const b = tomau(hop(0.16, 0.07, len, 0.02, 2), mauVien(room.color));
      dich(b, side * 1.58, 0.04, 0, 0, 0, 0); b.rotateY(phi).translate(Math.sin(phi) * mid, 0, Math.cos(phi) * mid); vienLoi.push(b);
    }
  });
  const g1 = gopMotGeo(tamLoi); if (g1) group.add(new THREE.Mesh(g1, vatLieu('daXay', [1, 1], { color: 0xf1e6d2, polygonOffset: true, polygonOffsetFactor: -1 })));
  const g2 = gopMotGeo(vienLoi); if (g2) group.add(new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })));

  // tường đá thấp chạy giữa các cửa (chừa hướng nam cho suối)
  const gach = [], nap = [];
  for (let i = 0; i < 7; i++) {
    if (i === 3) continue;
    const a0 = i * STEP + 0.2, a1 = (i + 1) * STEP - 0.2, n = Math.floor((a1 - a0) * 15.3 / 1.02);
    for (let k = 0; k < n; k++) {
      const th = a0 + ((k + 0.5) / n) * (a1 - a0);
      const b = hop(1.02, 0.5, 0.5, 0.05, 1.4).rotateY(th).translate(Math.sin(th) * 15.3, 0.25, Math.cos(th) * 15.3); gach.push(b);
      const c = hop(1.04, 0.07, 0.62, 0.03, 1.4).rotateY(th).translate(Math.sin(th) * 15.3, 0.535, Math.cos(th) * 15.3); nap.push(c);
    }
  }
  const g3 = gopMotGeo(gach); if (g3) group.add(new THREE.Mesh(g3, vatLieu('daXay', [1, 1], { color: 0xe4d9c4 })));
  const g4 = gopMotGeo(nap); if (g4) group.add(new THREE.Mesh(g4, vatLieu('da', [1, 1], { color: 0xdcd5c3 })));
}

const gopMotGeo = gopGeo;
