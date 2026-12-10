// Phòng "Ngoài màn hình" trong không gian: hiên gỗ mở ra khu vườn nắng nhẹ. Chạm một món đồ (ghế mây + sách, xe đạp, bóng + giày, giá vẽ,
// thảm picnic, chậu cây) -> món đồ cử động nhẹ, Reset đi tới và gợi ý MỘT việc làm thật ngoài đời. Sau 3 gợi ý Reset hỏi "hôm nay thử việc nào",
// rồi tạm biệt ở cổng vườn: ánh sáng ấm dần, chim nhỏ dần. KHÔNG tự đóng trang, KHÔNG tự chuyển phòng. Chữ ở data/offscreen.json.
// Chọn việc -> "Mình đi đây" (màn tối, offscreen-away.js) -> "Mình về rồi" -> "Thế nào?" -> ghi offline-done. Lưu trên máy (storage.js, khoá "offscreen.choices", "offscreen.out"). Ý tưởng: thiên nhiên thật tốt hơn thiên nhiên ảo (docs/KE_HOACH_TRAI_NGHIEM_CHUA_LANH.md, S3, S4, S7).
import * as THREE from 'three';
import { dialogue } from '../dialogue.js';
import { el } from '../ui.js';
import * as audio from '../audio.js';
import { loadLeafKit, buildGarden } from './offscreen-garden.js';
import { buildProps } from './offscreen-props.js';
import { SPOT, uTime } from './offscreen-kit.js';
import { label } from './parts.js';
import { getOut, setOut, clearOut, recordBack, createVeil, shareInvite } from './offscreen-away.js';

const HALF = 8;
const wait = (ms) => new Promise((r) => setTimeout(r, location.search.includes('fast') ? 0 : ms));
const DAY = { hemi: 1.25, sky: 0xfff3de, ground: 0xa9b88f, sun: 1.0, sunColor: 0xffe5b8 };
const DUSK = { hemi: 0.8, sky: 0xffb878, ground: 0x8a6444, sun: 0.75, sunColor: 0xff9248 };
const GATE = { x: 0, z: -5.9 };   // Reset đứng ở đây (trước cổng vườn) khi tạm biệt
const LABEL_Y = { sach: 1.35, xe: 1.4, bong: 0.7, ve: 1.95, picnic: 0.6, cay: 1.05 };

export function createOffscreenRoom(built, ctx) {
  const c = built.center, room = ctx.data.rooms.rooms.find((r) => r.id === 'ngoai-man-hinh');
  const root = new THREE.Group(); root.visible = false; built.group.add(root);

  /* ẩn vỏ phòng mặc định (bệ, quả khối, thảm, bảng tên, sàn, 3 tường sau/trái/phải); giữ tường trước + khung lối ra "Về sảnh" */
  for (const k of ['shape', 'pedestal', 'rug', 'sign', 'floor', 'floorWood', 'skirting', 'shade', 'ceiling', 'skylight', 'windows']) {
    const v = built.parts[k]; if (v) [].concat(v).forEach((o) => { o.visible = false; });
  }
  const rm = (x, z) => { const i = built.obstacles.findIndex((o) => Math.abs(o.x - (c.x + x)) < 0.01 && Math.abs(o.z - (c.z + z)) < 0.01); if (i >= 0) built.obstacles.splice(i, 1); };
  if (built.parts.pedObstacle) { const i = built.obstacles.indexOf(built.parts.pedObstacle); if (i >= 0) built.obstacles.splice(i, 1); }
  for (const p of built.parts.plants || []) { p.group.visible = false; rm(p.x, p.z); }
  const wallMeshes = built.parts.walls ? built.parts.walls.children : built.group.children;   // vỏ phòng cũ: tường nằm thẳng trong group
  for (const m of wallMeshes) {
    const gp = m.isMesh && m.geometry && m.geometry.parameters;
    if (gp && gp.height >= 4 && (Math.abs(m.position.x) > HALF || m.position.z < -HALF)) m.visible = false;
  }

  /* trạng thái */
  let veil = null, away = false, needBack = false, introT = 0, D = null, ready = false, garden = null, props = [], labels = [];
  let phase = 'day', cur = null, stand = null, token = 0, sayT = 0, askIn = -1, askedAt = 0, warm = 0, warmTarget = 0, nextChirp = 4, lastWarm = -1;
  const seen = new Map(), cycle = {}, lightNow = { ...DAY };
  const cA = new THREE.Color(), cB = new THREE.Color();
  const P = ctx.player;

  const itemOf = (id) => D.items.find((i) => i.id === id);
  const spotOf = (id) => SPOT[id];

  Promise.all([fetch(new URL('../../data/offscreen.json', import.meta.url)).then((r) => r.json()), loadLeafKit()]).then(([d, kit]) => {
    D = d;
    garden = buildGarden({ root, built, kit, lite: ctx.lite });
    props = buildProps(kit);
    const extra = [];
    props.forEach((p) => {
      root.add(p.g);
      const s = spotOf(p.id), it = itemOf(p.id);
      extra.push({ p: [s.x, 0.017, s.z], s: { picnic: [2.6, 1, 1.9], xe: [1.5, 1, 0.8], bong: [1.2, 1, 0.8], ve: [1.0, 1, 1.0], sach: [1.3, 1, 1.0], cay: [1.8, 1, 1.0] }[p.id] });
      const lb = label(it.tag, 0.75); lb.position.set(s.x, LABEL_Y[p.id], s.z); lb.userData.id = p.id; root.add(lb); labels.push(lb);
      ctx.picker.register({ object: p.g, reach: 20, haloAt: [0, LABEL_Y[p.id] * 0.55, 0], haloSize: 1.7, selected: () => cur === p.id, onTap: () => tap(p.id) });
    });
    garden.finishShadows(extra);
    garden.obstacles.forEach((o) => built.obstacles.push({ x: c.x + o.x, z: c.z + o.z, r: o.r }));
    for (const [id, r] of [['sach', 0.5], ['ve', 0.55], ['cay', 0.9]]) { const s = spotOf(id); built.obstacles.push({ x: c.x + s.x + (id === 'cay' ? 0.15 : 0), z: c.z + s.z + (id === 'cay' ? 0.1 : 0), r }); }
    garden.setLite(ctx.lite); garden.setWarm(0);
    ready = true;
  }).catch((e) => console.warn('Phòng Ngoài màn hình lỗi khi dựng', e));

  /* Reset đứng cạnh món đồ, hơi lệch sang bên để không che nó */
  function standNear(id) {
    const s = spotOf(id), qx = P.x - c.x - s.x, qz = P.z - c.z - s.z, l = Math.hypot(qx, qz) || 1;
    const a = Math.atan2(qx, qz) + 0.7, d = 1.45;
    const x = Math.max(-6.6, Math.min(6.6, s.x + Math.sin(a) * d)), z = Math.max(-6.6, Math.min(6.6, s.z + Math.cos(a) * d));
    void l; return { x, z, face: Math.atan2(s.x - x, s.z - z) };
  }

  function tap(id) {
    if (!ready || dialogue.active) return;
    const it = itemOf(id), p = props.find((q) => q.id === id);
    ctx.visit('ngoai-man-hinh'); audio.unlock();
    if (phase === 'bye') { phase = 'day'; warmTarget = 0; }
    cur = id; stand = standNear(id); p.play();
    cycle[id] = cycle[id] === undefined ? Math.floor(Math.random() * it.suggestions.length) : (cycle[id] + 1) % it.suggestions.length;
    const text = it.suggestions[cycle[id]];
    clearTimeout(sayT); askIn = -1;
    sayT = setTimeout(() => {
      if (phase !== 'day' || dialogue.active) return;
      ctx.mascot.play('point'); ctx.say(text, 12000);
      seen.set(id, text);
      if (seen.size >= 3 && seen.size > askedAt) askIn = 11;   // đợi bạn đọc xong gợi ý rồi mới hỏi
    }, 1500);
  }

  /* hỏi chọn việc -> tạm biệt ở cổng vườn */
  async function ask() {
    if (dialogue.active || phase !== 'day') return;
    const tk = ++token, alive = () => tk === token;
    dialogue.start(() => { token++; askedAt = seen.size; });
    ctx.mascot.play('wave');
    if (!(await dialogue.say(D.ask.q, 500)) || !alive()) return;
    const it = await new Promise((res) => dialogue.replies([
      ...[...seen.keys()].map((id) => { const x = itemOf(id); return { label: `${x.icon} ${x.name}`, onClick: () => res(x) }; }),
      { label: D.ask.later, cls: 'ghost', onClick: () => { dialogue.end(); res(null); } },
    ]));
    if (!alive() || !it) return;
    if (!(await dialogue.say(it.chon, 450)) || !alive()) return;
    if (ctx.journey) await ctx.journey.offerPromise('ngoai-man-hinh');   // lời hẹn 'Nếu... thì...' (không ép, có 'Để lần sau')
    if (!alive()) return;
    if (!(await dialogue.say([it.an_toan ? el('p', {}, it.an_toan) : null, el('p', it.an_toan ? { class: 'small' } : {}, D.choose.intro)], 400)) || !alive()) return;
    let go = null, invited = false;
    while (go === null) {
      go = await new Promise((res) => dialogue.replies([
        { label: D.choose.go, cls: 'primary', onClick: () => res(true) },
        !invited && { label: D.choose.invite, onClick: () => res('invite') },
        { label: D.choose.stay, cls: 'ghost', onClick: () => res(false) },
      ]));
      if (!alive()) return;
      if (go === 'invite') {
        dialogue.replies([]); invited = true;
        const r = await shareInvite(it.invite);
        if (!(await dialogue.say([D.invite[r], r === 'fail' ? el('p', { class: 'small' }, it.invite) : null], 300)) || !alive()) return;
        go = null;
      }
    }
    if (!go) { dialogue.end(); return; }
    setOut({ id: it.id, name: it.name, startedAt: Date.now() });   // nhớ 'đang ra ngoài': tải lại trang vẫn hỏi 'Thế nào?'
    dialogue.replies([]);
    phase = 'bye'; warmTarget = 1; cur = null; ctx.mascot.play('walk');   // Reset đi ra cổng vườn, ánh sáng ấm dần
    await wait(3200); if (!alive()) return;
    ctx.mascot.play('wave');
    if (!(await dialogue.say([D.bye.line, el('p', { class: 'small' }, D.bye.care)], 600)) || !alive()) return;
    dialogue.replies([
      { label: D.bye.goodbye, cls: 'primary', onClick: () => { dialogue.end(); goAway(); } },
      { label: D.bye.stay, cls: 'ghost', onClick: () => { clearOut(); phase = 'day'; warmTarget = 0; dialogue.end(); } },
    ]);
  }

  /* màn tối dần trong lúc Reset vẫy tay; nút 'Mình về rồi' */
  function goAway() {
    ctx.mascot.play('wave'); away = true;
    if (!veil) veil = createVeil(D.veil, () => { away = false; welcomeBack(); });
    const o = getOut(); veil.show(o ? o.startedAt : Date.now());
  }

  /* về rồi: Reset hỏi 'Thế nào?', ghi offline-done (thung lũng thêm hạt). Gọi cả khi tải lại trang mà còn 'đang ra ngoài'. */
  async function welcomeBack() {
    const o = getOut(); if (!o || dialogue.active) return;
    const tk = ++token, alive = () => tk === token;
    dialogue.start(() => { token++; });
    phase = 'day'; warmTarget = 0; cur = null; ctx.mascot.play('wave');
    const name = (itemOf(o.id) || {}).name || o.name || '';
    if (!(await dialogue.say(D.back.ask.replace('{name}', name), 700)) || !alive()) return;
    const f = await new Promise((res) => dialogue.replies(D.back.feel.map((x) => ({ label: x.label, onClick: () => res(x) }))));
    if (!alive()) return;
    recordBack(o, D.back.feel.indexOf(f));
    if (ctx.journey) ctx.journey.addEvent('offline-done', 'ngoai-man-hinh');
    ctx.mascot.play('nod');
    if (!(await dialogue.say([f.say, el('p', { class: 'small' }, D.back.done)], 500)) || !alive()) return;
    dialogue.replies([{ label: D.ask.next, cls: 'primary', onClick: () => { dialogue.end(); ctx.mascot.play('wave'); } }]);
  }

  /* tiếng chim hót nhỏ (tạo trong máy; nhỏ dần khi trời chiều). Chưa nghe thử được ở máy tự kiểm. */
  function chirp(level) {
    const a = audio.getAudio(); if (!a || a.ctx.state !== 'running' || level < 0.02) return;
    const t = a.ctx.currentTime, base = 2300 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const o = a.ctx.createOscillator(), g = a.ctx.createGain(), t0 = t + i * 0.13;
      o.type = 'sine'; o.frequency.setValueAtTime(base * (1 + 0.1 * i), t0); o.frequency.exponentialRampToValueAtTime(base * (1.25 + 0.05 * i), t0 + 0.09);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.045 * level, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      o.connect(g); g.connect(a.master); o.start(t0); o.stop(t0 + 0.13);
    }
  }

  function reset() {
    token++; clearTimeout(sayT); clearTimeout(introT); if (veil) veil.hide(); away = false; needBack = false; askIn = -1; askedAt = 0; phase = 'day'; cur = null; stand = null; seen.clear(); warm = warmTarget = 0; lastWarm = -1;
  }

  return {
    busy: () => dialogue.active || away,
    lighting: lightNow,   // main.js đọc mỗi khung hình; đổi từ nắng ban ngày sang chiều ấm khi tạm biệt
    setLite(l) { if (garden) garden.setLite(l); },
    /** Reset: cạnh món đồ vừa chạm; tạm biệt thì đứng ở cổng vườn; còn lại đứng gần lối đi giữa vườn. */
    post() {
      if (phase === 'bye') return { x: GATE.x, z: GATE.z, pose: 'idle', face: Math.atan2(P.x - (c.x + GATE.x), P.z - (c.z + GATE.z)) };
      if (cur && stand) return { x: stand.x, z: stand.z, pose: 'idle', face: stand.face };
      return { x: 1.9, z: 2.3, pose: 'idle', face: Math.atan2(-1.9, -4.0) };
    },
    enter() {
      reset();
      needBack = !!getOut();   // còn 'đang ra ngoài' từ lần trước: hỏi 'Thế nào?' ngay khi vườn dựng xong
      // rooms.json còn câu cũ của bản demo thì thay bằng lời chào của vườn (khi orchestrator đã đổi rooms.json thì không cần)
      if (room && room.demo) introT = setTimeout(() => { if (D) ctx.say(D.intro, 9000); }, 700);
    },
    leave() { reset(); },
    intro() { ctx.say(D ? D.intro : room.enter, 9000); ctx.mascot.play('point'); },
    update(t, dt, isActive) {
      uTime.value = t;
      root.visible = isActive;
      if (!ready || !isActive) return;
      if (veil) veil.tick();
      if (needBack && ready && !dialogue.active && !away) { needBack = false; welcomeBack(); }
      props.forEach((p) => p.update(t, dt));
      for (const lb of labels) lb.rotation.y = Math.atan2(P.x - (c.x + lb.position.x), P.z - (c.z + lb.position.z));
      warm += (warmTarget - warm) * (1 - Math.exp(-dt * 0.6));
      if (Math.abs(warm - lastWarm) > 0.002) {
        lastWarm = warm; garden.setWarm(warm);
        cA.setHex(DAY.sky).lerp(cB.setHex(DUSK.sky), warm); lightNow.sky = cA.getHex();
        cA.setHex(DAY.ground).lerp(cB.setHex(DUSK.ground), warm); lightNow.ground = cA.getHex();
        cA.setHex(DAY.sunColor).lerp(cB.setHex(DUSK.sunColor), warm); lightNow.sunColor = cA.getHex();
        lightNow.hemi = DAY.hemi + (DUSK.hemi - DAY.hemi) * warm; lightNow.sun = DAY.sun + (DUSK.sun - DAY.sun) * warm;
      }
      if (askIn > 0 && phase === 'day' && !dialogue.active) { askIn -= dt; if (askIn <= 0) { askIn = -1; ask(); } }
      nextChirp -= dt; if (nextChirp <= 0) { nextChirp = 3 + Math.random() * 6; chirp(1 - 0.85 * warm); }
      // lúc cho dịu: khi mở khung tạm biệt, không để câu "ambient" chen vào (dialogue.speak đã tự bỏ qua khi đang hội thoại)
    },
  };
}
