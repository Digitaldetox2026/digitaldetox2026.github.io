// Lời hẹn cuối phòng: Reset hỏi trong bong bóng, 2-3 lựa chọn "Nếu... thì...", có nút "Để lần sau".
// Gọi: await ctx.journey.offerPromise('chanh-niem'). Xem docs/3d-song/API_JOURNEY.md.
import { dialogue } from '../dialogue.js';
import * as store from './store.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));

export function createPromiseOffer({ ctx, data }) {
  const declined = new Set();   // phòng mà người chơi đã bấm "Để lần sau" trong lần mở trang này: không hỏi lại

  /**
   * Trả về Promise<{ status, promise? }>: 'made' (đã hẹn) | 'later' (để lần sau) | 'exists' (hôm nay đã hẹn ở phòng này)
   * | 'declined-before' | 'none' (phòng không có lựa chọn). Hoặc 'cancelled' khi tự mở hội thoại mà người chơi bấm Thoát.
   * Đang có hội thoại (dialogue.active) thì dùng tiếp hội thoại đó và KHÔNG tự kết thúc nó; nếu người chơi bấm Thoát giữa chừng thì Promise không bao giờ xong
   * (cả luồng của phòng cũng dừng, giống các luồng khác). Chưa có hội thoại thì tự mở và tự đóng.
   */
  return async function offerPromise(roomId, opts = {}) {
    const cfg = data.promises[roomId];
    if (!cfg) return { status: 'none' };
    if (!opts.force) {
      if (declined.has(roomId)) return { status: 'declined-before' };
      const ex = store.getPromises().find((p) => p.status === 'open' && p.room === roomId && p.date === store.today());
      if (ex) return { status: 'exists', promise: ex };
    }
    const own = !dialogue.active;
    let cancel; const cancelled = new Promise((res) => { cancel = res; });
    if (own) dialogue.start(() => cancel({ status: 'cancelled' }));
    const run = (async () => {
      const P = data.promise;
      if (!(await dialogue.say(cfg.ask, 500))) return { status: 'cancelled' };
      const pick = await new Promise((res) => dialogue.replies([
        ...cfg.options.map((o) => ({ label: `Nếu ${o.ifText}, thì ${o.thenText}.`, onClick: () => res(o) })),
        { label: P.later, cls: 'ghost', onClick: () => res(null) },
      ]));
      if (!pick) {
        declined.add(roomId); ctx.mascot.play('nod');
        if (!(await dialogue.say(P.laterSay, 450))) return { status: 'cancelled' };
        if (own) dialogue.end();
        return { status: 'later' };
      }
      const promise = store.makePromise({ room: roomId, ifText: pick.ifText, thenText: pick.thenText, optionId: pick.id });
      store.addEvent('promise-made', roomId);
      ctx.mascot.play('wave');
      if (!(await dialogue.say([fill(P.made, { text: promise.text }), P.madeEnd], 600))) return { status: 'cancelled' };
      await new Promise((res) => dialogue.replies([{ label: own ? P.ok : P.next, cls: 'primary', onClick: res }]));
      dialogue.replies([]);
      if (own) dialogue.end();
      return { status: 'made', promise };
    })();
    return own ? Promise.race([run, cancelled]) : run;
  };
}
