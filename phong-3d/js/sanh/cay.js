// Cây (thân có vỏ thật, tán là tấm lá có nền trong suốt từ ảnh lá thật), bụi, cỏ, hoa, dương xỉ, bóng râm vẽ sẵn dưới tán.
// Gió lay nhờ lay() của real/nuoc.js (không theo nhịp). Mọi thứ lặp nhiều dùng InstancedMesh để nhẹ cho máy trường.
import * as THREE from 'three';
import * as ve from '../real/ve.js';
import { lay } from '../real/nuoc.js';
import { A, DA } from './anh.js';
import { rai } from './dung.js';
import { caoDat } from './dat.js';

const NANG = [0.85, 0.53];   // hướng nắng trên mặt phẳng ngang (x, z): lá phía này sáng hơn

export function taoCay(r, uTime) {
  const boXanh = ve.boLa(A['la-xanh']), boVang = ve.boLa(A['la-vang'], [150, 72, 0]);
  const MAP = { xanh: ve.cumLa(THREE, r, boXanh, boVang, 0.01), xanh2: ve.cumLa(THREE, r, boXanh, boVang, 0.06), vang: ve.cumLa(THREE, r, boVang, boXanh, 0.25) };
  const mapVo = ve.anhThat(THREE, A.vo);
  const goCay = new THREE.MeshLambertMaterial({ map: mapVo, color: '#d9ccb8' });
  const cot = new THREE.CylinderGeometry(0.55, 1, 1, 8, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < cot.attributes.uv.count; i++) cot.attributes.uv.setY(i, cot.attributes.uv.getY(i) * 3);
  const laCay = (map, gio) => lay(new THREE.MeshBasicMaterial({ map, alphaTest: 0.38, side: THREE.DoubleSide }), uTime, { gio });
  const { clamp } = THREE.MathUtils;

  const gan = { xanh: [], xanh2: [], vang: [], than: [], canh: [], bong: [] };     // cây gần: luôn hiện
  const xa = { xanh: [], xanh2: [], vang: [], than: [], bong: [] };               // rừng xa: giảm ở chế độ nhẹ
  const dsCay = [], dsDa = [];                                                    // [x,z,h,rong] cho lá rơi; điểm cho tiếng chim

  function tanLa(list, [cx, cy, cz], rx, ry, rz, n, co0, co1) {
    for (let i = 0; i < n; i++) {
      const u = r.khoang(-1, 1), a = r() * 6.28, k = 0.45 + 0.55 * Math.sqrt(r()), v = Math.sqrt(1 - u * u);
      const ox = Math.cos(a) * v * k * rx, oz = Math.sin(a) * v * k * rz;
      const sang = clamp(0.7 + u * 0.28 + (ox * NANG[0] + oz * NANG[1]) / (rx + 0.01) * 0.13 + r.khoang(-0.1, 0.1), 0.34, 1), s = r.khoang(co0, co1);
      list.push({ p: [cx + ox, cy + u * k * ry, cz + oz], q: [r() < 0.55 ? r.khoang(-1.5, 1.5) : r.khoang(-0.7, 0.7), r() * 6.28, r.khoang(-0.6, 0.6)], s: [s * 1.1, s * 1.1, s], mau: [sang, sang, sang * 0.95] });
    }
  }
  /** Một cây. loai 'xanh' | 'xanh2' | 'vang'; h = cao thân; rong = bán kính tán; xaCay = cây rừng xa (ít lá hơn, không cành). */
  function cay(x, z, { h = 4.2, rong = 2.5, loai = 'xanh', xaCay = false, y = null } = {}) {
    const y0 = y ?? caoDat(x, z), B = xaCay ? xa : gan, day = 0.1 + h * 0.03;
    B.than.push({ p: [x, y0 - 0.15, z], q: [r.khoang(-0.06, 0.06), r() * 6, r.khoang(-0.06, 0.06)], s: [day, h + 0.3, day] });
    const soCum = xaCay ? 3 : 4, ban = rong * 0.5, list = B[loai];
    for (let k = 0; k < soCum; k++) {
      const a = (k / soCum) * 6.28 + r.khoang(-0.4, 0.4), d = ban * r.khoang(0.75, 1.1);
      const lx = x + Math.cos(a) * d, lz = z + Math.sin(a) * d, ly = y0 + h + r.khoang(-0.1, 0.7) + 0.5;
      if (!xaCay) { const dx = lx - x, dy = ly - 0.4 - (y0 + h * 0.7), dz = lz - z, dai = Math.hypot(dx, dy, dz); B.canh.push({ p: [x, y0 + h * 0.7, z], q: [Math.acos(dy / dai), Math.atan2(dx, dz), 0], s: [day * 0.5, dai, day * 0.5] }); }
      tanLa(list, [lx, ly, lz], rong * 0.62, rong * 0.46, rong * 0.62, xaCay ? 13 : 18, rong * 0.5, rong * 0.9);
    }
    tanLa(list, [x, y0 + h + rong * 0.6, z], rong * 0.62, rong * 0.42, rong * 0.62, xaCay ? 12 : 16, rong * 0.5, rong * 0.85);
    const cao = h + rong * 0.5, bk = rong * 2.5;                                    // bóng râm vẽ sẵn, lệch xa nắng
    B.bong.push({ p: [x - NANG[0] * cao * 0.45, y0 + 0.03, z - NANG[1] * cao * 0.45], s: [bk, 1, bk * 0.9], q: [0, r() * 6.28, 0] });
    if (!xaCay) { dsCay.push([x, z, h, rong]); if (dsDa.length < 14) dsDa.push({ x, y: y0 + h + 1, z }); }
  }

  /** Bụi cây thấp (cụm tấm lá sát đất). */
  function bui(x, z, k = 1, y0 = null) {
    const y = y0 ?? caoDat(x, z), loai = r() < 0.7 ? 'xanh' : 'xanh2';
    tanLa(gan[loai], [x, y + 0.45 * k, z], 0.75 * k, 0.42 * k, 0.75 * k, 15, 0.45 * k, 0.8 * k);
  }

  /* ----- cỏ, hoa, dương xỉ: dựng sau khi biết chỗ cấm ----- */
  const chum = (() => {
    const pos = [], uv = [], idx = [], nor = [];
    [0, Math.PI / 2].forEach((a, k) => {
      const c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5;
      pos.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      for (let i = 0; i < 4; i++) nor.push(0, 1, 0);
      const o = k * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o, o + 2, o + 1, o + 2, o + 3, o + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  })();
  const anhHoa = (mau, nhuy) => ve.anh(THREE, 256, 256, (g) => {
    const bong = (x, y, bk, m) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + x; g.fillStyle = m; g.beginPath(); g.ellipse(x + Math.cos(a) * bk * 0.6, y + Math.sin(a) * bk * 0.6, bk * 0.66, bk * 0.4, a, 0, 7); g.fill(); } g.fillStyle = nhuy; g.beginPath(); g.arc(x, y, bk * 0.28, 0, 7); g.fill(); };
    for (let i = 0; i < 26; i++) {
      const x = 128 + r.khoang(-95, 95), y = r.khoang(40, 190);
      g.strokeStyle = '#47602a'; g.lineWidth = r.khoang(2, 4); g.beginPath(); g.moveTo(128 + r.khoang(-40, 40), 256); g.quadraticCurveTo((x + 128) / 2, (y + 256) / 2, x, y); g.stroke();
      g.fillStyle = r.chon(['#4d6b2a', '#61822f', '#3d5724']); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + r.khoang(-22, 22), y + r.khoang(20, 80), r.khoang(8, 17), r.khoang(3, 7), r.khoang(-1, 1), 0, 7); g.fill(); }
      bong(x, y, r.khoang(9, 17), r.chon(mau));
    }
  });
  const loaiHoa = [anhHoa(['#ffffff', '#fff1f6'], '#d94f86'), anhHoa(['#b268d6', '#8f55c4', '#d59be8'], '#ffe27a'), anhHoa(['#ffcf2e', '#ffaa1f'], '#8a3d0a')];

  const lites = [];   // [{ mesh, full, lite }] cho chế độ nhẹ
  /**
   * Dựng mọi thứ đã khai báo vào group.
   * coDiem: danh sách điểm cỏ [{x,z,xa?}]; hoaDiem: [{x,z,k}]; xiDiem: [{x,z,s,k}]
   */
  function xong(group, { coGan = [], coXa = [], hoaDiem = [], xiDiem = [] } = {}) {
    const them = (m, full, lite) => { lites.push({ mesh: m, full, lite }); return m; };
    // thân + cành
    rai(cot, goCay, gan.than, group); if (gan.canh.length) rai(cot, goCay, gan.canh, group);
    const xt = rai(cot, goCay, xa.than, group); them(xt, xa.than.length, Math.round(xa.than.length * 0.3));
    const geoLa = new THREE.PlaneGeometry(1, 1);
    for (const k of ['xanh', 'xanh2', 'vang']) {
      if (gan[k].length) rai(geoLa, laCay(MAP[k], 0.045), gan[k], group);
      if (xa[k].length) { const m = rai(geoLa, laCay(MAP[k], 0.03), xa[k], group); them(m, xa[k].length, Math.round(xa[k].length * 0.3)); }
    }
    // bóng râm
    const bongMat = new THREE.MeshBasicMaterial({ map: ve.quang(THREE, 'rgba(10,24,6,.5)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    rai(plane, bongMat, gan.bong, group).renderOrder = 1;
    const bx = rai(plane, bongMat, xa.bong, group); bx.renderOrder = 1; them(bx, xa.bong.length, Math.round(xa.bong.length * 0.3));
    // bụi + cỏ
    const mapCo = ve.coCo(THREE, r, false);
    const matCo = lay(new THREE.MeshLambertMaterial({ map: mapCo, alphaTest: 0.35, color: '#bdf585', emissive: '#8fb85a', emissiveMap: mapCo, emissiveIntensity: 0.9, side: THREE.DoubleSide }), uTime, { gio: 0.03, theoCao: true });
    const mk = (pts, ngoai) => pts.map((p) => {
      const m = ngoai ? r.khoang(1.0, 1.35) : r.khoang(0.85, 1.2), y = caoDat(p.x, p.z);
      return { p: [p.x, y - 0.02, p.z], q: [0, r() * 6.28, 0], s: [ngoai ? r.khoang(0.7, 1.2) : r.khoang(0.35, 0.6), ngoai ? r.khoang(0.2, 0.5) : r.khoang(0.16, 0.34), ngoai ? r.khoang(0.7, 1.2) : r.khoang(0.35, 0.6)], mau: [m, m, m * 0.85] };
    });
    them(rai(chum, matCo, mk(coGan, false), group), coGan.length, Math.round(coGan.length * 0.3));
    them(rai(chum, matCo, mk(coXa, true), group), coXa.length, Math.round(coXa.length * 0.25));
    // hoa
    loaiHoa.forEach((map, k) => {
      const ds = hoaDiem.filter((h) => h.k === k).map((h) => { const s = r.khoang(0.3, 0.6), m = r.khoang(0.9, 1.1); return { p: [h.x, caoDat(h.x, h.z) - 0.02, h.z], q: [0, r() * 6.28, 0], s: [s, s * r.khoang(0.8, 1.15), s], mau: [m, m, m] }; });
      if (ds.length) them(rai(chum, lay(new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18, side: THREE.DoubleSide }), uTime, { gio: 0.05, theoCao: true }), ds, group), ds.length, Math.round(ds.length * 0.4));
    });
    // dương xỉ (mô hình thật cắt viền)
    const mapXi = ve.anhThat(THREE, A.duongxi), matXi = laCay(mapXi, 0.02);
    (DA.duongxi || []).forEach((kk, i) => {
      const ds = xiDiem.filter((x, j) => j % (DA.duongxi.length) === i).map((x) => { const m = r.khoang(0.85, 1.2); return { p: [x.x, caoDat(x.x, x.z), x.z], q: [0, r() * 6.28, 0], s: [x.s, x.s, x.s], mau: [m, m, m * 0.92] }; });
      if (!ds.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(kk.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(kk.uv, 2)); g.setIndex(kk.i);
      them(rai(g, matXi, ds, group), ds.length, Math.round(ds.length * 0.4));
    });
  }
  return {
    cay, bui, xong, dsCay, dsDa, boVang,
    setLite(on) { for (const l of lites) l.mesh.count = on ? l.lite : l.full; },
  };
}
