// Đèn chú ý (phòng Trò chơi): trò "dừng lại trước khi chạm" (go / no-go) trên một giá gỗ treo 5 đèn lồng.
// Đèn XANH tròn có dấu tích thì chạm; đèn CAM hình thoi có dấu gạch chéo thì để yên. Khoảng 1 phút, nhịp chậm, có kết thúc rõ.
// Phân biệt bằng hình dạng và dấu, không chỉ bằng màu. Không âm thanh thắng-thua, không điểm dồn dập. Chữ ở data/games.json.
import * as THREE from 'three';
import { vatLieu, bongMem } from '../real/vatlieu.js';
import { proxy } from './parts.js';
import { glow, lightPool } from './parts.js';
import { RACK } from './games-props.js';
import { chime } from '../audio.js';
import { bake, cardTexture, paper, drawSymbol, makeBell, bellLabels, hopBo, FONT, SPEED } from './games-util.js';

const N_LAMP = 5, GAP_X = 1.15, BEAM_Y = 2.72, LAMP_Y = 1.78;
const GO = 0x3fbf6a, NOGO = 0xf0702a, OFF = 0xe9dcc2;
export const RACK_RESET = { x: RACK.x + 3.0, z: RACK.z + 1.4 };
const STOOL = { x: RACK.x - 3.3, z: RACK.z + 1.5 };   // bên trái giá để chuông và nhãn không che đèn
const ON_SEC = 1.6;                    // đèn sáng bao lâu
const rnd = (a, b) => a + Math.random() * (b - a);

/** Dãy lượt chơi: ~30% đèn cam, hai lượt đầu luôn là đèn xanh, không quá 2 đèn cam liền nhau, không sáng cùng một đèn hai lần liền. */
function makeTrials(n) {
  const out = []; let nogoRun = 0, last = -1;
  for (let i = 0; i < n; i++) {
    const nogo = i >= 2 && nogoRun < 2 && Math.random() < 0.32;
    nogoRun = nogo ? nogoRun + 1 : 0;
    let lamp; do { lamp = Math.floor(Math.random() * N_LAMP); } while (lamp === last);
    last = lamp; out.push({ nogo, lamp, tapped: false });
  }
  return out;
}

export function createLanternStation({ built, ctx, data, seq, onPlayed, played }) {
  const group = built.group, picker = ctx.picker, D = data.lanterns, c = built.center;
  const addObs = (x, z, r) => built.obstacles.push({ x: c.x + x, z: c.z + z, r, guideOk: true });
  const dark = vatLieu('goToi', [1, 1], { emissive: 0x4a3222, emissiveIntensity: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0b055, metalness: 0.55, roughness: 0.35 });
  const rk = new THREE.Group(); rk.position.set(RACK.x, 0, RACK.z); group.add(rk);

  /* giá gỗ: hai trụ, xà ngang, chân đế, hai thanh đỡ bảng */
  rk.add(new THREE.Mesh(bake([
    { geo: hopBo(0.15, BEAM_Y + 0.07, 0.15, 0.02), pos: [-3.05, (BEAM_Y + 0.07) / 2, 0] }, { geo: hopBo(0.15, BEAM_Y + 0.07, 0.15, 0.02), pos: [3.05, (BEAM_Y + 0.07) / 2, 0] },
    { geo: hopBo(6.4, 0.15, 0.18, 0.025), pos: [0, BEAM_Y, 0] },
    { geo: hopBo(0.6, 0.07, 0.6, 0.02), pos: [-3.05, 0.035, 0] }, { geo: hopBo(0.6, 0.07, 0.6, 0.02), pos: [3.05, 0.035, 0] },
    { geo: hopBo(0.07, 0.55, 0.07, 0.01), pos: [-1.2, BEAM_Y + 0.32, -0.05] }, { geo: hopBo(0.07, 0.55, 0.07, 0.01), pos: [1.2, BEAM_Y + 0.32, -0.05] },
  ]), dark));
  addObs(RACK.x - 3.05, RACK.z, 0.3); addObs(RACK.x + 3.05, RACK.z, 0.3);
  const sh = bongMem(7, 1.4, 0.35); sh.position.set(0, 0.013, 0.1); rk.add(sh);

  /* bảng chú giải: tên góc + hai biểu tượng (khác hình và dấu, không chỉ khác màu) */
  const boardTex = (done) => cardTexture(1024, 300, (g, w, h) => {
    paper(g, w, h, done ? '#3f9456' : '#6f9fb5');
    g.fillStyle = '#3a2a20'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `700 54px ${FONT}`; g.fillText('Đèn chú ý' + (done ? '  ✓' : ''), w / 2, 58);
    g.fillStyle = '#' + new THREE.Color(GO).getHexString(); g.beginPath(); g.arc(250, 188, 62, 0, 6.3); g.fill();
    drawSymbol(g, 'ok', 250, 188, 70, '#ffffff');
    g.fillStyle = '#3a2a20'; g.textAlign = 'left'; g.font = `700 64px ${FONT}`; g.fillText(D.legend.go, 340, 190);
    g.fillStyle = '#' + new THREE.Color(NOGO).getHexString(); g.beginPath(); g.moveTo(640, 118); g.lineTo(708, 188); g.lineTo(640, 258); g.lineTo(572, 188); g.closePath(); g.fill();
    drawSymbol(g, 'stop', 640, 188, 64, '#ffffff');
    g.fillStyle = '#3a2a20'; g.fillText(D.legend.stop, 740, 190);
  });
  const normalTex = boardTex(false);
  const boardMat = new THREE.MeshBasicMaterial({ map: normalTex, toneMapped: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.97), boardMat); board.position.set(0, BEAM_Y + 0.9, 0.02); rk.add(board);
  const boardBack = new THREE.Mesh(bake([{ geo: hopBo(3.4, 1.05, 0.05, 0.015), pos: [0, BEAM_Y + 0.9, -0.03] }]), dark); rk.add(boardBack);
  const doneTex = boardTex(true);

  /* thanh thời gian mảnh trên xà (cạn dần trong lúc chơi) */
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.045).translate(2.9, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe3b25a, toneMapped: false }));
  bar.position.set(-2.9, BEAM_Y, 0.095); bar.visible = false; rk.add(bar);

  /* đèn lồng: lồng sắt (ghép một khối) + lõi sáng đổi hình + dấu + quầng */
  const cageGeo = bake([
    { geo: new THREE.ConeGeometry(0.31, 0.17, 4, 1), pos: [0, 0.39, 0], rot: [0, Math.PI / 4, 0] },
    { geo: new THREE.CylinderGeometry(0.27, 0.23, 0.05, 4), pos: [0, -0.31, 0], rot: [0, Math.PI / 4, 0] },
    { geo: new THREE.CylinderGeometry(0.28, 0.28, 0.03, 4), pos: [0, 0.305, 0], rot: [0, Math.PI / 4, 0] },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({ geo: new THREE.BoxGeometry(0.025, 0.62, 0.025), pos: [sx * 0.2, 0, sz * 0.2] })),
    { geo: new THREE.CylinderGeometry(0.008, 0.008, BEAM_Y - LAMP_Y - 0.47, 6), pos: [0, 0.475 + (BEAM_Y - LAMP_Y - 0.47) / 2, 0] },
  ]);
  const sphere = new THREE.SphereGeometry(0.2, 20, 14), octa = new THREE.OctahedronGeometry(0.29, 0);
  const symTex = {
    go: cardTexture(128, 128, (g) => drawSymbol(g, 'ok', 64, 64, 80, '#ffffff')),
    nogo: cardTexture(128, 128, (g) => drawSymbol(g, 'stop', 64, 64, 76, '#ffffff')),
  };
  const lamps = [];
  for (let i = 0; i < N_LAMP; i++) {
    const pivot = new THREE.Group(); pivot.position.set((i - 2) * GAP_X, BEAM_Y, 0.0); rk.add(pivot);   // lắc nhẹ quanh xà
    const body = new THREE.Group(); body.position.y = LAMP_Y - BEAM_Y; pivot.add(body);
    body.add(new THREE.Mesh(cageGeo, dark));
    const coreMat = new THREE.MeshStandardMaterial({ color: OFF, emissive: 0xffd9a0, emissiveIntensity: 0.25, roughness: 0.5 });
    const core = new THREE.Mesh(sphere, coreMat); body.add(core);
    const sym = new THREE.Sprite(new THREE.SpriteMaterial({ map: symTex.go, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
    sym.scale.setScalar(0.3); sym.renderOrder = 7; body.add(sym);
    const hl = glow(0xffd9a0, 1.8, 0.0); body.add(hl);
    body.add(Object.assign(proxy(0.52, 0), { name: 'hit' }));
    const lamp = { pivot, body, core, coreMat, sym, hl, kind: 'off', k: 0, target: 0, shake: 0, ring: 0 };
    lamps.push(lamp);
    picker.register({
      object: body, reach: 30, halo: false, tag: 'games',
      enabled: () => phase === 'play' && cur && cur.lamp === i && cur.on && !cur.tapped,
      onTap: () => tapLamp(i),
    });
  }
  const pool = lightPool(0xffd9a0, 1.2, 0.0); pool.position.y = 0.035; rk.add(pool);

  /* bục có chuông đồng (bắt đầu / dừng / chơi lại) */
  const stool = new THREE.Group(); stool.position.set(STOOL.x, 0, STOOL.z); group.add(stool);
  stool.add(new THREE.Mesh(bake([
    { geo: new THREE.CylinderGeometry(0.32, 0.36, 0.06, 20), pos: [0, 0.78, 0] },
    { geo: new THREE.CylinderGeometry(0.2, 0.28, 0.75, 16), pos: [0, 0.375, 0] },
  ]), vatLieu('go', [1, 1], { color: 0xe6c898, emissive: 0x6a4a30, emissiveIntensity: 0.5 })));
  const sb = bongMem(1.3, 1.3, 0.5); sb.position.y = 0.013; stool.add(sb);
  addObs(STOOL.x, STOOL.z, 0.4);
  const bell = makeBell(dark, brass); bell.position.y = 0.81; stool.add(bell);
  bell.add(proxy(0.4, 0.12));
  const bLabel = bellLabels({ start: data.bell.start, stop: data.bell.stop, again: data.bell.again }); bLabel.position.set(0, 1.55, 0); stool.add(bLabel);

  /* trạng thái trò chơi */
  let phase = 'idle';          // idle | brief | play | end
  let trials = [], ti = -1, cur = null, gapLeft = 0, tally = null;
  const bellOn = () => phase === 'idle' || phase === 'end' || phase === 'play' || phase === 'brief';
  picker.register({ object: bell, reach: 30, haloAt: [0, 0.18, 0], haloSize: 1.0, haloColor: 0xfde68a, tag: 'games', enabled: bellOn, onTap: () => { bell.userData.press = 1; onBell(); } });
  const say = (t, ms = 8000) => ctx.say(t, ms);
  const setBell = (n) => bLabel.userData.set(n);

  function light(i, kind) { const l = lamps[i]; l.kind = kind; l.target = 1; l.shake = 0; l.sym.material.map = kind === 'go' ? symTex.go : symTex.nogo; l.core.geometry = kind === 'go' ? sphere : octa; }
  function dim(i) { lamps[i].target = 0; }

  function onBell() {
    if (phase === 'idle' || phase === 'end') begin();
    else if (phase === 'brief' || phase === 'play') abort(true);
  }

  function begin() {
    phase = 'brief'; setBell('stop'); ctx.visit('tro-choi'); ctx.mascot.play('point');
    tally = { goTotal: 0, goHit: 0, nogoTotal: 0, nogoStop: 0, wrongTap: 0 };
    say(D.rules, played() ? 5000 : 7000);
    let t0 = played() ? 5.2 : 7.2;
    if (!played()) { seq.later(t0, () => say(D.rules2, 4200)); t0 += 4.6; }
    seq.later(t0, () => say(D.ready, 1600));
    seq.later(t0 + 1.8, startPlay);
  }

  function startPlay() {
    if (phase !== 'brief') return;
    phase = 'play'; trials = makeTrials(D.trials); ti = -1; cur = null; gapLeft = 0.8; bar.visible = true; bar.scale.x = 1;
  }

  function nextTrial() {
    ti++;
    if (ti >= trials.length) { finish(); return; }
    cur = { ...trials[ti], on: true, t: 0, endAt: ON_SEC };
    light(cur.lamp, cur.nogo ? 'nogo' : 'go');
  }

  function endTrial() {
    if (!cur) return;
    if (cur.nogo) { tally.nogoTotal++; if (!cur.tapped) tally.nogoStop++; else tally.wrongTap++; }
    else { tally.goTotal++; if (cur.tapped) tally.goHit++; }
    dim(cur.lamp); cur = null; gapLeft = rnd(0.9, 1.4);
  }

  function tapLamp(i) {
    if (!cur || cur.lamp !== i || cur.tapped || !cur.on) return;
    cur.tapped = true;
    if (!cur.nogo) { lamps[i].ring = 1; cur.endAt = Math.min(cur.endAt, cur.t + 0.35); }   // chạm đúng: đèn dịu đi và tắt nhẹ
    else { lamps[i].shake = 1; cur.endAt = Math.min(cur.endAt, cur.t + 0.5); }             // chạm nhầm: đèn lắc rất khẽ, không chê
  }

  function abort(speak) {
    seq.clear();
    for (let i = 0; i < N_LAMP; i++) dim(i);
    cur = null; phase = 'idle'; bar.visible = false; setBell('start');
    if (speak) { say(D.stopped, 6000); ctx.mascot.play('nod'); }
  }

  function finish() {
    phase = 'end'; bar.visible = false; cur = null; setBell('again');
    onPlayed();
    const rate = tally.nogoTotal ? tally.nogoStop / tally.nogoTotal : 1;
    const remark = rate >= D.thresholds.high ? D.remarkHigh : rate >= D.thresholds.mid ? D.remarkMid : D.remarkLow;
    try { chime(); } catch { /* âm thanh có thể chưa mở */ }
    ctx.mascot.play('nod');
    say(D.result.replace('{s}', tally.nogoStop).replace('{m}', tally.nogoTotal).replace('{h}', tally.goHit).replace('{g}', tally.goTotal), 7000);
    seq.later(7.2, () => { if (phase === 'end') say(remark, 7000); });
    seq.later(14.6, () => { if (phase === 'end') say(D.note, 11000); });
    seq.later(26, () => { if (phase === 'end') say(D.safety, 9000); });
  }

  function reset() { abort(false); }
  reset();

  return {
    busy: () => phase === 'brief' || phase === 'play',
    setPlayed(on) { board.material.map = on ? doneTex : normalTex; board.material.needsUpdate = true; },
    stop(msg = true) { if (phase === 'brief' || phase === 'play') abort(msg); else reset(); },
    reset,
    update(dt, t) {
      if (phase === 'play') {
        const dd = dt * SPEED;
        if (cur) { cur.t += dd; if (cur.t >= cur.endAt) endTrial(); }
        else { gapLeft -= dd; if (gapLeft <= 0) nextTrial(); }
        bar.scale.x = Math.max(0.001, 1 - (ti + (cur ? cur.t / ON_SEC : 0)) / trials.length);
      }
      const a = 1 - Math.exp(-dt * 9);
      let litAt = -1;
      lamps.forEach((l, i) => {
        l.k += (l.target - l.k) * a;
        if (l.target === 0 && l.k < 0.03) { l.kind = 'off'; l.k = 0; }
        const col = l.kind === 'go' ? GO : l.kind === 'nogo' ? NOGO : OFF;
        l.coreMat.color.setHex(OFF).lerp(new THREE.Color(col), l.kind === 'off' ? 0 : l.k);
        l.coreMat.emissive.setHex(l.kind === 'off' ? 0xffd9a0 : col);
        l.coreMat.emissiveIntensity = l.kind === 'off' ? 0.25 + Math.sin(t * 0.8 + i) * 0.03 : 0.25 + l.k * 1.0;
        l.core.scale.setScalar(0.9 + 0.12 * l.k);
        l.sym.material.opacity = l.k * 0.95; l.sym.visible = l.k > 0.02;
        l.hl.material.opacity = l.k * 0.55; l.hl.material.color.setHex(l.kind === 'off' ? 0xffd9a0 : col); l.hl.scale.setScalar(1.6 + l.ring * 0.8);
        l.ring = Math.max(0, l.ring - dt * 1.6); l.shake = Math.max(0, l.shake - dt * 1.4);
        l.pivot.rotation.z = Math.sin(t * 0.5 + i * 1.3) * 0.02 + Math.sin(l.shake * 18) * l.shake * 0.05;
        l.pivot.rotation.x = Math.cos(t * 0.37 + i) * 0.012;
        if (l.k > 0.3 && l.kind !== 'off') litAt = i;
      });
      if (litAt >= 0) { pool.position.x = (litAt - 2) * GAP_X; pool.material.color.setHex(lamps[litAt].kind === 'go' ? GO : NOGO); pool.material.opacity = lamps[litAt].k * 0.28; }
      else pool.material.opacity = 0;
      bell.userData.press = Math.max(0, bell.userData.press - dt * 4);
      bell.children[1].position.y = 0.05 - bell.userData.press * 0.025;
      bLabel.position.y = 1.55 + Math.sin(t * 1.6) * 0.012;
    },
  };
}
