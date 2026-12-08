// 5 hiện vật của gian triển lãm (phòng Hiểu cơ chế). Mỗi hàm dựng một hiện vật và trả về các "nút" điều khiển
// (chạy hiện vật, đưa về trạng thái nghỉ, update). Lời Reset nói nằm ở mechanism-room.js, chữ trong data/mechanism.json.
import * as THREE from 'three';
import { vatLieu, vatLieuVua, hopBo, bongMem } from '../real/vatlieu.js';
import * as PARTS from './parts.js';
import { plinth, nameplate, lerp, ease, mat, mergeStatic, shadow } from './mechanism-shell.js';
const label = PARTS.label;
import { feedTexture, surpriseCardTexture, questionTexture, topicTexture, createMirrorFace, createTvScreen, bookTexture, badgeTexture } from './mechanism-cards.js';

const FAST = location.search.includes('fast');
const basic = (map, extra = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...extra });
let brassM = null;
const brass = () => brassM || (brassM = PARTS.mat(0xc9a15a, 0.4, { metalness: 0.45 }));
const woodWarm = (c = 0xe2b685, lap = [1, 1]) => vatLieu('go', lap, { color: c });

/** Dấu "đã xem" nhỏ cạnh biển tên (hiện khi hiện vật đã xem). */
function seenDot(g, w, h, d) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#5fae8a'; c.beginPath(); c.arc(32, 32, 28, 0, 6.3); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(18, 33); c.lineTo(28, 43); c.lineTo(46, 22); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), basic(t, { transparent: true }));
  m.position.set(Math.min(w * 0.46, 0.85), h * 0.5, d / 2 + 0.04); m.visible = false; g.add(m); return m;
}

/** Chuông đồng treo: pivot ở đỉnh, mặt miệng chuông hướng xuống. */
function makeBell(scale = 1) {
  const pivot = new THREE.Group();
  const pts = [[0.0, 0.0], [0.045, -0.005], [0.07, -0.05], [0.1, -0.13], [0.15, -0.22], [0.19, -0.27], [0.2, -0.3], [0.17, -0.3], [0.0, -0.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const bellM = PARTS.mat(0xc9a15a, 0.4, { metalness: 0.45 }); bellM.side = THREE.DoubleSide;   // vật liệu riêng: đổi màu khi tắt chuông
  pivot.userData.keep = true;
  const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), bellM); pivot.add(bell);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), bellM); knob.position.y = 0.01; pivot.add(knob);
  const clap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0x6d5230, 0.6)); clap.position.y = -0.3; pivot.add(clap);
  pivot.scale.setScalar(scale);
  return { pivot, bellM };
}

/* ============================================================ 1. Cuộn không đáy */
export function buildScroll(env, pos, T) {
  const { group, look } = env;
  const g = plinth(group, pos.x, pos.z, 2.0, 1.5, 0.4, look);
  nameplate(g, T.name, 2.0, 1.5, 0.4);
  const dot = seenDot(g, 2.0, 0.4, 1.5);

  const tex = feedTexture(0.33);
  const body = new THREE.Mesh(hopBo(1.1, 2.1, 0.14, 0.07, 3), mat(0x2a2e3a, 0.4)); body.position.set(0, 1.46, -0.1); body.rotation.x = -0.05; g.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.94), basic(tex)); screen.position.z = 0.073; body.add(screen);
  const notch = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.035), basic(null, { color: 0x14161d })); notch.position.set(0, 0.9, 0.075); body.add(notch);
  for (const y of [0.35, 0.15]) { const b = new THREE.Mesh(hopBo(0.03, 0.2, 0.03, 0.01), mat(0x3a3f4d, 0.4)); b.position.set(0.56, y, 0); body.add(b); }

  // cuốn sách nhỏ bên cạnh để so sánh: có trang cuối
  const bk = new THREE.Group(); bk.position.set(0.66, 0.4, 0.42); bk.rotation.y = -0.35; g.add(bk);
  for (const s of [-1, 1]) { const cover = new THREE.Mesh(hopBo(0.26, 0.03, 0.34, 0.01), mat(0x8a5a33, 0.8)); cover.position.set(s * 0.13, 0.015, 0); bk.add(cover); }
  const pages = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), basic(bookTexture(T.end))); pages.rotation.x = -Math.PI / 2; pages.position.y = 0.034; bk.add(pages);
  const bkLabel = label(T.book, 0.62, '#8a5a33'); bkLabel.rotation.x = -1.0; bkLabel.position.set(0, 0.07, 0.3); bk.add(bkLabel);

  env.obs(pos.x, pos.z, 1.15);
  let speed = 0.02, target = 0.02, boostLeft = 0;
  return {
    g, dot, haloAt: [0, 1.5, 0.6],
    boost(sec) { boostLeft = sec; },
    reset() { boostLeft = 0; target = 0.02; },
    update(dt) {
      if (boostLeft > 0) { boostLeft -= dt; target = 0.2; } else target = 0.02;
      speed += (target - speed) * Math.min(1, dt * 1.6);
      tex.offset.y -= speed * dt;   // thẻ trôi lên; giảm offset = nội dung đi lên
    },
  };
}

/* ============================================================ 2. Hộp bất ngờ */
export function buildBox(env, pos, T) {
  const { group, look, tw } = env;
  const g = plinth(group, pos.x, pos.z, 1.7, 1.3, 0.4, look);
  nameplate(g, T.name, 1.7, 1.3, 0.4);
  const dot = seenDot(g, 1.7, 0.4, 1.3);
  const wood = vatLieuVua('#e29a76', { lap: [2, 2], emissive: 0.3 }), woodD = vatLieu('go', [1, 1], { color: 0xb88a5c, emissive: 0x3a2a1a });

  const cab = new THREE.Mesh(hopBo(1.1, 1.2, 0.8, 0.05, 3), wood); cab.position.set(0, 1.0, -0.1); g.add(cab);
  const cap = new THREE.Mesh(hopBo(1.22, 0.1, 0.92, 0.04, 3), woodD); cap.position.set(0, 1.65, -0.1); g.add(cap);
  const winF = new THREE.Mesh(hopBo(0.72, 0.46, 0.04, 0.015), woodD); winF.position.set(0, 1.38, 0.3); g.add(winF);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), basic(questionTexture())); win.position.set(0, 1.38, 0.325); g.add(win);
  const holder = new THREE.Mesh(hopBo(0.64, 0.44, 0.14, 0.02), woodD); holder.position.set(0, 0.63, 0.37); g.add(holder);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.1), mat(0x1e1812, 0.9)); slot.position.set(0, 0.855, 0.37); g.add(slot);
  // cần gạt bên phải
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16).rotateX(Math.PI / 2), brass()); boss.position.set(0.44, 0.98, 0.32); g.add(boss);
  const lever = new THREE.Group(); lever.userData.keep = true; lever.position.set(0.44, 0.98, 0.35); g.add(lever);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.48, 10), brass()); arm.position.y = 0.24; lever.add(arm);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), mat(0xc9605a, 0.5)); ball.position.y = 0.51; lever.add(ball);
  lever.rotation.x = -0.35;
  // thẻ trong khay
  const cardMat = basic(null, { side: THREE.DoubleSide }); const card = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.468), cardMat);
  card.position.set(0, 0.56, 0.37); g.add(card); card.visible = false; card.userData.keep = true;
  const texHit = surpriseCardTexture(true, T.hitText), texMiss = surpriseCardTexture(false, T.missText);

  env.obs(pos.x, pos.z, 1.0);
  return {
    g, dot, haloAt: [0, 1.3, 0.5],
    /** Kéo cần gạt một lần; hit = có thẻ hay hay không. Trả về lời hứa xong (cả lúc thẻ rút về). */
    async pull(hit, alive) {
      await tw.run(0.55, (k) => { lever.rotation.x = lerp(-0.35, 0.95, k); });
      if (!alive()) return;
      cardMat.map = hit ? texHit : texMiss; cardMat.needsUpdate = true; card.visible = true;
      await tw.run(0.5, (k) => { lever.rotation.x = lerp(0.95, -0.35, k); });
      if (!alive()) return;
      await tw.run(0.8, (k) => { card.position.y = lerp(0.56, 1.05, k); }, ease);
      if (!alive()) return;
      await new Promise((r) => setTimeout(r, FAST ? 0 : 1800));
      if (!alive()) return;
      await tw.run(0.6, (k) => { card.position.y = lerp(1.05, 0.56, k); });
      card.visible = false;
    },
    reset() { lever.rotation.x = -0.35; card.visible = false; card.position.y = 0.56; },
    update() {},
  };
}

/* ============================================================ 3. Tự phát tiếp + chuông */
export function buildTv(env, pos, T) {
  const { group, look, tw } = env;
  const g = plinth(group, pos.x, pos.z, 2.7, 1.1, 0.45, look);
  nameplate(g, T.name, 2.7, 1.1, 0.45);
  const dot = seenDot(g, 2.7, 0.45, 1.1);
  const dark = vatLieu('goToi', [1, 1], { color: 0x2a2724 });

  // TV
  const frame = new THREE.Mesh(hopBo(1.5, 0.92, 0.08, 0.03), dark); frame.position.set(-0.35, 1.0, -0.1); g.add(frame);
  const stand = new THREE.Mesh(hopBo(0.5, 0.04, 0.24, 0.015), dark); stand.position.set(-0.35, 0.47, -0.1); g.add(stand);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), dark); neck.position.set(-0.35, 0.55, -0.1); g.add(neck);
  const scr = createTvScreen();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7875), basic(scr.tex)); screen.position.set(-0.35, 1.0, -0.055); g.add(screen);
  const st = { clip: 0, prev: 0, slide: 1, progress: 0.3, count: 0, countK: 0, stopped: false };
  let dirty = true;
  const redraw = () => { scr.draw(st, T); dirty = false; };
  redraw();

  // công tắc "tự phát" trên mặt bục
  const plate = new THREE.Mesh(hopBo(0.36, 0.03, 0.22, 0.01), brass()); plate.position.set(0.55, 0.455, 0.3); g.add(plate);
  const sw = new THREE.Group(); sw.userData.keep = true; sw.position.set(0.55, 0.47, 0.3); g.add(sw);
  const swStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.17, 8), mat(0x5b3d26, 0.6)); swStick.position.y = 0.085; sw.add(swStick);
  const swKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xc9605a, 0.5)); swKnob.position.y = 0.18; sw.add(swKnob);
  sw.rotation.x = -0.6;   // -0.6 = BẬT (nghiêng ra trước), +0.6 = TẮT
  const swLabel = label(T.switchLabel, 0.5, '#8a5a33'); swLabel.rotation.x = -1.15; swLabel.position.set(0.55, 0.47, 0.5); g.add(swLabel);

  // chuông treo trên cột gỗ bên phải
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.6, 10), vatLieu('goToi', [1, 1], { color: 0x7a5a3a })); post.position.set(1.0, 0.45 + 0.8, -0.1); g.add(post);
  const armB = new THREE.Mesh(hopBo(0.4, 0.05, 0.05, 0.015), vatLieu('goToi', [1, 1], { color: 0x7a5a3a })); armB.position.set(0.82, 2.0, -0.1); g.add(armB);
  const bell = makeBell(1.15); bell.pivot.position.set(0.66, 1.97, -0.1); g.add(bell.pivot);
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(3), transparent: true, depthWrite: false, toneMapped: false })); badge.scale.setScalar(0.17); badge.position.set(0.17, -0.1, 0.12); bell.pivot.add(badge);
  let amp = 0, ringing = false, ringAt = 0, clock = 0;

  const api = {
    g, dot, haloAt: [0, 1.2, 0.5],
    st,
    async playClip(alive, dur) {   // phát một clip: thanh tiến độ chạy tới hết
      st.stopped = false; st.count = 0; st.progress = 0;
      await tw.run(dur, (k) => { st.progress = k; dirty = true; }, (k) => k);
      return alive();
    },
    async countdown(alive) {       // đếm 3-2-1 rồi chuyển clip sau (hiện dần, êm)
      for (let n = 3; n >= 1; n--) {
        st.count = n; if (!alive()) return false;
        await tw.run(1, (k) => { st.countK = k; dirty = true; }, (k) => k);
      }
      st.count = 0; st.prev = st.clip; st.clip = (st.clip + 1) % 4; st.slide = 0;
      await tw.run(0.7, (k) => { st.slide = k; dirty = true; });
      return alive();
    },
    ringBell() { ringing = true; amp = 0.5; ringAt = 2.6; },
    async turnOff(alive) {         // gạt công tắc, tắt chuông, TV dừng ở cuối clip
      await tw.run(0.7, (k) => { sw.rotation.x = lerp(-0.6, 0.6, k); });
      if (!alive()) return;
      ringing = false; amp = 0; bell.pivot.rotation.z = 0; badge.visible = false; bell.bellM.color.setHex(0xa9b0b6);
      if (!(await api.playClip(alive, 2.2))) return;   // hết clip: không đếm ngược, không tự chạy tiếp
      st.stopped = true; st.count = 0; dirty = true;
    },
    reset() {
      st.clip = 0; st.prev = 0; st.slide = 1; st.progress = 0.3; st.count = 0; st.stopped = false; dirty = true;
      sw.rotation.x = -0.6; ringing = false; amp = 0; bell.pivot.rotation.z = 0; badge.visible = true; bell.bellM.color.setHex(0xc9a15a);
    },
    update(dt) {
      clock += dt;
      if (ringing) { ringAt -= dt; if (ringAt <= 0) { amp = 0.42; ringAt = 3.2; } }
      amp *= Math.exp(-dt * 0.9);
      bell.pivot.rotation.z = amp * Math.sin(clock * 11);
      if (dirty) redraw();
    },
  };
  env.obs(pos.x, pos.z, 1.35);
  return api;
}

/* ============================================================ 4. Gương gợi ý */
export function buildMirror(env, pos, T, topics) {
  const { group, look, tw } = env;
  const g = plinth(group, pos.x, pos.z, 2.2, 1.4, 0.4, look);
  nameplate(g, T.name, 2.2, 1.4, 0.4);
  const dot = seenDot(g, 2.2, 0.4, 1.4);
  const gilt = vatLieu('go', [1, 1], { color: 0xc9a063, roughness: 0.5 });

  const face = createMirrorFace(topics);
  const slots = new Array(6).fill(-1), fade = new Array(6).fill(1), order = [];
  face.draw(slots, fade);
  const frame = new THREE.Mesh(hopBo(1.56, 2.3, 0.1, 0.05, 3), gilt); frame.position.set(0, 1.58, -0.38); frame.rotation.x = -0.07; g.add(frame);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.016), basic(face.tex)); glass.position.z = 0.054; frame.add(glass);
  for (const x of [-0.6, 0.6]) { const leg = new THREE.Mesh(hopBo(0.08, 0.5, 0.5, 0.02), gilt); leg.position.set(x, 0.65, -0.45); leg.rotation.x = 0.2; g.add(leg); }

  // 3 thẻ chủ đề đứng ở mép bục (mỗi thẻ chạm được)
  const cards = topics.map((t, i) => {
    const c = new THREE.Group(); c.userData.keep = true; c.position.set(-0.68 + i * 0.68, 0.4 + 0.34, 0.42); c.rotation.x = -0.22; g.add(c);
    const back = new THREE.Mesh(hopBo(0.5, 0.66, 0.04, 0.015), mat(0xf7efdc, 0.8)); c.add(back);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.585), basic(topicTexture(t))); fr.position.z = 0.025; c.add(fr);
    return c;
  });

  let dirty = false;
  env.obs(pos.x, pos.z, 1.2);
  return {
    g, dot, cards, haloAt: [0, 1.5, 0.5],
    counts() { const n = new Array(topics.length).fill(0); for (const s of slots) if (s >= 0) n[s]++; return n; },
    /** Chạm một thẻ chủ đề: thẻ nhún nhẹ, gương thêm 2 thẻ cùng chủ đề (thay thẻ cũ nếu đầy). */
    pick(i) {
      const c = cards[i]; tw.run(0.5, (k) => { c.position.y = 0.74 + Math.sin(k * Math.PI) * 0.06; });
      let add = 2;
      while (add > 0) {
        let s = slots.indexOf(-1);
        if (s < 0) s = order.find((o) => slots[o] !== i);        // đầy: thay thẻ cũ nhất khác chủ đề
        if (s == null) break;
        const oi = order.indexOf(s); if (oi >= 0) order.splice(oi, 1);
        slots[s] = i; fade[s] = 0; order.push(s); add--;
        tw.run(0.8, (k) => { fade[s] = k; dirty = true; });
      }
      dirty = true;
    },
    reset() { /* gương giữ nguyên để người chơi thử tiếp; chỉ xoá khi chạm lại từ đầu */ },
    clearFace() { slots.fill(-1); fade.fill(1); order.length = 0; dirty = true; },
    update() { if (dirty) { face.draw(slots, fade); dirty = false; } },
  };
}

/* ============================================================ 5. Mình làm gì được */
export function buildFinal(env, pos, T) {
  const { group, tw } = env;
  const g = new THREE.Group(); g.position.set(pos.x, 0, pos.z); group.add(g);
  const woodTop = vatLieu('go', [1, 1], { color: 0xe6c196 }), woodLeg = vatLieu('goToi', [1, 1], { color: 0x8a6a4a });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 28), woodLeg); foot.position.y = 0.03; g.add(foot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.66, 16), woodLeg); stem.position.y = 0.38; g.add(stem);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.06, 36), woodTop); top.position.y = 0.72; g.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 6, 36).rotateX(Math.PI / 2), woodLeg); rim.position.y = 0.75; g.add(rim);
  g.add(shadow(3.4, 3.4));
  const Y = 0.75;
  const nameL = label(T.name, 1.4, '#8a5a33'); nameL.rotation.x = -0.9; nameL.position.set(0, Y + 0.05, 0.78); g.add(nameL);
  const seen = seenDot(g, 0, 0, 0); seen.position.set(0.82, Y + 0.14, 0.7); seen.rotation.x = -0.9;

  // đồng hồ cát bằng đồng + kính
  const hg = new THREE.Group(); hg.position.set(-0.45, Y, 0.0); g.add(hg);
  for (const y of [0.01, 0.39]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.025, 20), brass()); d.position.y = y; hg.add(d); }
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, p = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.38, 6), brass()); p.position.set(Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12); hg.add(p); }
  const glassM = new THREE.MeshStandardMaterial({ color: 0xd7ecf2, roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false });
  const gUp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.012, 0.17, 18), glassM); gUp.position.y = 0.285; hg.add(gUp);
  const gLo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.11, 0.17, 18), glassM); gLo.position.y = 0.115; hg.add(gLo);
  const sandM = PARTS.mat(0xe3bf74, 0.9);
  const sUp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.012, 0.15, 14), sandM); sUp.userData.keep = true; hg.add(sUp);
  const sLo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.1, 0.14, 14), sandM); sLo.userData.keep = true; hg.add(sLo);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 5), sandM); stream.position.y = 0.2; stream.userData.keep = true; hg.add(stream);
  let frac = 0.7;   // phần cát còn ở bình trên
  const setSand = (f) => {
    frac = f; const su = Math.max(0.001, Math.cbrt(f)), sl = Math.max(0.001, Math.cbrt(Math.min(1, 1.15 - f * 0.9)));
    sUp.scale.setScalar(su); sUp.position.y = 0.21 + 0.075 * su;
    sLo.scale.setScalar(sl); sLo.position.y = 0.035 + 0.07 * sl;
    stream.visible = f > 0.005 && f < 0.995;
  };
  setSand(frac);
  const hgL = label(T.hourglass, 0.6, '#8a5a33'); hgL.rotation.x = -1.1; hgL.position.set(-0.45, Y + 0.04, 0.4); g.add(hgL);

  // công tắc "tự phát" đã gạt sang TẮT
  const plate = new THREE.Mesh(hopBo(0.36, 0.03, 0.22, 0.01), brass()); plate.position.set(0.5, Y + 0.015, 0.1); g.add(plate);
  const sw = new THREE.Group(); sw.userData.keep = true; sw.position.set(0.5, Y + 0.03, 0.1); sw.rotation.x = 0.6; g.add(sw);
  const swStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.17, 8), mat(0x5b3d26, 0.6)); swStick.position.y = 0.085; sw.add(swStick);
  const swKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0x7fae94, 0.5)); swKnob.position.y = 0.18; sw.add(swKnob);
  const swL = label(T.autoplayOff, 0.62, '#4f7d65'); swL.rotation.x = -1.1; swL.position.set(0.5, Y + 0.04, 0.42); g.add(swL);

  // chuông đã tắt (xám, ngồi trên bàn)
  const bell = makeBell(0.8); bell.bellM.color.setHex(0xa9b0b6); bell.pivot.position.set(0.28, Y + 0.3 * 0.8 + 0.02, -0.5); g.add(bell.pivot);
  const bellL = label(T.notifOff, 0.62, '#4f7d65'); bellL.rotation.x = -1.1; bellL.position.set(0.28, Y + 0.04, -0.14); g.add(bellL);

  env.obs(pos.x, pos.z, 1.15);
  return {
    g, dot: seen, haloAt: [0, 1.0, 0.1],
    /** Đồng hồ cát chảy chậm (bình trên vơi dần). */
    async drain(alive) {
      const f0 = frac < 0.2 ? 1 : frac;
      setSand(f0);
      await tw.run(7, (k) => setSand(lerp(f0, 0.0, k)), (k) => k);
    },
    reset() { setSand(0.7); },
    update() {},
  };
}

/** Gộp khối đứng yên của một hiện vật (gọi sau khi đặt xong vị trí và scale). */
export { mergeStatic };
