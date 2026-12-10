// Reset hỏi lại lời hẹn của ngày trước: lúc vào sảnh lần đầu trong ngày, tối đa một lần mỗi ngày.
import { dialogue } from '../dialogue.js';
import * as store from './store.js';
import { getOut, recordBack } from '../rooms3d/offscreen-away.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

export function createCheckin({ ctx, data, host, vuon }) {
  const C = data.checkin;
  let stage = 0, wait = 0, away = null;   // stage 0: hỏi lời hẹn hôm trước; 1: hỏi 'bạn về rồi à?' (nếu còn khoá offscreen.out); 2: xong. Hỏi lần lượt, không chồng nhau.

  async function run(p) {
    store.setMeta('lastCheckin', store.today());           // hôm nay đã hỏi, dù người chơi trả lời gì
    const room = ctx.data.rooms.rooms.find((r) => r.id === p.room);
    dialogue.start(() => {});
    ctx.mascot.play('wave');
    if (!(await dialogue.say(fill(C.ask, { text: p.text }), 600))) return;
    const ans = await new Promise((res) => dialogue.replies([
      { label: C.yes, cls: 'primary', onClick: () => res('yes') },
      { label: C.notYet, onClick: () => res('not') },
      { label: C.change, cls: 'ghost', onClick: () => res('change') },
    ]));
    if (ans === 'yes') {
      store.resolvePromise(p.id, 'done'); store.addEvent('promise-done', p.room);
      ctx.mascot.play('jump'); vuon.burst(ctx.player.x, ctx.player.z - 2);
      if (!(await dialogue.say(pickOne(C.yesSay), 500))) return;
      await new Promise((res) => dialogue.replies([{ label: C.bye, cls: 'primary', onClick: res }]));
      dialogue.end();
    } else if (ans === 'not') {
      ctx.mascot.play('nod');
      if (!(await dialogue.say(C.notYetSay, 500))) return;
      await new Promise((res) => dialogue.replies([{ label: C.bye, cls: 'primary', onClick: res }]));
      dialogue.end();
    } else {
      store.resolvePromise(p.id, 'changed'); ctx.mascot.play('point');
      if (!(await dialogue.say([C.changeSay, C.careLine], 500))) return;
      const go = await new Promise((res) => dialogue.replies([
        room ? { label: fill(C.goRoom, { room: room.name }), cls: 'primary', onClick: () => res(true) } : null,
        { label: C.changeLater, cls: 'ghost', onClick: () => res(false) },
      ]));
      dialogue.end();
      if (go && room) ctx.goto(room.id);
    }
  }

  /** Học sinh bấm "Mình đi đây" ở phòng Ngoài màn hình rồi tải lại/về sảnh: hỏi nhẹ "Thế nào?" bằng chữ của phòng đó (offscreen.json). */
  async function runAway(o) {
    if (!away) away = await fetch('data/offscreen.json').then((r) => r.json()).catch(() => null);
    if (!away || !away.back) return;
    const item = (away.items || []).find((i) => i.id === o.id), name = (item && item.name) || o.name || 'một việc ngoài màn hình';
    dialogue.start(() => {});
    ctx.mascot.play('wave');
    if (!(await dialogue.say(fill(C.awayAsk, { name }), 600))) return;
    const f = await new Promise((res) => dialogue.replies([
      ...away.back.feel.map((x) => ({ label: x.label, onClick: () => res(x) })),
      { label: C.awayLater, cls: 'ghost', onClick: () => res(null) },
    ]));
    if (!f) { ctx.mascot.play('nod'); dialogue.end(); return; }   // để lúc khác: giữ khoá, lần sau hỏi lại
    recordBack(o, away.back.feel.indexOf(f));
    store.addEvent('offline-done', 'ngoai-man-hinh');
    ctx.mascot.play('nod');
    if (!(await dialogue.say(f.say, 500))) return;
    await new Promise((res) => dialogue.replies([{ label: C.bye, cls: 'primary', onClick: res }]));
    dialogue.end();
  }

  return {
    /** Gọi mỗi khung hình. host.calm() = đã vào sảnh, không toàn cảnh, không khung/hội thoại. */
    update(dt) {
      if (stage >= 2 || host.zone() !== 'lobby' || !host.calm()) { wait = 0; return; }
      wait += dt; if (wait < 1.5) return;
      wait = 0;
      if (stage === 0) {
        stage = 1;
        if (store.getMeta('lastCheckin') !== store.today()) { const p = store.openPromise(); if (p) { run(p); return; } }
      }
      stage = 2;
      const o = getOut();
      if (o) runAway(o);
    },
  };
}
