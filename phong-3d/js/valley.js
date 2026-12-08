// Sảnh "Thung lũng hồi phục": thác nước + vách đá, suối chảy về hồ giữa quảng trường, cây thật, cỏ, hoa, đá, ghế đá nhìn ra thác, chim bay xa.
// Dựng theo skill mo-hinh-3d-chan-that: một màu sương, vòm trời bằng ảnh, đất có vân, đá và vách ảnh thật, bóng râm vẽ sẵn (không bật shadowMap).
// Các phần nằm trong world/js/sanh/. Cấu trúc sảnh (quảng trường tròn, 7 tòa nhà) giữ nguyên, xem lobby.js.
// Cơ sở chọn nước + cây + chim + chỗ ngồi an toàn: docs/KE_HOACH_TRAI_NGHIEM_CHUA_LANH.md mục 1-2.
import * as THREE from 'three';
import { textPlane } from './scene.js';
import { hopBo, bongMem, vanThat } from './real/vatlieu.js';
import * as ve from './real/ve.js';
import { A, DA } from './sanh/anh.js';
import { rai, hop, gopMot } from './sanh/dung.js';
import { taoTroi, taoSong } from './sanh/troi.js';
import { taoDat, caoDat, trenLoi, STEP, POLAR, PAVE_R } from './sanh/dat.js';
import { taoVach, taoThac, FALL_Z, FACE_Z, zf, caoVach } from './sanh/vach.js';
import { taoHo, taoSuoi, taoBui, suoiX, SUOI, POND_R, POOL } from './sanh/nuoc.js';
import { taoCay } from './sanh/cay.js';

export { POND_R, FALL_Z };
const NANG = [16, 22, 10];   // hướng tới mặt trời (nắng sáng chếch từ đông-bắc)

export function buildValley({ group, obstacles }) {
  const r = ve.taoNgauNhien(2026);
  const uTime = { value: 0 };
  const troi = taoTroi(r);
  taoDat(r, group);
  taoVach(group); taoThac(group, uTime);

  /* ----- nước: hồ chân thác, suối, hồ giữa quảng trường ----- */
  taoHo(group, uTime, { x: POOL.x, z: POOL.z, r: POOL.r, nang: NANG });
  taoSuoi(group, uTime);
  taoBui(group, uTime, r);
  taoHo(group, uTime, { x: 0, z: 0, r: POND_R, nang: NANG });
  obstacles.push({ x: 0, z: 0, r: POND_R + 0.2 });

  /* ----- đá mô hình thật (da-moc, da-tang) rải bằng InstancedMesh ----- */
  const anhMoc = ve.anhThat(THREE, A['da-moc']), anhTang = ve.anhThat(THREE, A['da-tang']); anhMoc.flipY = anhTang.flipY = false;
  const matMoc = new THREE.MeshLambertMaterial({ map: anhMoc, color: '#e4ece4', emissive: '#59645c', emissiveMap: anhMoc });
  const matTang = new THREE.MeshLambertMaterial({ map: anhTang, color: '#ffffff', emissive: '#6a7060', emissiveMap: anhTang });
  const hinhDa = (k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.uv, 2)); g.setIndex(k.i); return g; };
  const mocIdx = [0, 2, 4].filter((i) => DA['da-moc'][i]);
  const mocList = mocIdx.map(() => []), tangList = [];
  const dat = (x, z, s, cao = 1, y = null, hang = null) => {
    const m = r.khoang(0.75, 1.05), it = { p: [x, y ?? caoDat(x, z) - s * 0.12, z], q: [r.khoang(-0.12, 0.12), r() * 6.28, r.khoang(-0.12, 0.12)], s: [s, s * cao, s], mau: [m, m, m] };
    (hang || mocList[Math.floor(r() * mocList.length)] || []).push(it);
  };
  for (let i = 0; i < 17; i++) { // vành hồ giữa, chừa khe cho suối chảy vào ở hướng nam
    const a = (i / 17) * 6.283; if (Math.abs(Math.atan2(Math.sin(a), -Math.cos(a))) < 0.28) continue;
    dat(Math.sin(a) * (POND_R + 0.08), Math.cos(a) * (POND_R + 0.08), r.khoang(0.38, 0.6), r.khoang(0.7, 1), 0);
  }
  for (let z = SUOI.z1 - 1.0; z > SUOI.z0 - 0.5; z -= r.khoang(1.7, 2.6)) for (const side of [-1, 1]) { // hai bờ suối
    const bx = suoiX(z) + side * r.khoang(1.15, 1.4), s = r.khoang(0.22, 0.42);
    if (Math.abs(bx) < 1.9 && z > -15 && z < -8) continue; // chừa chỗ cho ghế đá
    dat(bx, z, s, r.khoang(0.7, 1.2), caoDat(bx, z) - s * 0.15);
  }
  for (let i = 0; i < 13; i++) { // quanh hồ chân thác: tảng lớn (chừa chỗ suối chảy ra)
    const a = r() * 6.283, d = POOL.r + r.khoang(-0.1, 1.2), px = POOL.x + Math.cos(a) * d, pz = POOL.z + Math.sin(a) * d;
    if (Math.abs(px) < 2 && pz > POOL.z) continue;
    dat(px, pz, r.khoang(0.9, 1.6), r.khoang(0.8, 1.3), null, tangList);
  }
  dat(1.5, POND_R + 1.6, 0.5, 1, 0); dat(-1.4, POND_R + 1.8, 0.4, 1, 0); // đá cạnh tấm biển
  [[9.3, 11.2], [-10.6, 8.4], [12.8, -6], [-13.4, -3.4], [5.4, 13.5]].forEach(([x, z]) => { const s = r.khoang(0.55, 0.85); dat(x, z, s, 1, 0, tangList); obstacles.push({ x, z, r: s * 0.8 }); });
  const daMeshes = mocIdx.map((idx, k) => rai(hinhDa(DA['da-moc'][idx]), matMoc, mocList[k], group));
  if (DA['da-tang'][0]) daMeshes.push(rai(hinhDa(DA['da-tang'][0]), matTang, tangList, group));
  const daFull = daMeshes.map((m) => m.count);

  /* ----- tấm biển D-RESET trên hai cột gỗ cạnh hồ, hướng về nơi bắt đầu ----- */
  {
    const bien = new THREE.Group();
    const go = hopBo(0.1, 1.25, 0.1, 0.02), matGo = new THREE.MeshStandardMaterial({ map: vanThat('go'), color: 0x8a6a52, roughness: 0.7 });
    for (const sx of [-0.62, 0.62]) { const c = new THREE.Mesh(go, matGo); c.position.set(sx, 0.62, 0); bien.add(c); }
    const plate = textPlane([{ text: 'D-RESET', size: 92, y: 80 }], '#3b82f6', 400, 150, 1.5); plate.position.set(0, 0.92, 0.07); bien.add(plate);
    const sau = new THREE.Mesh(hopBo(1.62, 0.64, 0.06, 0.02), matGo); sau.position.set(0, 0.92, 0.02); bien.add(sau);
    const sh = bongMem(2.2, 0.9, 0.35); bien.add(sh);
    bien.position.set(0, 0, POND_R + 1.9); group.add(bien);
    obstacles.push({ x: 0, z: POND_R + 1.9, r: 0.9 });
  }

  /* ----- cây ----- */
  const cay = taoCay(r, uTime);
  const loaiCay = ['xanh', 'xanh2', 'xanh', 'vang', 'xanh2', 'xanh', 'xanh2'];
  const gom = (x, z, o) => { cay.cay(x, z, o); obstacles.push({ x, z, r: 0.5 }); };
  for (let i = 0; i < 7; i++) {
    if (i === 3) continue; // hướng nam: để trống cho suối và ghế
    const p = POLAR(11.4, (i + 0.5) * STEP); gom(p.x, p.z, { h: 4.4 + r() * 0.5, rong: 2.5 + r() * 0.3, loai: loaiCay[i] });
  }
  gom(-4.3, -12.4, { h: 4.6, rong: 2.8, loai: 'xanh' }); gom(4.3, -12.4, { h: 4.6, rong: 2.8, loai: 'xanh2' }); // tán mát cho ghế
  for (let i = 0, put = 0; i < 700 && put < 125; i++) { // rừng quanh thung lũng, chừa hành lang trước thác và chỗ khối núi
    const a = r() * 6.283, rr = 26 + r() * 84, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (z < -22 && Math.abs(x) < 15 && rr < 62) continue;
    if (z < -30 && Math.abs(x) < 46 && z > -85) continue;
    cay.cay(x, z, { h: 4.8 + r() * 3, rong: 2.8 + r() * 1.6, loai: r.chon(['xanh', 'xanh2', 'xanh', 'vang']), xaCay: true }); put++;
  }
  for (let i = 0; i < 20; i++) { // cây trên đỉnh khối núi
    const x = r.khoang(-33, 33), s = r.khoang(5, 26); if (Math.abs(x) < 6.5) continue;
    const y = caoVach(x, s); if (y < 6) continue;
    cay.cay(x, zf(x) - s, { h: 3.6 + r() * 2.4, rong: 2.2 + r() * 1.2, loai: r.chon(['xanh', 'xanh2']), xaCay: true, y: y - 0.3 });
  }
  const bui = (x, z, k = 1) => cay.bui(x, z, k);
  for (let i = 0; i < 7; i++) { // bụi thấp dọc chân tường đá giữa các lối
    if (i === 3) continue;
    for (const off of [-0.34, -0.18, 0.18, 0.34]) { const a = (i + 0.5 + off) * STEP, rr = 14.2 + r() * 0.6; bui(Math.sin(a) * rr, Math.cos(a) * rr, 0.8 + r() * 0.5); }
  }
  for (const [x, z] of [[-3.3, -15.2], [3.4, -15.6], [-5.2, -17.4], [5.5, -18], [-2.2, -26], [2.5, -29], [-4, -33], [4.6, -31], [-6, -37], [6.5, -36]]) bui(x, z, 1.0 + r() * 0.5);

  /* ----- cỏ, hoa, dương xỉ (chỗ cấm: lối đi, sàn lát, hồ, suối) ----- */
  const trongSuoi = (x, z) => z < 1 && z > SUOI.z0 - 6 && Math.abs(x - suoiX(z)) < 1.7;
  const coGan = [], coXa = [], hoaDiem = [], xiDiem = [];
  for (let n = 0; n < 12000 && coGan.length < 4200; n++) {
    const rr = Math.sqrt(r()) * 15.1, a = r() * 6.283, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (rr < PAVE_R + 0.3 || trenLoi(x, z) || trongSuoi(x, z)) continue;
    coGan.push({ x, z });
    if (r() < 0.045 && hoaDiem.length < 90) hoaDiem.push({ x: x + 0.1, z: z + 0.1, k: Math.floor(r() * 3) });
  }
  for (let n = 0; n < 6000 && coXa.length < 700; n++) {
    const a = r() * 6.283, rr = 17 + r() * 55, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (rr > 23 && rr < 34) continue;
    if (z < -30 && Math.abs(x) < 46 && z > -85) continue;
    if (z < -20 && Math.abs(x) < 6 && trongSuoi(x, z)) continue;
    coXa.push({ x, z });
  }
  for (let z = SUOI.z1 - 1; z > SUOI.z0; z -= r.khoang(2, 3.4)) { // hoa và dương xỉ dọc bờ suối
    for (const side of [-1, 1]) {
      const x = suoiX(z) + side * r.khoang(1.7, 2.7);
      if (Math.abs(x) < 3.2 && z > -15 && z < -8) continue;
      if (r() < 0.55) hoaDiem.push({ x, z, k: Math.floor(r() * 3) }); else xiDiem.push({ x, z, s: r.khoang(0.55, 1.0) });
    }
  }
  for (let i = 0; i < 12; i++) { const a = r.khoang(0, 6.28); xiDiem.push({ x: POOL.x + Math.cos(a) * (POOL.r + 0.9), z: POOL.z + 0.5 + Math.sin(a) * 2.5, s: r.khoang(0.6, 1.1) }); }
  cay.xong(group, { coGan, coXa, hoaDiem, xiDiem });

  /* ----- ghế đá nhìn ra thác (chạm để ngồi) ----- */
  const benches = [];
  const matDa = new THREE.MeshLambertMaterial({ map: vanThat('da'), color: 0xdad4c4 });
  [[-2.4, -9.6], [2.4, -9.6], [-2.6, -13.0], [2.6, -13.0]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const ps = [
      hop(1.8, 0.1, 0.56, 0.03, 1.2).translate(0, 0.46, 0),
      hop(0.2, 0.42, 0.5, 0.03, 1.2).translate(-0.65, 0.21, 0), hop(0.2, 0.42, 0.5, 0.03, 1.2).translate(0.65, 0.21, 0),
      hop(1.8, 0.3, 0.09, 0.03, 1.2).translate(0, 0.71, 0.27),
    ];
    const m = gopMot(ps, matDa, g); void m;
    g.add(bongMem(2.6, 1.3, 0.42)); group.add(g);
    obstacles.push({ x: x - 0.55, z, r: 0.5 }, { x: x + 0.55, z, r: 0.5 });
    benches.push({ group: g, seat: new THREE.Vector3(x, 0, z + 0.1) });
  });

  /* ----- sống động: chim, bướm, lá rơi ----- */
  const song = taoSong(uTime, r, { nguonLa: cay.dsCay, laRoi: ve.anh(THREE, 128, 128, (g) => { const l = cay.boVang[3]; g.drawImage(l[Math.min(2, l.length - 1)], 2, 19, 124, 93); }), vungBuom: [[8, 9], [-9, 8], [6, 3], [-7, -3]] });
  group.add(song.group);

  const api = {
    sky: troi.sky, benches, treeSpots: cay.dsDa, waterAt: { x: 0, z: FACE_Z + 2 }, seatYaw: 0,
    /** Không còn dùng đá quét và Kenney (lạc tông với ảnh thật); giữ hàm để main.js không phải đổi. */
    async addHeroRocks() { return false; },
    async addDecor() { return false; },
    setLite(on) {
      cay.setLite(on); song.setLite(on);
      daMeshes.forEach((m, i) => { m.count = on ? Math.ceil(daFull[i] * 0.45) : daFull[i]; });
    },
    update(t, dt, camPos) {
      uTime.value = t; troi.update(t, camPos);
    },
  };
  return api;
}
