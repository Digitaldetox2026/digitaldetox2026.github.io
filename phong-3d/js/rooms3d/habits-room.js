// Phòng Thói quen ('thoi-quen') chạy thật: chạm đồ vật trên kệ để chọn việc nhỏ, chạm đồng hồ cát chọn số phút,
// chạm bảng gỗ để ghép kế hoạch "Nếu... thì...", chạm hũ khi xong việc ngoài đời (một viên bi rơi vào hũ), chạm điện thoại để xem hướng dẫn.
// Chữ ở world/data/habits.json. Lưu trên máy (storage.js, khoá "habits.state"). Không chuỗi ngày, không phạt khi quên.
import { buildHabitsProps, POST } from './habits-props.js';
import { dialogue } from '../dialogue.js';
import { openPanel, closePanel } from '../ui.js';
import { load, save } from '../storage.js';
import { phoneGuideView } from '../rooms/phoneguide.js';
import { openPromiseOf, today as journeyToday } from '../journey/store.js';

const KEY = 'habits.state';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));

export function createHabitsRoom(built, ctx) {
  const c = built.center;
  const state = load(KEY, null) || { pick: null, mins: null, plan: null, urge: null, marbles: [] };
  built.spawn.z = c.z + 0.4;
  let D = null, props = null, token = 0, lite = false;
  const persist = () => save(KEY, state);
  const item = () => D.items.find((i) => i.id === state.pick);
  const vars = () => ({ action: item() ? item().action : '', minutes: state.mins || '', n: state.marbles.length });

  const ready = fetch(new URL('../../data/habits.json', import.meta.url)).then((r) => r.json()).then((d) => {
    D = d;
    props = buildHabitsProps({ built, ctx, D, on: { item: onItem, glass: onGlass, board: planTalk, jar: onJar, phone: onPhone } });
    props.jar.restore(state.marbles.map((m) => m.c));
    props.setSelected(state.pick, state.mins);
    props.setBoard(boardText());
    if (lite) props.setLite(true);
  }).catch((e) => console.warn('Phòng Thói quen: không tải được habits.json', e));

  const boardText = () => (state.plan ? [state.plan.line, state.urge && state.urge.line].filter(Boolean).join(' ') : '');

  function chosenSay() {
    if (state.pick && state.mins) ctx.say(fill(D.chosen, vars()), 9000);
  }
  function onItem(id) {
    ctx.visit('thoi-quen'); state.pick = id; persist(); props.setSelected(state.pick, state.mins); ctx.mascot.play('nod');
    if (state.mins) chosenSay(); else ctx.say(D.items.find((i) => i.id === id).say, 9000);
  }
  function onGlass(m) {
    ctx.visit('thoi-quen'); state.mins = m; persist(); props.setSelected(state.pick, state.mins); ctx.mascot.play('nod');
    if (state.pick) chosenSay(); else ctx.say(fill(D.glassFirst, vars()), 9000);
  }

  /** Mỗi lần làm xong việc ngoài đời: chạm hũ, một viên bi rơi vào. Tối đa vài viên mỗi ngày, không phạt khi quên. */
  function onJar() {
    ctx.visit('thoi-quen');
    const J = D.jar, t = today();
    if (state.marbles.length >= J.max) { ctx.say(J.jarFull, 9000); return; }
    if (state.marbles.filter((m) => m.d === t).length >= J.dayLimit) { ctx.say(J.dayFull, 8000); return; }
    const col = state.marbles.length % 8;
    props.jar.drop(col); state.marbles.push({ d: t, c: col }); persist();
    ctx.mascot.play('nod');
    if (ctx.journey) ctx.journey.addEvent('habit-done', 'thoi-quen');
    dropTalk(J.drop[state.marbles.length % J.drop.length]);
  }
  /** Sau viên bi: lời cảm ơn; nếu hôm nay chưa có lời hẹn cho phòng này thì Reset hỏi một lần (offerPromise tự chặn trùng). */
  async function dropTalk(msg) {
    const jr = ctx.journey, open = openPromiseOf('thoi-quen');
    if (!jr || dialogue.active || (open && open.date === journeyToday())) { ctx.say(msg, 8000); return; }
    dialogue.start(() => { token++; });
    const tk = ++token;
    if (!(await dialogue.say(msg, 350)) || tk !== token) return;
    await new Promise((res) => dialogue.replies([{ label: D.jar.next, cls: 'primary', onClick: res }]));
    if (tk !== token) return;
    const r = await jr.offerPromise('thoi-quen');
    if (tk !== token) return;
    if (r.status === 'made') dialogue.end();
    else dialogue.replies([{ label: D.plan.close, cls: 'primary', onClick: () => dialogue.end() }]);
  }

  function onPhone() {
    ctx.visit('thoi-quen'); ctx.say(D.phone.say, 4000);
    const p = openPanel({ title: ctx.data.phone.title }); p.body.append(phoneGuideView(ctx.data.phone, { onBack: closePanel }));
  }

  /** Kế hoạch "Nếu... thì...": Reset hỏi, bạn chọn bằng nút trả lời làm sẵn; kết quả dán lên bảng gỗ. */
  async function planTalk() {
    const P = D.plan;
    if (dialogue.active) return;
    if (!state.pick || !state.mins) { ctx.say(P.needPick, 7000); return; }
    ctx.visit('thoi-quen');
    dialogue.start(() => { token++; });
    const tk = ++token, alive = () => tk === token;
    ctx.mascot.play('wave');
    for (;;) {
      if (!(await dialogue.say(fill(P.ask, vars()), 450)) || !alive()) return;
      const t = await new Promise((res) => dialogue.replies([...P.triggers.map((x) => ({ label: x.label, onClick: () => res(x) })), { label: P.later, cls: 'ghost', onClick: () => { dialogue.end(); res(null); } }]));
      if (!alive() || !t) return;
      const v = { ...vars(), trigger: t.text };
      if (!(await dialogue.say(fill(P.confirm, v), 450)) || !alive()) return;
      const ok = await new Promise((res) => dialogue.replies([{ label: P.ok, cls: 'primary', onClick: () => res(true) }, { label: P.redo, onClick: () => res(false) }]));
      if (!alive()) return;
      if (ok) {
        state.plan = { trigger: t.id, line: fill(P.boardLine, v) }; state.urge = null; persist(); props.setBoard(boardText());
        // một lời hẹn cho phòng này (makePromise không tạo trùng; offerPromise sau đó sẽ thấy 'exists')
        if (ctx.journey) ctx.journey.makePromise({ room: 'thoi-quen', ifText: t.text, thenText: fill(P.promiseThen, vars()) });
        break;
      }
    }
    if (!(await urgeTalk(alive)) || !alive()) return;
    if (!(await dialogue.say(P.saved, 500)) || !alive()) return;
    dialogue.replies([{ label: P.close, cls: 'primary', onClick: () => dialogue.end() }]);
    ctx.mascot.play('jump');
  }

  /** Nhánh "khi chán, muốn lướt": gợi ý thay thế, nhắc nút Cơn thèm ở thanh trên. Trả về false nếu người chơi đã thoát. */
  async function urgeTalk(alive) {
    const P = D.plan;
    if (!(await dialogue.say(P.urgeAsk, 450)) || !alive()) return false;
    const o = await new Promise((res) => dialogue.replies(P.urgeOptions.map((x) => ({ label: x.label, cls: x.cls, onClick: () => res(x) }))));
    if (!alive()) return false;
    if (o.id === 'khong') return true;
    state.urge = { id: o.id, line: fill(o.line, vars()) }; persist(); props.setBoard(boardText());
    if (!(await dialogue.say(o.say, 450)) || !alive()) return false;
    await new Promise((res) => dialogue.replies([{ label: P.ok, cls: 'primary', onClick: () => res() }]));
    return alive();
  }

  return {
    get props() { return props; },
    busy: () => dialogue.active,
    // ánh sáng ấm như buổi chiều bên cửa sổ
    lighting: { hemi: 0.95, sky: 0xfff0d8, ground: 0x9a7552, sun: 0.5, sunColor: 0xffd9a0 },
    post() { return { x: POST.x, z: POST.z, pose: 'idle', face: Math.atan2(-POST.x, 3 - POST.z) }; },
    enter() { if (props) props.setActive(true); },
    leave() { if (props) props.setActive(false); dialogue.active && dialogue.end(true); },
    setLite(on) { lite = on; if (props) props.setLite(on); },
    intro() {
      ready.then(() => {
        const n = state.marbles.length;
        ctx.say(n ? fill(D.introBack, { n }) : D.intro, 11000); ctx.mascot.play('point');
      });
    },
    update(t, dt, isActive) {
      if (!props) return;
      props.update(t, dt);
      props.setActive(isActive);
    },
  };
}
