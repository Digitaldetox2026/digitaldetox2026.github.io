// Phòng Hiểu cơ chế ("gian triển lãm") trong không gian 3D: 4 hiện vật cử động được + bàn "Mình làm gì được" + bảng nguồn tham khảo.
// Chạm hiện vật -> hiện vật chạy, Reset nói 2-3 bong bóng ngắn. Không khung chữ (trừ bảng nguồn). Chữ ở data/mechanism.json.
// Lưu trên máy (storage.js, khoá "mechanism.seen") những hiện vật đã xem.
import * as THREE from 'three';
import { buildShell, makeTweens, spotlight } from './mechanism-shell.js';
import { buildScroll, buildBox, buildTv, buildMirror, buildFinal, mergeStatic } from './mechanism-exhibits.js';
import { createSignposts } from './signposts.js';
import { createTrap } from './mechanism-trap.js';
import { label, mat } from './parts.js';
import { vatLieu, hopBo } from '../real/vatlieu.js';
import { openPanel, el } from '../ui.js';
import { load, save } from '../storage.js';

const FAST = location.search.includes('fast');   // ?fast: bỏ thời gian chờ để kiểm thử
let DATA = null;
try { DATA = await fetch(new URL('../../data/mechanism.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)); } catch { DATA = null; }

const IDS = ['scroll', 'box', 'tv', 'mirror', 'final'];
// vị trí các hiện vật trong phòng (toạ độ trong phòng, tâm phòng = 0,0), đi vòng từ trái qua phải rồi tới bàn giữa phòng
const POS = [{ x: -5.0, z: -1.6 }, { x: -2.8, z: -5.0 }, { x: 2.8, z: -5.0 }, { x: 5.0, z: -1.6 }, { x: 0, z: -0.8 }];
const LOOK = { x: 0, z: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, FAST ? 0 : ms));
const readMs = (t) => Math.min(9500, Math.max(4200, 2200 + t.length * 62));

export function createMechanismRoom(built, ctx) {
  const D = ctx.data.mechanism || DATA;
  if (!D) return null;                         // không đọc được chữ: để phòng chạy kiểu "Bản demo" cũ
  const group = built.group, picker = ctx.picker, c = built.center, X = D.exhibits, L = D.labels;
  const tw = makeTweens();
  const seen = location.search.includes('seen4') ? { scroll: true, box: true, tv: true, mirror: true } : load('mechanism.seen', {});   // ?seen4: kiểm thử, coi 4 hiện vật đầu đã xem
  let active = false, running = false, focus = -1, introSaid = false;
  const mState = { taps: 0, many: false };

  buildShell(built);
  const env = {
    group, look: LOOK, tw,
    obs: (x, z, r) => built.obstacles.push({ x: c.x + x, z: c.z + z, r }),
  };
  const reg = (object, onTap, haloAt, size = 2.4) =>
    picker.register({ object, reach: 30, haloAt, haloSize: size, haloColor: 0xfde68a, enabled: () => active, onTap });

  /* ---- hiện vật ---- */
  const ex = {
    scroll: buildScroll(env, POS[0], { name: X.scroll.name, book: L.book, end: L.end }),
    box: buildBox(env, POS[1], { name: X.box.name, hitText: L.hitText, missText: L.missText }),
    tv: buildTv(env, POS[2], { name: X.tv.name, switchLabel: L.switch, next: L.nextVideo, stopped: L.stoppedHere }),
    mirror: buildMirror(env, POS[3], { name: X.mirror.name }, X.mirror.topics),
    final: buildFinal(env, POS[4], { name: X.final.name, hourglass: L.hourglass, autoplayOff: L.autoplayOff, notifOff: L.notifOff }),
  };
  ex.box.g.scale.setScalar(1.2); ex.tv.g.scale.setScalar(1.2);   // hai hiện vật ở xa nhất làm lớn hơn chút để thấy rõ từ cửa
  const lightG = new THREE.Group(); group.add(lightG);
  const lights = POS.map((p) => spotlight(lightG, p.x, p.z, 0xffdca0, p.z > -1.5 && p.x === 0 ? 2.0 : 1.7));
  mergeStatic(lightG);
  // thẻ chủ đề đăng ký trước hiện vật gương (tia chạm chọn vật gần nhất, bằng nhau thì lấy cái đăng ký trước)
  ex.mirror.cards.forEach((card, i) => reg(card, () => mirrorPick(i), [0, 0, 0.1], 0.9));
  const taps = { scroll: runScroll, box: runBox, tv: runTv, mirror: mirrorIntro, final: runFinal };
  IDS.forEach((id) => reg(ex[id].g, () => taps[id](), ex[id].haloAt));
  for (const id of IDS) if (seen[id]) ex[id].dot.visible = true;
  for (const id of IDS) mergeStatic(ex[id].g);   // gộp khối đứng yên cho nhẹ máy (phần cử động đã gắn keep)

  /* ---- bảng nguồn tham khảo (nội dung dài nên dùng khung chữ) ---- */
  { const B = D.board, b = new THREE.Group(); b.position.set(-7.78, 0, 4.1); b.rotation.y = Math.PI / 2; group.add(b);   // z 4,1: không đè cửa sổ (z 1,6 ± 1,4)
    const wood = vatLieu('goToi', [1, 1], { color: 0x9c6f46 });
    const bd = new THREE.Mesh(hopBo(1.7, 1.2, 0.07, 0.02), wood); bd.position.y = 1.65; b.add(bd);
    const lb = label(B.name, 1.45, '#8a5a33'); lb.position.set(0, 1.78, 0.045); b.add(lb);
    const hint = label(L.tapRead, 1.0, '#4f7d65'); hint.position.set(0, 1.42, 0.045); b.add(hint);
    reg(b, openSources, [0, 1.65, 0.12], 1.8); built.obstacles.push({ x: c.x - 7.4, z: c.z + 4.1, r: 0.4 }); }
  function openSources() {
    const B = D.board, p = openPanel({ title: B.title });
    p.body.append(el('p', {}, B.intro), ...B.items.map((it) => el('div', { class: 'card' }, el('b', {}, it.ten), el('p', { class: 'small' }, it.nguon), el('p', {}, it.muc))), el('p', { class: 'small' }, B.foot));
  }

  const trap = createTrap({ ctx, T: D.trap });

  /* ---- biển chỉ đường tới phòng khác (hiện ở cuối vòng) ---- */
  const signs = createSignposts({
    group, picker, rooms: ctx.data.rooms.rooms, faceTo: { x: 0, z: 4 },
    spots: (n) => [{ x: -2.3, z: 0.9 }, { x: 2.3, z: 0.9 }, { x: 0, z: 3.4 }].slice(0, n),
    onGo: (id) => ctx.goto(id, { open: true }),
  });

  /* ---- vòng sáng mềm trên sàn chỉ hiện vật kế tiếp ---- */
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.85, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  ring.position.y = 0.03; group.add(ring);
  const nextIdx = () => IDS.findIndex((id) => !seen[id]);
  /** chỗ đứng xem hiện vật i: cách hiện vật khoảng 2,2 m về phía giữa phòng */
  const front = (i, d = 2.2, side = 0) => {
    const p = POS[i], dx = LOOK.x - p.x, dz = LOOK.z - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    return { x: p.x + ux * d + uz * side, z: p.z + uz * d - ux * side };
  };

  /* ---- chạy lời thoại ---- */
  function stopAll() {
    trap.cancel(); token++; running = false; tw.clear();
    for (const id of IDS) if (ex[id].reset) ex[id].reset();
  }
  let token = 0;
  function begin(id) {
    if (!active) return null;
    stopAll(); const tk = token; running = true; focus = IDS.indexOf(id);
    ctx.visit('hieu-co-che');
    return () => tk === token;
  }
  const finish = (alive) => { if (alive()) running = false; };
  async function talk(text, alive, anim) {
    if (!alive()) return false;
    if (anim) ctx.mascot.play(anim);
    ctx.say(text, readMs(text) + 800);
    await sleep(readMs(text));
    return alive();
  }
  async function lines(arr, alive) {
    for (let i = 0; i < arr.length; i++) if (!(await talk(arr[i], alive, i === 0 ? 'point' : 'nod'))) return false;
    return true;
  }
  function markSeen(id) {
    if (!seen[id]) { seen[id] = true; save('mechanism.seen', seen); }
    ex[id].dot.visible = true;
  }

  async function runScroll() {
    const alive = begin('scroll'); if (!alive) return;
    ex.scroll.boost(16);
    if (await lines(X.scroll.lines, alive)) markSeen('scroll');
    finish(alive);
  }

  let boxRuns = 0, misses = 0, hits = 0;
  async function runBox() {
    const alive = begin('box'); if (!alive) return;
    const E = X.box;
    if (!(await talk(E.intro, alive, 'point'))) return;
    const pat = [[0, 0, 1], [0, 1, 0], [1, 0, 0]][boxRuns++ % 3];
    for (const hit of pat) {
      const done = ex.box.pull(!!hit, alive);
      await sleep(1900);
      if (!alive()) return;
      const line = hit ? E.hit[hits++ % E.hit.length] : E.miss[misses++ % E.miss.length];
      ctx.say(line, 3600);
      await done;
      if (!alive()) return;
    }
    if (await lines(E.lines, alive)) markSeen('box');
    finish(alive);
  }

  async function runTv() {
    const alive = begin('tv'); if (!alive) return;
    const E = X.tv, T = ex.tv;
    T.reset();
    const auto = (async () => { if (!(await T.playClip(alive, 2.4)) || !(await T.countdown(alive))) return; if (!(await T.playClip(alive, 2.4))) return; await T.countdown(alive); })();
    if (!(await talk(E.lines[0], alive, 'point'))) return;
    T.ringBell();
    if (!(await talk(E.lines[1], alive, 'nod'))) return;
    await auto;
    if (!alive()) return;
    T.ringBell();
    const off = (async () => { await sleep(2600); if (alive()) await T.turnOff(alive); })();
    if (!(await talk(E.lines[2], alive, 'wave'))) return;
    await off;
    if (!alive()) return;
    markSeen('tv'); finish(alive);
  }

  async function mirrorIntro() {
    const alive = begin('mirror'); if (!alive) return;
    ex.mirror.clearFace(); mState.taps = 0; mState.many = false;
    await talk(X.mirror.intro, alive, 'point');
    finish(alive);
  }
  async function mirrorPick(i) {
    const alive = begin('mirror'); if (!alive) return;
    const E = X.mirror;
    ex.mirror.pick(i); mState.taps++;
    const cnt = Math.max(...ex.mirror.counts());
    if (cnt >= 4 && !mState.many) {
      mState.many = true;
      if (await talk(E.many, alive, 'nod') && await talk(E.after, alive, 'point')) markSeen('mirror');
    } else if (mState.taps === 1) await talk(E.first, alive, 'nod');
    finish(alive);
  }

  async function runFinal() {
    const alive = begin('final'); if (!alive) return;
    const E = X.final;
    ex.final.drain(alive);
    if (!(await talk(E.lines[0], alive, 'point'))) return;
    if (!(await talk(E.lines[1], alive, 'nod'))) return;
    signs.show([{ room: 'thoi-quen' }, { room: 'thu-thach' }]);
    if (!(await talk(E.lines[2], alive, 'wave'))) return;
    markSeen('final');
    if (IDS.every((id) => seen[id])) {
      if (D.trap) await trap.run();   // câu hỏi "cái bẫy nào" -> một cài đặt -> lời hẹn
      if (alive()) await talk(E.done, alive, 'wave');
    }
    finish(alive);
  }

  async function intro() {
    if (!active) active = true;
    const alive = begin(IDS[Math.max(0, nextIdx())]); if (!alive) return;
    focus = -1;
    const first = !introSaid && !IDS.some((id) => seen[id]);
    introSaid = true;
    if (first) await lines(D.intro, alive); else await talk(D.back, alive, 'wave');
    finish(alive);
  }

  const lite = lights.map((l) => l.cone);   // chế độ nhẹ: tắt chùm sáng (đã gộp trong lightG nên ẩn cả nhóm)

  return {
    busy: () => running,
    // ánh sáng ấm, sáng sủa như phòng triển lãm
    lighting: { hemi: 0.95, sky: 0xfff3e2, ground: 0xb89b78, sun: 0.35, sunColor: 0xffe6c0 },
    /** Reset đứng cạnh hiện vật đang xem (hoặc hiện vật kế tiếp), quay mặt về hiện vật. */
    post() {
      const i = focus >= 0 ? focus : (nextIdx() < 0 ? 4 : nextIdx());
      const p = i === 4 ? { x: 2.0, z: 0.7 } : front(i, 2.9, 1.6), t = POS[i];
      return { x: p.x, z: p.z, pose: 'idle', face: Math.atan2(t.x - p.x, t.z - p.z) };
    },
    enter() { active = true; signs.hide(); stopAll(); focus = -1; },
    leave() { active = false; signs.hide(); stopAll(); },
    intro,
    setLite(on) { lightG.visible = !on; },
    update(t, dt, isActive) {
      active = isActive;
      tw.update(dt);
      for (const id of IDS) ex[id].update(dt);
      signs.update(dt);
      const n = nextIdx(), show = isActive && n >= 0 && !running;
      ring.visible = show;
      if (show) { const f = front(n, 1.9); ring.position.x = f.x; ring.position.z = f.z; ring.material.opacity = 0.34 + Math.sin(t * 1.7) * 0.12; }
    },
  };
}
