// Nhìn lâu (phòng Trò chơi, góc thứ ba): giá vẽ có bức tranh nhiều chi tiết nhỏ. Chạm vào tranh, chọn 60/90/120 giây, tranh mở ra
// (không nhấp nháy, nhịp chậm), hết giờ tấm vải phủ xuống và Reset hỏi 3 câu, bạn chạm nút trả lời. Kết quả lưu trên máy (khoá games.look),
// lần sau Reset so với chính bạn. Chữ ở data/games.json -> look. Thử nhanh: ?fast (nhân 6 thời gian) hoặc ?looksec=8.
import * as THREE from 'three';
import { vatLieu, bongMem } from '../real/vatlieu.js';
import { proxy } from './parts.js';
import { chime } from '../audio.js';
import { dialogue } from '../dialogue.js';
import { load, save } from '../storage.js';
import { today } from '../journey/store.js';
import { bake, cardTexture, hopBo, FONT, SPEED, ease } from './games-util.js';
import { drawArt, ART_W, ART_H } from './games-look-art.js';

export const EASEL = { x: 5.6, z: 1.3 };
export const LOOK_RESET = { x: 4.4, z: 3.7 };
const KEY = 'games.look';
const PW = 2.7, PH = PW * ART_H / ART_W, PY = 1.95;        // tranh: rộng, cao, tâm cao
const FACE = Math.atan2(2.4 - EASEL.x, 3.0 - EASEL.z);       // giá quay mặt về phía chỗ người chơi đứng
const pick = (arr, n) => arr[n % arr.length];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));
const secOverride = Number(new URLSearchParams(location.search).get('looksec')) || 0;

export function createLookStation({ built, ctx, data, seq, onPlayed }) {
  const group = built.group, picker = ctx.picker, D = data.look, c = built.center;
  const addObs = (x, z, r) => built.obstacles.push({ x: c.x + x, z: c.z + z, r, guideOk: true });
  const dark = vatLieu('goToi', [1, 1], { emissive: 0x4a3222, emissiveIntensity: 0.5 });
  const wood = vatLieu('go', [1.4, 0.6], { color: 0xf3d6aa, emissive: 0x6a4a30, emissiveIntensity: 0.55 });

  const es = new THREE.Group(); es.position.set(EASEL.x, 0, EASEL.z); es.rotation.y = FACE; group.add(es);
  /* giá vẽ: hai chân trước chéo nhẹ, chân sau, khung tranh, thanh đỡ */
  es.add(new THREE.Mesh(bake([
    { geo: hopBo(0.09, 3.0, 0.09, 0.015), pos: [-1.62, 1.5, -0.08], rot: [-0.06, 0, 0.03] }, { geo: hopBo(0.09, 3.0, 0.09, 0.015), pos: [1.62, 1.5, -0.08], rot: [-0.06, 0, -0.03] },
    { geo: hopBo(0.09, 2.7, 0.09, 0.015), pos: [0, 1.35, -0.75], rot: [0.28, 0, 0] },
    { geo: hopBo(PW + 0.55, 0.07, 0.34, 0.02), pos: [0, PY - PH / 2 - 0.4, 0.1] },
    { geo: hopBo(PW + 0.2, 0.09, 0.14, 0.02), pos: [0, PY + PH / 2 + 0.12, 0.05] },
    { geo: hopBo(PW + 0.2, 0.09, 0.14, 0.02), pos: [0, PY - PH / 2 - 0.12, 0.05] },
    { geo: hopBo(0.09, PH + 0.3, 0.14, 0.02), pos: [-PW / 2 - 0.1, PY, 0.05] }, { geo: hopBo(0.09, PH + 0.3, 0.14, 0.02), pos: [PW / 2 + 0.1, PY, 0.05] },
    { geo: hopBo(PW + 0.15, PH + 0.2, 0.05, 0.015), pos: [0, PY, 0.0] },
  ]), wood));
  const sh = bongMem(3.4, 2.2, 0.4); sh.position.set(0, 0.013, -0.2); es.add(sh);
  addObs(EASEL.x, EASEL.z, 0.7);
  const trayShadow = bongMem(1.2, 1.2, 0.3); trayShadow.position.set(0, 0.012, 1.1); es.add(trayShadow);

  /* bức tranh (vẽ lại mỗi lượt theo bộ tranh) */
  const paintMat = new THREE.MeshBasicMaterial({ color: 0xe9dcc2, toneMapped: false });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), paintMat); painting.position.set(0, PY, 0.05); es.add(painting);
  let curTex = null;
  const paintSet = (set) => {
    const t = cardTexture(ART_W, ART_H, (g) => drawArt(g, set, D.colors));
    if (curTex) curTex.dispose();
    curTex = t; paintMat.map = t; paintMat.color.setHex(0xffffff); paintMat.needsUpdate = true;
  };

  /* tấm vải che: rủ từ thanh trên xuống (thu scale.y), có chữ "Nhìn lâu" + nhắc chạm */
  const coverTex = cardTexture(1024, 700, (g, w, h) => {
    g.fillStyle = '#efe0c2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,110,70,.12)'; g.lineWidth = 3;
    for (let x = 18; x < w; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, h); g.stroke(); }
    g.fillStyle = '#c9805f'; g.fillRect(0, h - 36, w, 36);
    g.fillStyle = '#6a4630'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 120px ${FONT}`; g.fillText(D.cover, w / 2, h * 0.4);
    g.font = `600 52px ${FONT}`; g.fillStyle = '#8a5a33'; g.fillText(D.coverHint, w / 2, h * 0.62);
    // một con mắt nhắm lại mảnh: tranh đang nghỉ
    g.strokeStyle = '#8a5a33'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 0.84 - 22, 36, 0.3, Math.PI - 0.3); g.stroke();
  });
  const coverPivot = new THREE.Group(); coverPivot.position.set(0, PY + PH / 2 + 0.03, 0.1); es.add(coverPivot);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.1, PH + 0.06).translate(0, -(PH + 0.06) / 2, 0), new THREE.MeshBasicMaterial({ map: coverTex, toneMapped: false }));
  coverPivot.add(cover);
  let ck = 1;   // 1 = phủ kín, 0 = mở hết

  /* thanh thời gian mảnh dưới khung (cạn rất chậm) */
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.04).translate(PW / 2, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe3b25a, toneMapped: false }));
  bar.position.set(-PW / 2, PY - PH / 2 - 0.27, 0.12); bar.visible = false; es.add(bar);

  /* thẻ "Xem đủ rồi" đặt trên thanh ngang dưới tranh */
  const enoughTex = cardTexture(420, 130, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = '#8a5a33'; g.stroke();
    g.fillStyle = '#3a2a20'; g.font = `700 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.enough, w / 2, h / 2 + 3);
  });
  const enough = new THREE.Group(); enough.position.set(PW / 2 - 0.5, PY - PH / 2 - 0.4 + 0.19, 0.2); es.add(enough);
  enough.add(new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.27), new THREE.MeshBasicMaterial({ map: enoughTex, transparent: true, toneMapped: false })));
  enough.add(Object.assign(proxy(0.45, 0), { name: 'enough-hit' }));
  enough.visible = false;

  /* vùng chạm */
  const hit = Object.assign(proxy(1.5, PY), { name: 'look-easel' }); hit.position.z = 0.3; es.add(hit);
  picker.register({
    object: enough, reach: 30, haloAt: [0, 0, 0.05], haloSize: 0.9, haloColor: 0xfde68a, tag: 'games',
    enabled: () => st === 'watch', onTap: () => finishWatch(true),
  });
  picker.register({
    object: hit, reach: 30, haloAt: [0, 0, 0], haloSize: 3.2, haloColor: 0xfde68a, tag: 'games',
    enabled: () => st === 'idle' || st === 'end', onTap: () => startChoose(),
  });

  /* trạng thái */
  let st = 'idle';          // idle | choose | watch | cover | ask | end
  let tk = 0, remain = 0, total = 0, midSaid = false, setIdx = 0;
  const say = (t, ms = 8000) => ctx.say(t, ms);
  const hist = () => load(KEY, { history: [] }).history || [];
  const dlgStart = () => { const my = ++tk; dialogue.start(() => { if (tk === my) reset(); }); return my; };
  const dlgEnd = () => { tk++; dialogue.end(); };

  function startChoose() {
    if (st !== 'idle' && st !== 'end') return;
    const my = dlgStart(); st = 'choose'; ctx.visit('tro-choi'); ctx.mascot.play('point');
    const h = hist(), last = h[h.length - 1];
    (async () => {
      const intro = [D.intro];
      if (last) intro.push(fill(D.prev, { p: last.right, t: last.total }));
      intro.push(D.askTime);
      if (!(await dialogue.say(intro, 500))) return;
      const sec = await new Promise((res) => dialogue.replies([
        ...D.durations.map((s) => ({ label: fill(D.seconds, { s }), onClick: () => res(s) })),
        { label: D.later, cls: 'ghost', onClick: () => res(0) },
      ]));
      if (my !== tk) return;
      dialogue.replies([]);
      if (!sec) { await dialogue.say(D.laterSay, 450); if (my !== tk) return; dlgEnd(); st = 'idle'; return; }
      dlgEnd(); beginWatch(secOverride || sec);
    })();
  }

  function beginWatch(sec) {
    const h = hist(); setIdx = h.length ? (h[h.length - 1].set + 1) % D.sets.length : 0;
    paintSet(D.sets[setIdx]);
    st = 'watch'; total = remain = sec; midSaid = false; bar.visible = true; bar.scale.x = 1; enough.visible = true;
    ctx.mascot.play('nod'); say(D.watchStart, 9000);
  }

  function finishWatch(early) {
    if (st !== 'watch') return;
    st = 'cover'; bar.visible = false; enough.visible = false; ctx.mascot.play('nod');
    try { chime(); } catch { /* âm thanh có thể chưa mở */ }
    say(D.watchEnd, 3500);
    seq.later(2.6, () => { if (st === 'cover') runQuestions(); });
  }

  function runQuestions() {
    const my = dlgStart(); st = 'ask';
    const set = D.sets[setIdx], Q = set.questions, n = Q.length;
    (async () => {
      let right = 0;
      for (let i = 0; i < n; i++) {
        const q = Q[i];
        dialogue.progress(i + 1, n);
        if (!(await dialogue.say(i === 0 ? [D.questionsIntro, q.ask] : q.ask, 450))) return;
        const pickIdx = await new Promise((res) => dialogue.replies(q.options.map((o, j) => ({ label: o, onClick: () => res(j) }))));
        if (my !== tk) return;
        const ok = pickIdx === q.answer; if (ok) right++;
        dialogue.replies([]); ctx.mascot.play(ok ? 'nod' : 'idle');
        if (!(await dialogue.say(ok ? pick(D.right, i + right) : fill(D.wrong, { a: q.options[q.answer] }), 350))) return;
        await new Promise((res) => dialogue.replies([{ label: D.next, cls: 'primary', onClick: res }]));
        if (my !== tk) return;
        dialogue.replies([]);
      }
      dialogue.progress(0, 0);
      const h = hist(), prev = h[h.length - 1];
      save(KEY, { history: [...h, { date: today(), set: setIdx, right, total: n, secs: total }].slice(-30) });
      onPlayed();
      if (ctx.journey) ctx.journey.addEvent('look-done', 'tro-choi');
      st = 'review';   // vải mở ra lại để đối chiếu
      const lines = [fill(D.result, { n: right, t: n })];
      if (prev) { lines.push(fill(right > prev.right ? D.compareMore : right === prev.right ? D.compareSame : D.compareLess, { p: prev.right, n: right, t: n })); lines.push(D.compareNote); }
      else lines.push(D.first);
      if (!(await dialogue.say(lines, 600))) return;
      await new Promise((res) => dialogue.replies([{ label: D.next, cls: 'primary', onClick: res }]));
      if (my !== tk) return;
      dialogue.replies([]);
      if (!(await dialogue.say([D.note, D.safety], 700))) return;
      await new Promise((res) => dialogue.replies([{ label: D.next, cls: 'primary', onClick: res }]));
      if (my !== tk) return;
      dialogue.replies([]);
      if (ctx.journey) { await ctx.journey.offerPromise('tro-choi'); if (my !== tk) return; }
      dlgEnd(); st = 'end';
    })();
  }

  function reset() {
    tk++; seq.clear(); st = 'idle'; bar.visible = false; enough.visible = false; ck = 1; coverPivot.scale.y = 1;
  }
  function stop(msg = true) {
    const was = st !== 'idle' && st !== 'end';
    if (st === 'choose' || st === 'ask' || st === 'review') { tk++; dialogue.end(true); }
    reset();
    if (was && msg) say(D.stopped, 5000);
  }
  reset();

  return {
    busy: () => st === 'choose' || st === 'watch' || st === 'cover' || st === 'ask' || st === 'review',
    active: () => st !== 'idle' && st !== 'end',
    setPlayed() { /* có bảng tên trên cover, không cần dấu riêng */ },
    stop, reset,
    // dành cho kiểm thử
    _debug: () => ({ st, remain, setIdx }),
    update(dt, t) {
      if (st === 'watch') {
        remain -= dt * SPEED; bar.scale.x = Math.max(0.001, remain / total);
        if (!midSaid && remain < total * 0.5) { midSaid = true; say(D.watchMid, 8000); }
        if (remain <= 0) finishWatch(false);
      }
      // vải: mở khi xem hoặc xem lại, phủ khi chưa chơi / đang chờ trả lời
      const want = (st === 'watch' || st === 'review' || st === 'end') ? 0 : 1;
      ck += (want - ck) * (1 - Math.exp(-dt * (want ? 2.4 : 1.6)));
      const k = ease(Math.min(1, Math.max(0, ck)));
      coverPivot.scale.y = Math.max(0.001, k); coverPivot.visible = ck > 0.01;
      es.position.y = 0;
      enough.position.y = PY - PH / 2 - 0.21 + Math.sin(t * 1.3) * 0.006;
    },
  };
}
