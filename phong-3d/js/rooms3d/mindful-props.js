// Nội thất chòi gỗ phòng Chánh niệm. Mỗi món đồ chạm được = một lựa chọn (không có khung chữ):
// gối/ghế/vòng tròn đứng = tư thế; 3 viên đá = số phút; vỏ ốc/lá/giọt nước/đá trơn = cảnh; quả cầu = bắt đầu thở;
// 2 khung ảnh = thiền có hướng dẫn; màn hình = tạm dừng; micro = thu giọng nhắc.
import * as THREE from 'three';
import { loadTexture } from '../assets.js';
import { mat, label, proxy, go, vai, glow, lightPool } from './parts.js';
import { vatLieu, hopBo, bongMem } from '../real/vatlieu.js';

const HALF = 8;
export const POSTS = { 'xep-bang': { x: 3.0, z: -2.3, pose: 'sit' }, ghe: { x: 4.5, z: -2.3, pose: 'chair' }, dung: { x: 6.0, z: -2.3, pose: 'stand' } };
const SCENE_LIGHT = { bien: 0xffc6a8, rung: 0xbfe8b0, mua: 0xb4c6d6, yen: 0x9fd6cc };
export const ORB_AT = { x: 0, y: 1.5, z: -3.4 };

/**
 * Dựng nội thất. sel = lựa chọn hiện tại; on = hàm xử lý khi chạm.
 * Trả về { update(t), setBreath(e), orb, group, obstacles }.
 */
export function buildMindfulProps({ built, ctx, sel, on }) {
  const group = built.group, picker = ctx.picker, obstacles = [];
  const c = built.center;
  const addObs = (x, z, r) => { const o = { x: c.x + x, z: c.z + z, r }; built.obstacles.push(o); obstacles.push(o); };

  // ẩn các món mặc định của phòng chung (bệ, quả tinh thể, thảm, bảng tên); bỏ vật cản của bệ
  for (const k of ['shape', 'pedestal', 'rug', 'sign', 'ceiling', 'skylight']) built.parts[k].visible = false;   // trần gỗ kín dựng riêng bên dưới
  const i = built.obstacles.indexOf(built.parts.pedObstacle); if (i >= 0) built.obstacles.splice(i, 1);

  /* trần gỗ kín với xà ngang, đèn lồng giấy (sàn, tường, cửa sổ dùng vỏ phòng chung) */
  const beamM = go(0xb48a62, [1, 1]);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(Math.PI / 2), vatLieu('go', [6, 6], { color: new THREE.Color(0xb08560).multiplyScalar(1.5), emissive: 0x6a4a2a, emissiveIntensity: 0.95, side: THREE.DoubleSide }));
  ceil.position.y = 4.2; group.add(ceil);
  for (let k = -3; k <= 3; k++) { const b = new THREE.Mesh(hopBo(0.28, 0.28, 16, 0.02), beamM); b.position.set(k * 2.5, 4.06, 0); group.add(b); }
  for (const z of [-7.8, 7.8]) { const b = new THREE.Mesh(hopBo(16, 0.28, 0.28, 0.02), beamM); b.position.set(0, 4.06, z); group.add(b); }
  const lanternM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
  const lanterns = [];
  for (const [x, z] of [[-4.5, -2], [4.5, -2], [0, 3]]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), lanternM); l.scale.y = 1.25; l.position.set(x, 3.5, z); group.add(l);
    const capM = vatLieu('goToi', [1, 1]);
    for (const y of [3.18, 3.82]) { const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10), capM); cp.position.set(x, y, z); group.add(cp); }
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4), capM); cord.position.set(x, 4.0, z); group.add(cord);
    const hl = glow(0xffc27a, 1.6, 0.45); hl.position.set(x, 3.5, z); group.add(hl); lanterns.push(hl);
    const lp = lightPool(0xffc88a, 1.8, 0.14); lp.position.set(x, 0.03, z); group.add(lp);
  }
  // KHÔNG dùng PointLight (tụt ~14 fps): ánh ấm và ánh màn hình là vầng sáng giả cộng màu
  const warm = { intensity: 2.4 };
  const screenGlow = glow(0xbfe3c8, 9, 0.3); screenGlow.position.set(0, 2.4, -7.2); group.add(screenGlow);
  const screenLight = { color: screenGlow.material.color, set intensity(v) { screenGlow.material.opacity = 0.2 * v; }, get intensity() { return screenGlow.material.opacity / 0.2; } };
  const screenPool = lightPool(0xbfe3c8, 3.5, 0.12); screenPool.position.set(0, 0.03, -5.2); group.add(screenPool);

  /* khung ảnh bìa video (chạm = xem thiền có hướng dẫn) */
  const videos = ctx.data.mindful.room.videos;
  videos.map((v, idx) => {
    const g = new THREE.Group(); g.position.set(idx ? 5.6 : -5.6, 2.4, -HALF + 0.14); group.add(g);
    const frame = new THREE.Mesh(hopBo(2.6, 1.6, 0.12, 0.03), go(0xc89a6a)); g.add(frame);
    const pm = new THREE.MeshBasicMaterial({ color: 0xdddddd, toneMapped: false });
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.33), pm); pic.position.z = 0.07; g.add(pic);
    loadTexture(v.cover).then((t) => { if (t) { pm.map = t; pm.color.set(0xffffff); pm.needsUpdate = true; } });
    const cap = label('▶ ' + v.label, 2.3); cap.position.set(0, -1.05, 0.07); g.add(cap);
    picker.register({ object: g, reach: 18, haloAt: [0, 0, 0.3], haloSize: 3.2, selected: () => sel.video === idx, onTap: () => on.poster(idx) });
  });

  /* màn hình: chạm để tạm dừng/tiếp tục (khi có video) */
  const screenHit = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
  screenHit.position.set(0, 2.45, -HALF + 0.2); group.add(screenHit);
  picker.register({ object: screenHit, reach: 18, halo: false, onTap: () => on.screen() });

  /* tư thế: gối / ghế / vòng tròn đứng (Reset ngồi ở đúng chỗ đã chọn) */
  const tag = (name, x, z, y = 1.15, dz = 0.9) => { const l = label(name, 1.15); l.position.set(x, y, z + dz); group.add(l); };
  const cushion = new THREE.Group(); cushion.position.set(POSTS['xep-bang'].x, 0, POSTS['xep-bang'].z);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 0.14, 28), vai('#d98a6c')); b.position.y = 0.08;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 12), vai('#e9a98d')); top.scale.set(1, 0.24, 1); top.position.y = 0.15;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 28).rotateX(Math.PI / 2), vai('#c97a5d')); ring.position.y = 0.09;
    cushion.add(b, top, ring, bongMem(1.8, 1.8, 0.5), proxy(0.8, 0.2)); }
  const chair = new THREE.Group(); chair.position.set(POSTS.ghe.x, 0, POSTS.ghe.z);
  { const wd = go(0xd9b48a), seat = new THREE.Mesh(hopBo(0.85, 0.07, 0.85, 0.025), wd); seat.position.y = 0.4; chair.add(seat);
    for (const [lx, lz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.4, 8), wd); l.position.set(lx, 0.2, lz); chair.add(l); }
    const back = new THREE.Mesh(hopBo(0.85, 0.55, 0.05, 0.02), wd); back.position.set(0, 0.74, 0.4); back.rotation.x = -0.08; chair.add(back);
    for (const x of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), wd); l.position.set(x, 0.62, 0.4); chair.add(l); }
    chair.add(bongMem(1.5, 1.5, 0.5), proxy(0.8, 0.5)); }
  const ring = new THREE.Group(); ring.position.set(POSTS.dung.x, 0, POSTS.dung.z);
  { const r = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 32).rotateX(Math.PI / 2), mat(0x34d399, 0.6, { emissive: 0x34d399, emissiveIntensity: 0.3 })); r.position.y = 0.04;
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbbf7d0, transparent: true, opacity: 0.55 })); d.position.y = 0.025; ring.add(r, d, proxy(0.9, 0.3)); }
  group.add(cushion, chair, ring);
  tag('Ngồi xếp bằng', POSTS['xep-bang'].x, POSTS['xep-bang'].z, 0.28, 1.4); tag('Ngồi ghế', POSTS.ghe.x, POSTS.ghe.z, 0.28, 1.4); tag('Đứng', POSTS.dung.x, POSTS.dung.z, 0.28, 1.4);
  [['xep-bang', cushion], ['ghe', chair], ['dung', ring]].forEach(([id, o]) => picker.register({
    object: o, reach: 18, haloAt: [0, 0.5, 0], haloSize: 1.7, selected: () => sel.posture === id, onTap: () => on.posture(id),
  }));

  /* 3 viên đá ghi số phút */
  const stoneRow = [1, 3, 5].map((m, k) => {
    const x = -3.0 - k * 1.5, z = -2.3, g = new THREE.Group(); g.position.set(x, 0, z);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.24, 20), vatLieu('da', [1, 1])); st.position.y = 0.12; g.add(bongMem(1.4, 1.4, 0.5));
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cg = cv.getContext('2d');
    cg.fillStyle = '#b9b4a8'; cg.beginPath(); cg.arc(64, 64, 62, 0, 6.283); cg.fill();
    cg.fillStyle = '#5a564c'; cg.font = '700 64px "Be Vietnam Pro", system-ui, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText(String(m), 64, 58);
    cg.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif'; cg.fillText('phút', 64, 98);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.44, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.45 })); top.position.y = 0.245;
    g.add(st, top, proxy(0.65, 0.25)); group.add(g);
    picker.register({ object: g, reach: 18, haloAt: [0, 0.5, 0], haloSize: 1.3, selected: () => sel.min === m, onTap: () => on.minutes(m) });
    return g;
  });
  tag('Số phút', -4.5, -2.3, 0.28, 1.4); void stoneRow;

  /* bàn gỗ thấp có 4 món để chọn cảnh + micro */
  const table = new THREE.Mesh(hopBo(5.8, 0.08, 1.0, 0.03), go(0xe0b88a, [3, 1])); table.position.set(-4.0, 0.5, 1.4); group.add(table);
  for (const lx of [-2.7, 2.7]) for (const lz of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.46, 10), go(0xb48560)); l.position.set(-4.0 + lx, 0.23, 1.4 + lz); group.add(l); }
  { const tb = bongMem(6.6, 1.9, 0.5); tb.position.set(-4.0, 0.014, 1.4); group.add(tb); }
  [-2.2, -3.6, -5.0, -6.2].forEach((x) => addObs(x, 1.4, 0.55));
  const item = (id, x, build, name) => {
    const g = new THREE.Group(); g.position.set(x, 0.56, 1.4); build(g); g.add(proxy(0.42, 0.25)); group.add(g);
    const l = label(name, 0.8); l.position.set(0, 0.95, 0.05); g.add(l);
    picker.register({ object: g, reach: 18, haloAt: [0, 0.25, 0], haloSize: 1.0, selected: () => sel.scene === id, onTap: () => on.scene(id) });
  };
  item('bien', -6.3, (g) => { const s = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 10), mat(0xf1c9a5, 0.5)); s.rotation.z = 1.2; s.position.y = 0.2; const sp = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 14), mat(0xe9b48c, 0.5)); sp.position.set(0.1, 0.22, 0); g.add(s, sp); }, 'Biển');
  item('rung', -5.4, (g) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mat(0x4ade80, 0.6)); l.scale.set(1, 0.12, 0.6); l.position.y = 0.2; l.rotation.z = 0.25; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35), mat(0x2f8f4a)); st.rotation.z = 1.2; st.position.set(-0.28, 0.14, 0); g.add(l, st); }, 'Rừng');
  item('mua', -4.5, (g) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0x60a5fa, 0.2)); d.position.y = 0.22; const t = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 14), mat(0x60a5fa, 0.2)); t.position.y = 0.5; g.add(d, t); }, 'Mưa');
  item('yen', -3.6, (g) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mat(0xe5e7eb, 0.3)); p.scale.set(1, 0.55, 0.8); p.position.y = 0.15; g.add(p); }, 'Im lặng');
  { // micro thu giọng nhắc (nội dung thiết lập nằm trong khung tham khảo)
    const g = new THREE.Group(); g.position.set(-2.25, 0.56, 1.4);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 0.3, 10), mat(0x444a55, 0.4)); st.position.y = 0.15;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(0x222831, 0.4)); hd.position.y = 0.38; g.add(st, hd, proxy(0.35, 0.25)); group.add(g);
    const l = label('Giọng của bạn', 0.8); l.position.set(0, 1.2, 0.05); g.add(l);
    picker.register({ object: g, reach: 18, haloAt: [0, 0.3, 0], haloSize: 0.9, onTap: () => on.mic() });
  }
  tag('Chọn cảnh', -4.9, 1.4, 2.15);

  /* quả cầu thở: chạm để bắt đầu */
  const orbG = new THREE.Group(); orbG.position.set(ORB_AT.x, ORB_AT.y, ORB_AT.z); group.add(orbG);
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x34d399, emissiveIntensity: 0.55, roughness: 0.25, transparent: true, opacity: 0.92 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 28, 20), orbMat); orbG.add(orb, proxy(0.9));
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.4 }));
  floorGlow.position.set(ORB_AT.x, 0.03, ORB_AT.z); group.add(floorGlow);
  const orbTag = label('Chạm để tự thở', 1.5); orbTag.position.set(ORB_AT.x, 2.45, ORB_AT.z + 0.1); group.add(orbTag);
  picker.register({ object: orbG, reach: 18, haloAt: [0, 0, 0], haloSize: 2.4, haloColor: 0xa7f3d0, onTap: () => on.orb() });
  addObs(ORB_AT.x, ORB_AT.z, 0.8);

  let breath = -1; // -1 = đang nghỉ (nhấp nhô nhẹ); 0..1 = đang thở theo phiên
  return {
    group, obstacles, orb, floorGlow,
    setBreath(e) { breath = e; },
    setOrbTag(t) { orbTag.visible = !!t; },
    /** Ẩn quả cầu khi chiếu video để không che màn hình. */
    setOrbShown(on) { orbG.visible = on; floorGlow.visible = on; if (on) orbTag.visible = true; },
    /** Ánh sáng ấm nhấp nhô rất nhẹ; ánh màn hình đổi màu theo cảnh/video đang chiếu. */
    updateLight(t, scene, video) {
      warm.intensity = 2.3;
      screenLight.color.lerp(new THREE.Color(video ? 0xd8e2ff : SCENE_LIGHT[scene] ?? 0xffffff), 0.04);
      screenLight.intensity = video ? 1.1 : 1.4;
    },
    update(t) {
      const e = breath < 0 ? 0.5 + 0.5 * Math.sin(t * 1.2) : breath;
      const s = breath < 0 ? 0.78 + 0.08 * e : 0.55 + 0.7 * e;
      orb.scale.setScalar(s); orbG.position.y = ORB_AT.y + (breath < 0 ? Math.sin(t * 0.9) * 0.06 : 0);
      orbMat.emissiveIntensity = 0.4 + 0.45 * e; floorGlow.scale.setScalar(0.7 + 0.8 * s); floorGlow.material.opacity = 0.2 + 0.3 * e;
    },
  };
}
