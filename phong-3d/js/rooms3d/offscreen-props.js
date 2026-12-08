// 6 món đồ chạm được trong vườn: ghế mây + sách giấy, xe đạp, bóng + giày, giá vẽ, thảm picnic, chậu cây + bình tưới.
// Phần đứng yên của mỗi món gộp thành 1-2 lệnh vẽ (kit.gop, tô màu bằng màu đỉnh); phần cử động (bánh xe, trang sách, bóng, nắp giỏ, bình tưới...) để riêng.
// Mỗi món trả về { id, g, play(), update(t, dt) }. Nhãn tên ngắn và chạm vật do offscreen-room.js lo.
import * as THREE from 'three';
import { hopBo, vatLieu } from '../real/vatlieu.js';
import { SPOT, gop, rai, canvasTex, wickerTex, ease, easeOut, VCM } from './offscreen-kit.js';
import { proxy } from './parts.js';

const PI = Math.PI;
const hop = (w, h, d, b = 0.012) => hopBo(w, h, d, b, 1);
const hit = (r, x, y, z) => { const m = proxy(r); m.position.set(x, y, z); return m; };
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);   // mặt trước (-z) của vật nhìn về (dx, dz)

/* ---------- 1. Ghế mây + chồng sách giấy ---------- */
function reading() {
  const g = new THREE.Group(), bag = gop(), wk = new THREE.MeshStandardMaterial({ map: wickerTex(), roughness: 0.85, side: THREE.DoubleSide });
  wk.map.repeat.set(2, 1.2);
  const wood = 0x8a6240;
  bag.add(new THREE.CylinderGeometry(0.27, 0.24, 0.07, 18), wk, 0, 0.4, 0);                                        // mặt ngồi cao 0,4
  bag.add(new THREE.CylinderGeometry(0.36, 0.3, 0.62, 18, 1, true, -PI * 0.58, PI * 1.16), wk, 0, 0.74, 0.02);   // lưng ghế cong
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) bag.tube([x, 0.38, z], [x * 1.25, 0, z * 1.3], 0.022, wood);
  bag.add(new THREE.SphereGeometry(0.25, 14, 8), 0xc7765a, 0, 0.47, -0.02, 0, 0, 0, 1, 0.3, 1);                    // nệm
  bag.add(new THREE.SphereGeometry(0.15, 10, 8), 0xe9d9b6, 0.04, 0.68, 0.2, -0.3, 0, 0.1, 1, 1, 0.45);           // gối tựa
  const sx = 0.78, sz = 0.05;                                                                                      // ghế đẩu + chồng sách
  bag.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), wood, sx, 0.44, sz);
  for (const a of [0.4, 2.5, 4.6]) bag.tube([sx + Math.cos(a) * 0.14, 0.42, sz + Math.sin(a) * 0.14], [sx + Math.cos(a) * 0.19, 0, sz + Math.sin(a) * 0.19], 0.02, wood);
  [[0x6f9fb5, 0.23, 0.04, 0.17, 0.3], [0xc9805f, 0.21, 0.035, 0.16, -0.2], [0x8fb59a, 0.22, 0.045, 0.165, 0.1]].reduce((y, [c, w, h, d, ry]) => {
    bag.add(hop(w, h, d, 0.006), c, sx, y + h / 2, sz, 0, ry); bag.add(hop(w - 0.012, h - 0.012, d - 0.01, 0.003), 0xf3ead4, sx + 0.004, y + h / 2, sz, 0, ry); return y + h;
  }, 0.46);
  // sách mở nằm trên chồng
  const top = 0.46 + 0.04 + 0.035 + 0.045 + 0.012, by = 0.4;
  bag.add(hop(0.24, 0.012, 0.17, 0.004), 0x9a3f3f, sx, top - 0.008, sz, 0, by);
  bag.add(hop(0.115, 0.016, 0.15, 0.003), 0xf6efdc, sx - 0.06 * Math.cos(by), top + 0.004, sz + 0.06 * Math.sin(by), 0, by);
  bag.add(hop(0.115, 0.016, 0.15, 0.003), 0xf6efdc, sx + 0.06 * Math.cos(by), top + 0.004, sz - 0.06 * Math.sin(by), 0, by);
  bag.build(g);
  const flip = new THREE.Group(); flip.position.set(sx, top + 0.013, sz); flip.rotation.y = by; g.add(flip);      // trang lật được (xoay quanh gáy sách)
  const turn = new THREE.Group(); flip.add(turn);
  const page = new THREE.Mesh(new THREE.BoxGeometry(0.113, 0.0025, 0.148), new THREE.MeshStandardMaterial({ color: 0xf6efdc, roughness: 0.95 })); page.position.x = 0.0575; turn.add(page);
  g.add(hit(0.85, 0.35, 0.5, 0));
  let t0 = -1;
  return {
    id: 'sach', g,
    play() { t0 = 0; },
    update(t, dt) {
      if (t0 < 0) return; t0 += dt;
      const k = Math.min(1, t0 / 1.2);
      turn.rotation.z = ease(k) * (PI - 0.04) + Math.sin(ease(k) * PI) * 0.12; turn.position.y = Math.sin(ease(k) * PI) * 0.02;
      if (k >= 1) { t0 = -1; turn.rotation.z = 0; turn.position.y = 0; }   // lật xong thì trang kế lại nằm bên phải (như lật tiếp)
    },
  };
}

/* ---------- 2. Xe đạp dựa cây ---------- */
function bicycle() {
  const g = new THREE.Group(), lean = new THREE.Group(); g.add(lean);
  const frame = 0x2f7f86, dark = 0x23272b, metal = 0xb9bdc3, seat = 0x5a3b26;
  const bag = gop(), bagM = gop();
  const BB = [-0.05, 0.3, 0], S = [-0.22, 0.86, 0], HT = [0.4, 0.8, 0], HB = [0.43, 0.6, 0], RH = [-0.52, 0.34, 0], FH = [0.55, 0.34, 0];
  bag.tube(BB, S, 0.016, frame); bag.tube(S, HT, 0.016, frame); bag.tube(BB, HB, 0.019, frame); bag.tube(HT, HB, 0.02, frame);
  for (const z of [-0.055, 0.055]) { bag.tube(BB, [RH[0], RH[1], z], 0.011, frame); bag.tube(S, [RH[0], RH[1], z], 0.011, frame); bagM.tube(HB, [FH[0], FH[1], z], 0.013, metal); }
  bagM.tube([HT[0] - 0.02, HT[1] + 0.02, 0], [HT[0] - 0.08, 1.0, 0], 0.014, metal);
  bagM.tube([HT[0] - 0.08, 1.0, -0.28], [HT[0] - 0.08, 1.0, 0.28], 0.012, metal);
  for (const z of [-0.3, 0.3]) bag.add(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8).rotateX(PI / 2), dark, HT[0] - 0.08, 1.0, z * 1.03);
  bagM.tube(S, [S[0], S[1] + 0.07, 0], 0.012, metal);
  bag.add(hop(0.27, 0.05, 0.14, 0.02), seat, S[0] - 0.03, S[1] + 0.09, 0);
  bag.add(hop(0.46, 0.02, 0.15, 0.008), dark, -0.6, 0.74, 0);                                                      // giá sau
  for (const z of [-0.07, 0.07]) bag.tube([-0.52, 0.34, z], [-0.6, 0.73, z], 0.008, dark);
  const wk = new THREE.MeshStandardMaterial({ map: wickerTex(), roughness: 0.9, side: THREE.DoubleSide });
  bag.add(new THREE.CylinderGeometry(0.15, 0.12, 0.16, 14, 1, true), wk, HT[0] + 0.1, 1.04, 0);                    // giỏ trước
  bag.build(lean); bagM.build(lean);
  // bánh xe (cử động): lốp + vành + moay-ơ gộp 1 khối, nan hoa là tấm trong suốt
  const spokeM = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { c.strokeStyle = 'rgba(210,214,220,.95)'; c.lineWidth = 1.4; for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); c.stroke(); } }), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  const wheelGeo = (() => { const b = gop(); b.add(new THREE.TorusGeometry(0.33, 0.024, 6, 28), dark); b.add(new THREE.TorusGeometry(0.3, 0.007, 4, 28), metal); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6).rotateX(PI / 2), metal); const [m] = b.build(new THREE.Group()); return m.geometry; })();
  const disc = new THREE.PlaneGeometry(0.6, 0.6);
  const wheels = [RH, FH].map((p) => { const w = new THREE.Group(); w.position.set(...p); lean.add(w); w.add(new THREE.Mesh(wheelGeo, VCM), new THREE.Mesh(disc, spokeM)); return w; });
  const crank = new THREE.Group(); crank.position.set(...BB); lean.add(crank);
  { const b = gop(); b.add(hop(0.17, 0.025, 0.02, 0.006), metal, 0.085, 0, 0.075); b.add(hop(0.17, 0.025, 0.02, 0.006), metal, -0.085, 0, -0.075);
    b.add(hop(0.08, 0.016, 0.1, 0.004), dark, 0.17, 0, 0.12); b.add(hop(0.08, 0.016, 0.1, 0.004), dark, -0.17, 0, -0.12); b.build(crank); }
  lean.rotation.x = 0.2;   // nghiêng dựa vào thân cây
  g.add(hit(0.8, 0, 0.5, 0));
  let spin = 0, v = 0, rock = 0;
  return {
    id: 'xe', g,
    play() { v = 13; rock = 1; },
    update(t, dt) {
      if (v > 0.01) { v *= Math.exp(-dt * 0.9); spin += v * dt; wheels.forEach((w) => { w.rotation.z = -spin; }); crank.rotation.z = -spin * 0.5; }
      rock *= Math.exp(-dt * 1.6); lean.rotation.x = 0.2 + Math.sin(t * 9) * 0.012 * rock;
    },
  };
}

/* ---------- 3. Quả bóng + đôi giày ---------- */
function ballShoes() {
  const g = new THREE.Group(), bag = gop();
  for (const [x, z, ry] of [[-0.62, 0.18, 0.3], [-0.46, 0.5, 0.05]]) {
    const o = (ax, ay, az) => [x + Math.cos(ry) * ax + Math.sin(ry) * az, ay, z - Math.sin(ry) * ax + Math.cos(ry) * az];
    const add = (geo, col, ax, ay, az, rz = 0, sx = 1, sy = 1, sz = 1) => bag.add(geo, col, ...o(ax, ay, az), 0, ry, rz, sx, sy, sz);
    add(hop(0.29, 0.035, 0.105, 0.016), 0xe9e3d4, 0, 0.018, 0);
    add(new THREE.SphereGeometry(0.1, 12, 8), 0xf4f1ea, 0.06, 0.085, 0, 0, 1.35, 0.75, 0.52);   // mũi giày
    add(new THREE.SphereGeometry(0.075, 10, 8), 0xb85c5c, -0.09, 0.09, 0, 0, 1.0, 0.95, 0.7);   // gót
    add(hop(0.08, 0.025, 0.07, 0.01), 0x3b3b3f, 0.01, 0.145, 0, 0.15);                          // lưỡi gà
    for (const dx of [0.0, 0.045, 0.09]) add(new THREE.BoxGeometry(0.008, 0.008, 0.07), 0xffffff, dx, 0.135 - dx * 0.2, 0);   // dây giày
  }
  bag.build(g);
  const tex = canvasTex(256, 128, (c, w, h) => {   // bóng: hoạ tiết ngũ giác vẽ trong máy
    c.fillStyle = '#f7f4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2d33';
    for (const [x, y] of [[40, 40], [128, 64], [216, 40], [84, 100], [172, 100], [0, 70], [256, 70]]) { c.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 - PI / 2; c.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); } c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(60,60,70,.55)'; c.lineWidth = 2; for (const x of [0, 64, 128, 192]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 20, h); c.stroke(); }
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); ball.position.set(0.1, 0.11, -0.1);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a2a10, transparent: true, opacity: 0.35, depthWrite: false })); shadow.position.set(0.1, 0.014, -0.1);
  g.add(ball, shadow, hit(0.7, -0.25, 0.2, 0.1));
  const home = new THREE.Vector3(0.1, 0.11, -0.1), dir = new THREE.Vector3(), from = new THREE.Vector3(); let t0 = -1, side = 1;
  return {
    id: 'bong', g,
    play() { t0 = 0; from.copy(ball.position); side = from.x > 1 ? -1 : 1; dir.set(side * 0.9, 0, -0.45 * side).normalize(); },
    update(t, dt) {
      if (t0 < 0) return; t0 += dt;
      const k = Math.min(1, t0 / 1.5), d = easeOut(k) * 1.0, bounce = Math.abs(Math.sin(k * PI * 3)) * 0.09 * (1 - k);
      ball.position.set(from.x + dir.x * d, 0.11 + bounce, from.z + dir.z * d); shadow.position.set(ball.position.x, 0.014, ball.position.z);
      shadow.scale.setScalar(1 - bounce * 2);
      ball.rotation.x += dir.z * dt * 6 * (1 - k); ball.rotation.z -= dir.x * dt * 6 * (1 - k);
      if (k >= 1) { t0 = -1; if (Math.hypot(ball.position.x - home.x, ball.position.z - home.z) > 2.2) { ball.position.copy(home); shadow.position.set(home.x, 0.014, home.z); } }
    },
  };
}

/* ---------- 4. Giá vẽ + hộp màu ---------- */
function easel() {
  const g = new THREE.Group(), bag = gop(), wood = vatLieu('go', [1, 1], { color: 0xc89a66 }), dark = 0x5b4330;
  for (const s of [-1, 1]) bag.tube([s * 0.3, 1.55, 0], [s * 0.45, 0, -0.3], 0.022, wood);
  bag.tube([0, 1.5, 0.04], [0, 0, 0.6], 0.022, wood);
  bag.add(hop(0.92, 0.04, 0.045, 0.008), wood, 0, 0.55, -0.12); bag.add(hop(0.8, 0.045, 0.07, 0.01), wood, 0, 0.78, -0.05); bag.add(hop(0.62, 0.035, 0.05, 0.008), wood, 0, 1.48, -0.02);
  bag.add(hop(0.68, 0.5, 0.025, 0.008), wood, 0, 1.08, -0.03);                                                    // khung tranh
  bag.add(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14), wood, 0.82, 0.46, -0.45);                              // ghế đẩu cạnh giá
  for (const a of [0.4, 2.5, 4.6]) bag.tube([0.82 + Math.cos(a) * 0.1, 0.45, -0.45 + Math.sin(a) * 0.1], [0.82 + Math.cos(a) * 0.16, 0, -0.45 + Math.sin(a) * 0.16], 0.018, dark);
  bag.add(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 16), 0xe8d3a4, 0.8, 0.488, -0.45, 0, 0, 0, 1, 1, 0.7);   // bảng pha màu
  bag.add(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), 0x9ec1c9, 0.96, 0.53, -0.4);                         // lọ cọ
  [[0xc0524b, 0.74, -0.47], [0xf2c14e, 0.8, -0.49], [0x4a86b8, 0.86, -0.46], [0x5ea45f, 0.78, -0.42]].forEach(([c, x, z]) => bag.add(new THREE.SphereGeometry(0.018, 8, 6), c, x, 0.5, z, 0, 0, 0, 1, 0.5, 1));
  bag.build(g);
  // tranh: nền vẽ sẵn (cảnh vườn) + tấm vải trắng phủ lên, kéo dần ra khi chạm
  const art = canvasTex(256, 192, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, '#9fcdf0'); sky.addColorStop(1, '#f1f8ff'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f7e08a'; c.beginPath(); c.arc(206, 40, 20, 0, 6.3); c.fill();
    c.fillStyle = '#8cbf86'; c.beginPath(); c.moveTo(0, 100); c.quadraticCurveTo(80, 70, 160, 100); c.quadraticCurveTo(220, 120, 256, 90); c.lineTo(256, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#5f9e5c'; c.fillRect(0, 130, w, 62);
    c.fillStyle = '#7a5538'; c.fillRect(66, 70, 9, 70); c.fillStyle = '#3f8f4c'; c.beginPath(); c.arc(70, 62, 30, 0, 6.3); c.fill(); c.fillStyle = '#58ab5e'; c.beginPath(); c.arc(80, 54, 20, 0, 6.3); c.fill();
    for (let i = 0; i < 16; i++) { c.fillStyle = ['#f4a7b9', '#f7d154', '#fff', '#b9a4e8'][i % 4]; c.beginPath(); c.arc(110 + (i * 37) % 130, 150 + (i * 13) % 34, 4, 0, 6.3); c.fill(); }
  });
  const pg = new THREE.Group(); pg.position.set(0, 1.08, -0.03); g.add(pg);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42).rotateY(PI), new THREE.MeshBasicMaterial({ map: art })); picture.position.z = -0.0145; pg.add(picture);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42).rotateY(PI).translate(0.3, 0, 0), new THREE.MeshBasicMaterial({ color: 0xf4f0e6 })); veil.position.set(-0.3, 0, -0.0155); pg.add(veil);   // neo ở mép phải (nhìn từ phía người xem)
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.6 })); brush.rotation.z = 0.9; brush.position.set(0, 0, -0.06); brush.visible = false; pg.add(brush);
  g.add(hit(0.85, 0.1, 1.0, 0));
  let t0 = -1; veil.scale.x = 0.55;
  return {
    id: 've', g,
    play() { t0 = 0; veil.scale.x = 1; },
    update(t, dt) {
      if (t0 < 0) return; t0 += dt;
      const k = Math.min(1, t0 / 3.2); veil.scale.x = Math.max(0.0001, 1 - ease(k));
      brush.visible = k < 1; brush.position.set(-0.3 + 0.6 * veil.scale.x, 0.12 * Math.sin(t0 * 7), -0.06); brush.rotation.z = 0.9 + Math.sin(t0 * 9) * 0.15;
      if (k >= 1) { t0 = -1; brush.visible = false; }
    },
  };
}

/* ---------- 5. Thảm picnic + cốc + giỏ ---------- */
function picnic() {
  const g = new THREE.Group(), bag = gop();
  const plaid = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f3ead8'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(184,92,92,.55)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32, 0, 14, h); c.fillRect(0, i * 32, w, 14); } }, { repeat: true });
  plaid.repeat.set(3, 2.2); plaid.anisotropy = 8;
  const blanket = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.5).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: plaid, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  blanket.position.y = 0.014; blanket.rotation.y = 0.05; g.add(blanket);
  const wk = new THREE.MeshStandardMaterial({ map: wickerTex(), roughness: 0.9, side: THREE.DoubleSide });
  bag.add(new THREE.CylinderGeometry(0.26, 0.22, 0.22, 16), wk, -0.55, 0.13, -0.3);                                // giỏ
  bag.add(new THREE.TorusGeometry(0.2, 0.014, 5, 16, PI), wk, -0.55, 0.24, -0.3, 0, 0, 0, 1, 1.15, 1);             // quai giỏ
  bag.add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16), 0xffffff, 0.1, 0.03, 0.05);                              // đĩa trái cây
  for (const [c, x, z] of [[0xc0524b, 0.06, 0.03], [0xf0a44b, 0.14, 0.07], [0xf3dc6a, 0.12, 0.0]]) bag.add(new THREE.SphereGeometry(0.036, 10, 8), c, x, 0.062, z);
  for (const [x, z, ry, c] of [[0.45, -0.25, 0.4, 0x8fb59a], [0.6, 0.35, -0.3, 0xe6b45a]]) bag.add(hop(0.38, 0.09, 0.32, 0.04), c, x, 0.06, z, 0, ry);   // hai gối ngồi
  bag.build(g);
  const lid = new THREE.Group(); lid.position.set(-0.55, 0.245, -0.56); g.add(lid);
  lid.add(new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.025, 16).translate(0, 0, 0.26), new THREE.MeshStandardMaterial({ color: 0xb99660, roughness: 0.9 })));
  const cupG = new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.046, 0.09], [0.042, 0.09], [0.032, 0.008], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const cups = [[-0.1, 0.33, 0xa6c8c0], [0.25, 0.3, 0xf4efe0], [0.06, 0.52, 0xd9795f]].map(([x, z, col], i) => { const c = new THREE.Mesh(cupG, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, side: THREE.DoubleSide })); c.position.set(x, 0.012, z); c.rotation.y = i; g.add(c); return c; });
  g.add(hit(1.2, 0.1, 0.2, 0));
  let t0 = -1;
  return {
    id: 'picnic', g,
    play() { t0 = 0; },
    update(t, dt) {
      if (t0 < 0) return;
      const k = (t0 += dt) / 2.8;
      lid.rotation.x = -1.3 * (k >= 1 ? 0 : k < 0.8 ? ease(k * 3) : 1 - ease((k - 0.8) / 0.2));
      cups.forEach((c, i) => { const kk = (t0 - i * 0.35) / 0.7; c.position.y = 0.012 + (kk > 0 && kk < 1 ? Math.sin(kk * PI) * 0.09 : 0); c.rotation.z = kk > 0 && kk < 1 ? Math.sin(kk * PI * 2) * 0.12 : 0; });
      if (k >= 1) { t0 = -1; lid.rotation.x = 0; }
    },
  };
}

/* ---------- 6. Chậu cây + bình tưới ---------- */
function plants(leaf) {
  const g = new THREE.Group(), bag = gop(), wood = vatLieu('go', [1, 1], { color: 0xcfae80 }), dark = 0x6b4a30;
  bag.add(hop(1.4, 0.06, 0.45, 0.012), wood, 0, 0.5, 0);                                                           // ghế dài thấp
  for (const [x, z] of [[-0.6, -0.15], [0.6, -0.15], [-0.6, 0.15], [0.6, 0.15]]) bag.add(hop(0.07, 0.5, 0.07, 0.01), dark, x, 0.25, z);
  const pots = [[-0.45, 0.53, 0, 0.17, 0.26], [0.0, 0.53, 0, 0.14, 0.2], [0.45, 0.53, 0, 0.16, 0.24], [-0.95, 0, 0.45, 0.19, 0.3], [0.9, 0, 0.5, 0.15, 0.22]];
  pots.forEach(([x, y, z, r, h]) => { bag.add(new THREE.CylinderGeometry(r, r * 0.72, h, 12), 0xc2693c, x, y + h / 2, z); bag.add(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.02, 12), 0x4a3322, x, y + h - 0.01, z); });
  bag.build(g);
  const list = [];
  pots.forEach(([x, y, z, r, h], i) => { for (let k = 0; k < 6; k++) { const s = r * (2.4 + (k % 3) * 0.5) * (i === 3 ? 1.3 : 1); list.push({ p: [x + Math.cos(k * 1.1) * r * 0.3, y + h + s * 0.32, z + Math.sin(k * 1.1) * r * 0.3], q: [0.3 * Math.sin(k), k * 1.05, 0.25 * Math.cos(k)], s: [s, s, s], mau: [0.9 + 0.1 * (k % 2), 1, 0.92] }); } });
  const leafMat = leaf.laCay(leaf.maps[0], 0.02, false); leaf.mats.push(leafMat);
  rai(new THREE.PlaneGeometry(1, 1), leafMat, list, g);
  // bình tưới: đứng cạnh chậu dưới đất; khi tưới được nhấc lên, nghiêng vòi về phía chậu
  const can = new THREE.Group(); can.position.set(1.5, 0, 0.62); can.rotation.y = PI; g.add(can);
  const tilt = new THREE.Group(); tilt.position.set(0, 0.12, 0); can.add(tilt);
  { const cg = gop(), c = 0x7ca190;
    cg.add(new THREE.CylinderGeometry(0.1, 0.11, 0.2, 14), c, 0, 0, 0); cg.tube([0.09, -0.04, 0], [0.28, 0.15, 0], 0.016, c, 0.02);
    cg.add(new THREE.ConeGeometry(0.045, 0.06, 10, 1, true), c, 0.31, 0.17, 0, 0, 0, -1.05); cg.add(new THREE.TorusGeometry(0.075, 0.011, 5, 12, PI * 1.2), c, -0.095, 0.03, 0, 0, 0, -0.8);
    cg.build(tilt); }
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshStandardMaterial({ color: 0x9ad3f0, roughness: 0.1, transparent: true, opacity: 0.8 }), 16); drops.visible = false; drops.frustumCulled = false; g.add(drops);
  const d = new THREE.Object3D(), tip = new THREE.Vector3();
  g.add(hit(1.0, 0.3, 0.4, 0.3));
  let t0 = -1;
  return {
    id: 'cay', g,
    play() { t0 = 0; },
    update(t, dt) {
      if (t0 < 0) return; t0 += dt;
      const k = t0 / 3.6, a = k < 0.2 ? easeOut(k / 0.2) : k > 0.85 ? 1 - ease((k - 0.85) / 0.15) : 1;
      tilt.rotation.z = -a * 0.8; can.position.set(1.5 - a * 0.3, a * 0.3, 0.62 - a * 0.1);
      drops.visible = a > 0.95 && k < 0.85;
      if (drops.visible) {
        g.updateWorldMatrix(true, true); tip.set(0.33, 0.12, 0); tilt.localToWorld(tip); g.worldToLocal(tip);
        for (let i = 0; i < 16; i++) { const ph = (t0 * 1.8 + i / 16) % 1; d.position.set(tip.x - ph * 0.04, tip.y - ph * ph * Math.max(0.05, tip.y - 0.23), tip.z); d.updateMatrix(); drops.setMatrixAt(i, d.matrix); }
        drops.instanceMatrix.needsUpdate = true;
      }
      if (k >= 1) { t0 = -1; tilt.rotation.z = 0; can.position.set(1.5, 0, 0.62); drops.visible = false; }
    },
  };
}

/** Dựng 6 món, đặt đúng chỗ. leaf = bộ lá từ offscreen-garden.loadLeafKit(). */
export function buildProps(leaf) {
  const list = [[reading(), SPOT.sach], [bicycle(), SPOT.xe], [ballShoes(), SPOT.bong], [easel(), SPOT.ve], [picnic(), SPOT.picnic], [plants(leaf), SPOT.cay]];
  for (const [p, s] of list) { p.g.position.set(s.x, 0, s.z); p.g.rotation.y = s.yaw || 0; }
  // ghế mây hướng về lối đi giữa vườn; xe đạp xoay dọc theo thân cây, dựa vào nó; giá vẽ hướng ra lối đi
  list[0][0].g.rotation.y = yawTo(0.6 - SPOT.sach.x, 1.0 - SPOT.sach.z);
  list[1][0].g.rotation.y = Math.atan2(SPOT.caoLon.x - SPOT.xe.x, SPOT.caoLon.z - SPOT.xe.z) + PI / 2 + PI;
  list[3][0].g.rotation.y = yawTo(0.2 - SPOT.ve.x, 1.5 - SPOT.ve.z);
  return list.map(([p]) => p);
}
