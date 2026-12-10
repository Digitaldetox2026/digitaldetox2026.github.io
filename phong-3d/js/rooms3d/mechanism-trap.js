// Câu hỏi cuối phòng Hiểu cơ chế: "Cái bẫy nào hay giữ bạn lại nhất?" -> dẫn tới ĐÚNG MỘT cài đặt điện thoại (data/phone-guide.json,
// chỉ đọc, hiện bằng phoneGuideView cạnh bong bóng Reset) -> lời hẹn cuối phòng. Chữ ở data/mechanism.json mục "trap".
import { dialogue } from '../dialogue.js';
import { phoneGuideView } from '../rooms/phoneguide.js';
import { save } from '../storage.js';

export function createTrap({ ctx, T }) {
  let live = false, stop = null;
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const pick = (items) => new Promise((res) => dialogue.replies(items.map((b) => ({ ...b, onClick: () => res(b.value) }))));

  /** Chạy luồng. Trả về true nếu chạy hết, false nếu người chơi bấm Thoát hoặc rời phòng. */
  async function run() {
    const phone = ctx.data.phone;
    if (!phone || live) return false;
    live = true;
    const cancelled = new Promise((res) => { stop = () => res(false); });
    dialogue.start(() => stop());
    const body = (async () => {
      let choice = null;
      while (!choice) {
        if (!(await dialogue.say(T.ask, 500))) return false;
        const v = await pick([...T.options.map((o) => ({ label: o.label, value: o })), { label: T.skipBtn, cls: 'ghost', value: 'skip' }]);
        if (v === 'skip') {
          ctx.mascot.play('nod');
          if (!(await dialogue.say(T.skipSay, 450))) return false;
          stop = () => {}; dialogue.end(); return true;
        }
        ctx.mascot.play('point');
        if (!(await dialogue.say([v.say, fill(T.oneMin, { phut: v.phut })], 600))) return false;
        let back; const backed = new Promise((res) => { back = () => res('other'); });   // nút "← Quay lại" của hướng dẫn = chọn cái khác
        dialogue.sheet(phoneGuideView(phone, { topics: [v.topic], onBack: back }));
        const r = await Promise.race([backed, pick([{ label: T.doneBtn, cls: 'primary', value: 'done' }, { label: T.laterBtn, value: 'later' }])]);
        dialogue.sheet(null);
        if (r === 'other') continue;
        choice = v;
        save('mechanism.trap', { id: v.id, topic: v.topic, done: r === 'done', at: new Date().toISOString() });
        if (ctx.journey) ctx.journey.addEvent('trap-done', 'hieu-co-che', { trap: v.id, topic: v.topic });
        ctx.mascot.play(r === 'done' ? 'wave' : 'nod');
        if (!(await dialogue.say(r === 'done' ? T.doneSay : T.laterSay, 500))) return false;
        await pick([{ label: 'Tiếp ▸', cls: 'primary', value: 1 }]);
      }
      if (ctx.journey) await ctx.journey.offerPromise('hieu-co-che');   // hội thoại đang mở: dùng tiếp rồi trả lại
      stop = () => {}; dialogue.end();
      return true;
    })();
    const r = await Promise.race([body, cancelled]);
    live = false; stop = null;
    return r;
  }
  return { run, cancel: () => { if (live && stop) { dialogue.end(); } }, get live() { return live; } };
}
