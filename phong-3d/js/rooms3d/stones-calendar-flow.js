// Hội thoại "Lịch nhắc" của phòng Thử thách: chọn giờ, chọn ngày bắt đầu bằng nút trong bong bóng, tải file .ics,
// rồi hướng dẫn mở trên Android / iPhone. Chữ ở data/challenge.json (room.calendar). Không gửi dữ liệu đi đâu.
import { dialogue } from '../dialogue.js';
import { buildIcs, downloadIcs } from './stones-calendar.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));
const p2 = (n) => String(n).padStart(2, '0');

/** Trả về hàm async calendarTalk(): mở hội thoại; false/undefined khi người chơi thoát giữa chừng. */
export function createCalendarTalk({ ctx, days, C }) {
  let token = 0;
  return async function calendarTalk() {
    if (dialogue.active) return;
    ctx.visit('thu-thach');
    dialogue.start(() => { token++; });
    const tk = ++token, alive = () => tk === token;
    const say = async (content) => (await dialogue.say(content, 400)) && alive();
    const ask = (items) => new Promise((res) => dialogue.replies(items.map((x) => ({ label: x.label, cls: x.cls, onClick: () => res(x) }))));
    ctx.mascot.play('wave');

    if (!(await say(C.intro))) return;
    const t = await ask([...C.times.map((x) => ({ ...x, cls: 'choice' })), { label: C.later, cls: 'ghost', id: 'later' }]);
    if (!alive() || t.id === 'later') { if (alive()) dialogue.end(); return; }

    const now = new Date(), startToday = t.h * 60 + t.m > now.getHours() * 60 + now.getMinutes() + 5;
    const dayOpts = [...(startToday ? [{ label: C.fromToday, off: 0 }] : []), { label: C.fromTomorrow, off: 1, cls: 'primary' }];
    if (!(await say(fill(C.askDate, { time: `${p2(t.h)}:${p2(t.m)}` })))) return;
    const dd = await ask(dayOpts);
    if (!alive()) return;

    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dd.off);
    const text = buildIcs({ days, start, hour: t.h, minute: t.m, T: C });
    downloadIcs(text);
    ctx.mascot.play('jump');
    const v = { time: `${p2(t.h)}:${p2(t.m)}`, date: `${p2(start.getDate())}/${p2(start.getMonth() + 1)}` };
    if (!(await say(fill(C.done, v)))) return;

    for (;;) {
      const a = await ask([{ label: C.androidBtn, id: 'a' }, { label: C.iphoneBtn, id: 'i' }, { label: C.fine, cls: 'primary', id: 'ok' }]);
      if (!alive()) return;
      if (a.id === 'ok') break;
      if (!(await say(a.id === 'a' ? C.android : C.iphone))) return;
    }
    if (!(await say(C.bye))) return;
    dialogue.replies([{ label: C.close, cls: 'primary', onClick: () => dialogue.end() }]);
  };
}
