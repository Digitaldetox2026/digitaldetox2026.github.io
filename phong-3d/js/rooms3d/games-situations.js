// Bàn tình huống (phòng Trò chơi): Reset kể từng tình huống bằng bong bóng, trên bàn có thẻ biểu tượng và hai tấm gỗ để chọn
// ("Giúp mình" / "Làm mình mệt"). Chạm tấm gỗ để chọn, Reset phản hồi nhẹ nhàng; chạm chuông đồng để sang tình huống kế.
// Hết 6 tình huống thì Reset tóm lại và hai biển chỉ đường mọc lên. Chữ ở data/games.json. Không điểm dồn dập, không tự chạy tiếp.
import * as THREE from 'three';
import { vatLieu, bongMem } from '../real/vatlieu.js';
import { textPlane } from '../scene.js';
import { proxy } from './parts.js';
import { createSignposts } from './signposts.js';
import { TABLE } from './games-props.js';
import { bake, cardTexture, paper, drawSymbol, makeBell, bellLabels, plaque, hopBo, FONT } from './games-util.js';

const TOP = 0.775;                       // mặt bàn
export const TABLE_RESET = { x: TABLE.x + 2.9, z: TABLE.z + 0.4 };   // chỗ Reset đứng cạnh bàn
const signSpots = (n) => [{ x: -6.9, z: -1.4 }, { x: -0.3, z: -0.6 }].slice(0, n);

export function createTableStation({ built, ctx, data, seq, onPlayed }) {
  const group = built.group, picker = ctx.picker, c = built.center, D = data.table, S = data.situations, total = S.length;
  const addObs = (x, z, r) => built.obstacles.push({ x: c.x + x, z: c.z + z, r, guideOk: true });
  const wood = vatLieu('go', [1.6, 0.6], { color: 0xf3d6aa, emissive: 0x6a4a30, emissiveIntensity: 0.55 }), dark = vatLieu('goToi', [1, 1], { emissive: 0x4a3222, emissiveIntensity: 0.5 });
  const tb = new THREE.Group(); tb.position.set(TABLE.x, 0, TABLE.z); group.add(tb);

  /* bàn gỗ: mặt bo cạnh, 4 chân, thanh giằng; bóng mềm dưới chân */
  tb.add(new THREE.Mesh(bake([{ geo: hopBo(4.2, 0.07, 1.2, 0.025), pos: [0, 0.74, 0] }]), wood));
  tb.add(new THREE.Mesh(bake([
    ...[[-2.0, -0.5], [2.0, -0.5], [-2.0, 0.5], [2.0, 0.5]].map(([x, z]) => ({ geo: hopBo(0.1, 0.71, 0.1, 0.015), pos: [x, 0.355, z] })),
    { geo: hopBo(3.9, 0.06, 0.06, 0.01), pos: [0, 0.2, -0.5] }, { geo: hopBo(3.9, 0.06, 0.06, 0.01), pos: [0, 0.2, 0.5] },
    { geo: hopBo(4.06, 0.1, 1.08, 0.02), pos: [0, 0.665, 0] },
  ]), dark));
  const sh = bongMem(5.0, 2.1, 0.5); sh.position.set(0, 0.013, 0.05); tb.add(sh);
  for (const dx of [-2.0, -1.0, 0, 1.0, 2.0]) addObs(TABLE.x + dx, TABLE.z, 0.66);

  /* bảng tên + dấu đã chơi */
  const plq = plaque(textPlane, data.plaque.table, '#c9805f', 2.4); plq.position.set(TABLE.x, 2.75, -7.95); group.add(plq);

  /* chuông đồng (bắt đầu / tiếp / chơi lại) + nhãn */
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0b055, metalness: 0.55, roughness: 0.35 });
  const bell = makeBell(dark, brass); bell.position.set(-1.75, TOP, 0.05); tb.add(bell);
  const hitB = proxy(0.38, 0.12); bell.add(hitB);
  const bLabel = bellLabels({ start: data.bell.start, next: data.bell.next, again: data.bell.again }); bLabel.position.set(-1.75, TOP + 0.68, 0.05); tb.add(bLabel);

  /* thẻ tình huống (đứng trên chân gỗ, nghiêng nhẹ ra sau) */
  const mkStand = (w, h, faceMap, pos) => {
    const g = new THREE.Group(); g.position.set(...pos);
    const tilt = new THREE.Group(); tilt.rotation.x = -0.16; g.add(tilt);
    const back = new THREE.Mesh(bake([{ geo: hopBo(w + 0.07, h + 0.07, 0.035, 0.012), pos: [0, h / 2 + 0.05, 0] }]), dark); tilt.add(back);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: faceMap, toneMapped: false }));
    face.position.set(0, h / 2 + 0.05, 0.02); tilt.add(face);
    const foot = new THREE.Mesh(bake([{ geo: hopBo(w * 0.7, 0.05, 0.3, 0.015), pos: [0, 0.025, -0.02] }]), dark); g.add(foot);
    g.userData.face = face;
    return g;
  };
  const cardTex = S.map((s, i) => cardTexture(512, 400, (g, w, h) => {
    paper(g, w, h, '#c9805f');
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `150px ${FONT}`; g.fillStyle = '#000'; g.fillText(s.icon, w / 2, 160);
    g.font = `700 56px ${FONT}`; g.fillStyle = '#6a4630'; g.fillText(D.card.replace('{n}', i + 1).replace('{total}', total), w / 2, 320);
  }));
  const card = mkStand(1.05, 0.82, cardTex[0], [-0.6, TOP, -0.1]); tb.add(card);

  /* hai tấm gỗ chọn: xanh lá có hình chiếc lá, cam có hình đám mây (khác cả hình lẫn chữ, không chỉ khác màu) */
  const tileTex = (fill, border, symbol, symColor, text) => cardTexture(512, 400, (g, w, h) => {
    paper(g, w, h, border, fill); drawSymbol(g, symbol, w / 2, 135, 170, symColor);
    g.fillStyle = '#3a2a20'; g.font = `700 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 305);
  });
  const tiles = {
    good: mkStand(0.95, 0.74, tileTex('#e5f2da', '#5aa469', 'leaf', '#4f9c5f', D.choiceGood), [0.55, TOP, 0.1]),
    bad: mkStand(0.95, 0.74, tileTex('#fbe7d3', '#d9803f', 'cloud', '#d9803f', D.choiceBad), [1.55, TOP, 0.1]),
  };
  tb.add(tiles.good, tiles.bad);

  /* trạng thái */
  let st = 'idle', idx = -1, matches = 0, chosen = null;   // idle | intro | asking | feedback | between | done
  const k = { card: 0, good: 0, bad: 0 };                   // độ lớn hiện tại (0 = ẩn, 1 = đầy)
  const want = { card: 0, good: 0, bad: 0 };
  const items = { card, good: tiles.good, bad: tiles.bad };
  for (const key of Object.keys(items)) { items[key].visible = false; items[key].scale.setScalar(0.001); }

  const signs = createSignposts({
    group, picker, rooms: ctx.data.rooms.rooms, spots: signSpots, faceTo: { x: TABLE.x + 0.5, z: 3 },
    onGo: (id) => ctx.goto(id, { open: true }),
  });

  const bellOn = () => st === 'idle' || st === 'between' || st === 'done';
  picker.register({ object: bell, reach: 30, haloAt: [0, 0.18, 0], haloSize: 1.0, haloColor: 0xfde68a, tag: 'games', enabled: bellOn, onTap: () => { bell.userData.press = 1; onBell(); } });
  for (const key of ['good', 'bad']) {
    items[key].add(Object.assign(proxy(0.62, 0.45), { name: 'hit' }));
    picker.register({
      object: items[key], reach: 30, haloAt: [0, 0.4, -0.2], haloSize: 2.0, haloColor: 0xfde68a, tag: 'games',
      enabled: () => st === 'asking' || ((st === 'feedback' || st === 'between') && chosen === key),
      selected: () => st !== 'asking' && chosen === key,
      onTap: () => choose(key),
    });
  }

  const setBell = (name) => bLabel.userData.set(name);
  const say = (t, ms = 8000) => ctx.say(t, ms);

  function onBell() {
    if (st === 'idle' || st === 'done') {
      idx = -1; matches = 0; chosen = null; signs.hide(); st = 'intro';
      ctx.visit('tro-choi'); ctx.mascot.play('wave'); say(D.begin, 9000);
      seq.later(6.5, () => { if (st === 'intro') ask(); });
    } else if (st === 'between') {
      want.card = want.good = want.bad = 0;
      if (idx >= total - 1) finish(); else { st = 'intro'; seq.later(0.8, ask); }
    }
  }

  function ask() {
    idx++; chosen = null; st = 'asking';
    const s = S[idx];
    card.userData.face.material.map = cardTex[idx]; card.userData.face.material.needsUpdate = true;
    want.card = want.good = want.bad = 1;
    say(`${s.text} ${D.ask}`, 0);
    ctx.mascot.play('point');
  }

  function choose(key) {
    if (st !== 'asking') return;
    chosen = key; st = 'feedback';
    const s = S[idx], ok = key === s.answer; if (ok) matches++;
    const pool = ok ? D.reactMatch : D.reactOther;
    ctx.mascot.play(ok ? 'nod' : 'idle');
    say(pool[idx % pool.length], 5000);
    seq.later(3.2, () => { if (st !== 'feedback') return; say(s.explain, 0); st = 'between'; setBell('next'); });
  }

  function finish() {
    st = 'done'; signs.hide();
    setBell('again');
    onPlayed();
    say(D.done.replace(/\{n\}/g, matches).replace(/\{total\}/g, total), 9000);
    ctx.mascot.play('nod');
    seq.later(9.5, () => { if (st !== 'done') return; say(D.doneRooms, 9000); signs.show([{ room: 'hieu-co-che' }, { room: 'thu-thach' }]); ctx.mascot.play('point'); });
    seq.later(19, () => { if (st === 'done') say(D.safety, 9000); });
  }

  function reset() { st = 'idle'; idx = -1; chosen = null; matches = 0; want.card = want.good = want.bad = 0; signs.hide(); setBell('start'); }
  reset();

  return {
    busy: () => st === 'intro' || st === 'asking' || st === 'feedback',
    active: () => st !== 'idle' && st !== 'done',
    bellAt: () => ({ x: TABLE.x - 1.75, z: TABLE.z + 0.05 }),
    setPlayed(on) { plq.userData.setDone(on); },
    stop(msg = true) { const was = st !== 'idle' && st !== 'done'; reset(); if (was && msg) say(D.stopped, 5000); },
    reset,
    update(dt, t) {
      signs.update(dt);
      const a = 1 - Math.exp(-dt * 6);
      for (const key of Object.keys(items)) {
        k[key] += (want[key] - k[key]) * a;
        const it = items[key]; it.visible = k[key] > 0.02; it.scale.setScalar(Math.max(0.001, k[key]));
      }
      bell.userData.press = Math.max(0, bell.userData.press - dt * 4);
      bell.children[1].position.y = 0.05 - bell.userData.press * 0.025;
      bLabel.position.y = TOP + 0.68 + Math.sin(t * 1.6) * 0.012;
      bLabel.visible = bellOn();
    },
  };
}
