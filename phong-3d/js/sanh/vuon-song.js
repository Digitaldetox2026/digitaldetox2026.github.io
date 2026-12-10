// Thung lũng "lớn lên": 9 bậc vật trang trí hiện dần theo số hạt (journey/store.js growth()). Chỉ thêm, không bao giờ bớt.
// Vị trí cố định ở khoảng cỏ giữa các lối đi, KHÔNG thêm vật cản, không chắn cửa. Hình gộp theo vật liệu (ít lệnh vẽ), không đèn thật,
// "phát sáng" bằng màu Basic + quầng sáng cộng màu. Chế độ nhẹ giảm bớt đom đóm, bướm, chim.
import * as THREE from 'three';
import { hop, tomau, gopGeo, dat as dich } from './dung.js';
import { POLAR, STEP } from './dat.js';
import { POND_R } from './nuoc.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const R = rng(20261209);
const khoang = (a, b) => a + (b - a) * R();
const ease = (k) => k * k * (3 - 2 * k);
/** Điểm trong khoảng cỏ của "góc" s (0..6, trừ 3 là hướng thác): bán kính r, lệch off (đơn vị STEP) quanh giữa góc. */
const P = (s, r, off = 0) => POLAR(r, (s + 0.5 + off) * STEP);
const GOC = [0, 1, 2, 4, 5, 6];
const MAU_PHONG = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981', '#ec4899', '#ef4444', '#14b8a6'];
const pastel = (hex, k = 0.25) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);

let haloTex = null;
function halo() { // quầng sáng tròn mềm
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  haloTex = new THREE.CanvasTexture(c); haloTex.colorSpace = THREE.SRGBColorSpace; return haloTex;
}
const diem = (n, size, color, opts = {}) => { // đám điểm sáng (cộng màu)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const m = new THREE.PointsMaterial({ map: halo(), size, color, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false, ...opts });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
};
const lamb = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/* ---------- các món ---------- */
function luongHoa() { // luống hoa: gò cỏ, viền đá, 22 bông màu của 7 phòng
  const ps = [tomau(new THREE.CylinderGeometry(0.88, 0.98, 0.2, 14).translate(0, 0.1, 0), '#6f9140')];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ps.push(dich(tomau(hop(0.34, 0.2, 0.24, 0.04, 1.2), '#d8d0bd'), Math.sin(a) * 1.0, 0.1, Math.cos(a) * 1.0, 0, a, 0));
  }
  for (let k = 0; k < 9; k++) { const a = R() * 6.28, d = R() * 0.7; ps.push(dich(tomau(new THREE.ConeGeometry(0.1, 0.34, 4), R() < 0.5 ? '#4f8a3a' : '#5f9a44').translate(0, 0.17, 0), Math.sin(a) * d, 0.2, Math.cos(a) * d)); }
  for (let k = 0; k < 22; k++) {
    const a = R() * 6.28, d = Math.sqrt(R()) * 0.78, x = Math.sin(a) * d, z = Math.cos(a) * d, h = khoang(0.32, 0.62);
    ps.push(dich(tomau(new THREE.CylinderGeometry(0.012, 0.016, h, 4).translate(0, h / 2, 0), '#4c8a3c'), x, 0.2, z));
    ps.push(dich(tomau(new THREE.IcosahedronGeometry(0.085, 0), '#' + pastel(MAU_PHONG[k % 7], 0.22).getHexString()), x, 0.2 + h, z));
  }
  return new THREE.Mesh(gopGeo(ps), lamb());
}
function cayNon() { // thân mảnh + 3 cụm lá
  const ps = [tomau(new THREE.CylinderGeometry(0.06, 0.1, 1.4, 6).translate(0, 0.7, 0), '#7a5a40')];
  [[0, 1.5, 0, 0.62], [0.32, 1.2, 0.1, 0.42], [-0.28, 1.25, -0.12, 0.44]].forEach(([x, y, z, r], i) => {
    ps.push(dich(tomau(new THREE.IcosahedronGeometry(r, 1), i === 0 ? '#6fa84b' : '#82b857'), x, y, z));
  });
  return new THREE.Mesh(gopGeo(ps), lamb());
}
function denDa(vi) { // [thân đá, phần sáng] đã ở toạ độ thế giới
  const da = [], sang = [];
  vi.forEach(({ x, z, ry }) => {
    const mat = (g) => dich(g, x, 0, z, 0, ry, 0);
    da.push(mat(tomau(hop(0.5, 0.16, 0.5, 0.03, 1.2).translate(0, 0.08, 0), '#cdc6b4')));
    da.push(mat(tomau(hop(0.17, 0.62, 0.17, 0.03, 1.2).translate(0, 0.47, 0), '#d6cfbd')));
    da.push(mat(tomau(hop(0.44, 0.12, 0.44, 0.03, 1.2).translate(0, 0.84, 0), '#cdc6b4')));
    da.push(mat(tomau(new THREE.ConeGeometry(0.36, 0.26, 4).rotateY(Math.PI / 4).translate(0, 1.28, 0), '#9a8f7c')));
    sang.push(mat(tomau(hop(0.28, 0.3, 0.28, 0.03, 1.2).translate(0, 1.04, 0), '#ffd98a')));
  });
  return [new THREE.Mesh(gopGeo(da), lamb()), new THREE.Mesh(gopGeo(sang), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false }))];
}

/* ---------- Bộ dựng chính ---------- */
export function taoVuonSong(group, { lite = false } = {}) {
  const stages = [];     // { group, mats:[{m, o}], rise, pops:[Object3D], spot:{x,z}, anim(t,dt) | null, k }
  const mk = (spot, rise = 0) => { const g = new THREE.Group(); g.visible = false; group.add(g); const s = { group: g, mats: [], rise, pops: [], spot, anim: null, k: 0, setLite: null }; stages.push(s); return s; };
  const fadeOf = (s, m) => { m.transparent = true; s.mats.push({ m, o: m.opacity }); return m; };

  // 1 luống hoa (góc 6 gần chỗ bắt đầu, và góc 0)
  { const s = mk({ ...P(6, 9.9, -0.16) }, 0.5);
    for (const [g, off] of [[6, -0.16], [0, 0.16]]) { const m = luongHoa(); const p = P(g, 9.9, off); m.position.set(p.x, 0, p.z); s.group.add(m); }
  }
  // 2 đèn đá: cạnh mỗi lối đi (trừ hai lối sát ghế đá phía thác)
  { const vi = [];
    for (const i of [0, 1, 2, 5, 6]) for (const side of [-1, 1]) {
      const phi = i * STEP, c = POLAR(9.1, phi), px = Math.cos(phi), pz = -Math.sin(phi);
      vi.push({ x: c.x + side * 2.3 * px, z: c.z + side * 2.3 * pz, ry: phi });
    }
    const [da, sang] = denDa(vi), s = mk({ x: vi[0].x, z: vi[0].z }, 1.4);
    s.group.add(da, fadeOf(s, sang.material) && sang);
    const hl = diem(vi.length, 1.1, '#ffd27a'); vi.forEach((v, i) => hl.geometry.attributes.position.setXYZ(i, v.x, 1.05, v.z)); hl.material.opacity = 0.5; fadeOf(s, hl.material);
    s.group.add(hl);
  }
  // 3 đom đóm
  { const N = 40, s = mk({ ...P(0, 11) }), pts = diem(N, 0.16, '#fff1a0', { opacity: 0.95 }); fadeOf(s, pts.material);
    const base = [], ph = [];
    for (let i = 0; i < N; i++) { const p = P(GOC[i % 6], khoang(9.3, 13.2), khoang(-0.3, 0.3)); base.push([p.x, khoang(0.5, 2.8), p.z]); ph.push([R() * 6.28, R() * 6.28, khoang(0.4, 0.9)]); }
    const pos = pts.geometry.attributes.position, col = pts.geometry.attributes.color;
    s.anim = (t) => { for (let i = 0; i < N; i++) { const b = base[i], f = ph[i]; pos.setXYZ(i, b[0] + Math.sin(t * f[2] + f[0]) * 0.7, b[1] + Math.sin(t * f[2] * 1.3 + f[1]) * 0.4, b[2] + Math.cos(t * f[2] + f[1]) * 0.7); const bl = 0.45 + 0.55 * Math.max(0, Math.sin(t * 1.6 + f[0] * 3)); col.setXYZ(i, bl, bl, bl); } pos.needsUpdate = col.needsUpdate = true; };
    s.setLite = (on) => { pts.geometry.setDrawRange(0, on ? 18 : N); };
    s.group.add(pts);
  }
  // 4 cây non
  { const s = mk({ ...P(0, 12.6, 0.27) });
    [[0, 0.27], [2, -0.27], [4, 0.27], [6, -0.27]].forEach(([g, off]) => { const holder = new THREE.Group(), m = cayNon(); const p = P(g, 12.6, off); holder.position.set(p.x, 0, p.z); holder.add(m); s.group.add(holder); s.pops.push(holder); });
  }
  // 5 đàn chim bay vòng
  { const s = mk({ x: 0, z: 0 }), bird = [], mat = new THREE.MeshBasicMaterial({ color: '#f6f1e6', side: THREE.DoubleSide });
    const wing = (sx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.2, 0, 0, -0.2, sx * 0.6, 0.04, -0.02], 3)); g.computeVertexNormals(); return g; };
    const wR = wing(1), wL = wing(-1), bodyG = new THREE.ConeGeometry(0.07, 0.4, 5).rotateX(Math.PI / 2);
    fadeOf(s, mat);
    for (let i = 0; i < 7; i++) { const b = new THREE.Group(), r = new THREE.Mesh(wR, mat), l = new THREE.Mesh(wL, mat); b.add(r, l, new THREE.Mesh(bodyG, mat)); b.scale.setScalar(1.15); s.group.add(b); bird.push({ b, r, l, a: (i / 7) * 6.28, rad: 7 + (i % 3) * 1.6, h: 8 + (i % 4) * 0.8, ph: R() * 6 }); }
    s.anim = (t) => { for (const o of bird) { const a = o.a + t * (0.32 - o.rad * 0.012), nx = Math.sin(a) * o.rad, nz = Math.cos(a) * o.rad; o.b.position.set(nx, o.h + Math.sin(t * 0.8 + o.ph) * 0.5, nz); o.b.rotation.y = a + Math.PI; const f = Math.sin(t * 8 + o.ph) * 0.55; o.r.rotation.z = f; o.l.rotation.z = -f; } };
    s.setLite = (on) => bird.forEach((o, i) => { o.b.visible = !on || i < 4; });
  }
  // 6 cầu vồng mờ phía thác (nằm trước vách núi, không chắn lối)
  { const s = mk({ x: 0, z: -22 });
    ['#e46a6a', '#f0a05a', '#f1d96a', '#7dbb6c', '#6aa8d8', '#7a78c8', '#a97cc0'].forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(16 + i * 0.5, 16.5 + i * 0.5, 72, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      s.mats.push({ m: m.material, o: 0.26 }); m.position.set(0, -2, -27); m.renderOrder = 2; s.group.add(m);
    });
  }
  // 7 bướm + 2 luống hoa nữa
  { const s = mk({ ...P(2, 9.9, -0.16) }, 0.5), buomMat = [], bu = [], quad = new THREE.PlaneGeometry(0.2, 0.15).translate(0.1, 0, 0);
    for (const [g, off] of [[2, -0.16], [4, 0.16]]) { const m = luongHoa(); const p = P(g, 9.9, off); m.position.set(p.x, 0, p.z); s.group.add(m); }
    for (let i = 0; i < 8; i++) {
      const m = new THREE.MeshBasicMaterial({ color: pastel(MAU_PHONG[i % 7], 0.35), side: THREE.DoubleSide }); buomMat.push(m);
      const b = new THREE.Group(), w1 = new THREE.Mesh(quad, m), w2 = new THREE.Mesh(quad, m); w2.scale.x = -1; b.add(w1, w2); b.scale.setScalar(1.3); s.group.add(b);
      const c = P([6, 0, 2, 4][i % 4], 9.9, i % 2 ? 0.16 : -0.16);
      bu.push({ b, w1, w2, cx: c.x, cz: c.z, ph: R() * 6.28, sp: khoang(0.3, 0.6) });
    }
    s.anim = (t) => { for (const o of bu) { const a = t * o.sp + o.ph; o.b.position.set(o.cx + Math.sin(a) * 1.6, 0.9 + Math.sin(a * 1.7) * 0.4, o.cz + Math.cos(a * 1.3) * 1.6); o.b.rotation.y = a + 1.5; const f = Math.sin(t * 16 + o.ph) * 0.9; o.w1.rotation.z = f; o.w2.rotation.z = -f; o.b.rotation.x = 0; } };
    s.setLite = (on) => bu.forEach((o, i) => { o.b.visible = !on || i < 3; });
  }
  // 8 đèn nhỏ treo quanh ba cây lớn
  { const orbs = [], s = mk({ ...P(2, 11.4) });
    for (const g of [0, 2, 5]) {
      const c = P(g, 11.4);
      for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.28 + R() * 0.4, d = khoang(1.5, 2.3); orbs.push({ x: c.x + Math.sin(a) * d, y: khoang(2.6, 4.8), z: c.z + Math.cos(a) * d }); }
    }
    const geo = gopGeo(orbs.map((o) => dich(tomau(new THREE.SphereGeometry(0.13, 8, 6), '#ffe9a8'), o.x, o.y, o.z)));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false })); fadeOf(s, m.material); s.group.add(m);
    const hl = diem(orbs.length, 0.7, '#ffd27a'); orbs.forEach((o, i) => hl.geometry.attributes.position.setXYZ(i, o.x, o.y, o.z)); hl.material.opacity = 0.55; fadeOf(s, hl.material); s.group.add(hl);
  }
  // 9 hạt sáng bay lên từ hồ
  { const N = 36, s = mk({ x: 0, z: 0 }), pts = diem(N, 0.34, '#ffe08a'); fadeOf(s, pts.material);
    const o = Array.from({ length: N }, () => ({ a: R() * 6.28, d: Math.sqrt(R()) * POND_R * 0.85, v: khoang(0.5, 1.0), ph: R() * 5 }));
    const pos = pts.geometry.attributes.position, col = pts.geometry.attributes.color;
    s.anim = (t) => { o.forEach((q, i) => { const life = ((t * q.v + q.ph) % 5) / 5; pos.setXYZ(i, Math.sin(q.a + t * 0.2) * q.d, 0.4 + life * 5, Math.cos(q.a + t * 0.2) * q.d); const b = Math.sin(life * Math.PI); col.setXYZ(i, b, b, b); }); pos.needsUpdate = col.needsUpdate = true; };
    s.setLite = (on) => pts.geometry.setDrawRange(0, on ? 16 : N);
    s.group.add(pts);
  }

  /* hiệu ứng nhỏ: toả hạt sáng quanh một điểm (khi làm xong lời hẹn) */
  const BN = 36, burstPts = diem(BN, 0.4, '#ffe9a0'), bv = Array.from({ length: BN }, () => [0, 0, 0]); let burstT = -1, bx = 0, bz = 0;
  burstPts.visible = false; group.add(burstPts);

  let stage = 0, liteNow = lite;
  const apply = (s, k) => {
    const e = ease(Math.min(1, Math.max(0, k)));
    s.group.visible = k > 0.001; s.group.position.y = -s.rise * (1 - e);
    s.mats.forEach(({ m, o }) => { m.opacity = o * e; });
    s.pops.forEach((p) => p.scale.setScalar(0.02 + 0.98 * e));
    s.k = k;
  };
  stages.forEach((s) => apply(s, 0));

  return {
    stages: stages.length,
    get stage() { return stage; },
    spot: (i) => (stages[i - 1] ? stages[i - 1].spot : null),
    /** Đặt bậc. instant = hiện ngay; không thì các bậc mới mọc dần trong ~2,5 giây. */
    setStage(n, instant = true) {
      n = Math.max(0, Math.min(stages.length, n | 0));
      stages.forEach((s, i) => { if (i < n) { if (instant) apply(s, 1); else if (s.k < 1 && !s.growing) s.growing = true; } else { s.growing = false; apply(s, 0); } });
      stage = n;
    },
    burst(x, z) { bx = x; bz = z; burstT = 0; burstPts.visible = true; for (const v of bv) { const a = R() * 6.28, sp = khoang(0.6, 2.4); v[0] = Math.cos(a) * sp; v[1] = khoang(1.2, 3.2); v[2] = Math.sin(a) * sp; } },
    setLite(on) { liteNow = on; stages.forEach((s) => s.setLite && s.setLite(on)); },
    update(t, dt) {
      for (const s of stages) {
        if (s.growing) { const k = Math.min(1, s.k + dt / 2.5); apply(s, k); if (k >= 1) s.growing = false; }
        if (s.anim && s.group.visible) s.anim(t, dt);
      }
      if (burstT >= 0) {
        burstT += dt; const pos = burstPts.geometry.attributes.position, col = burstPts.geometry.attributes.color, f = Math.max(0, 1 - burstT / 2.2);
        for (let i = 0; i < BN; i++) { const v = bv[i]; pos.setXYZ(i, bx + v[0] * burstT * 0.8, 1.0 + v[1] * burstT - 1.6 * burstT * burstT, bz + v[2] * burstT * 0.8); col.setXYZ(i, f, f, f); }
        pos.needsUpdate = col.needsUpdate = true;
        if (burstT > 2.2) { burstT = -1; burstPts.visible = false; }
      }
      void liteNow;
    },
  };
}
