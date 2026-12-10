// Tự nhắc nghỉ: đếm thời gian hoạt động (theo dt, chỉ khi tab đang hiện). Khoảng 10 phút Reset nhắc.
// Không nhắc khi đang thiền/trò chơi/hội thoại/khung mở: chờ xong rồi nhắc. ?notimer tắt hẳn; ?timer=20 đặt 20 giây để thử.
import { dialogue } from '../dialogue.js';
import * as store from './store.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));
const CSS = `#restveil{position:fixed;inset:0;z-index:40;background:#0b1220;opacity:0;pointer-events:none;transition:opacity 2.6s ease;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;color:#e2e8f0}
#restveil.on{opacity:1;pointer-events:auto}#restveil p{margin:0;max-width:420px;font-size:18px;line-height:1.5}#restveil .btn{opacity:0;transition:opacity 1s 2.2s}#restveil.on .btn{opacity:1}`;

export function createSessionTimer({ ctx, data, host, secs }) {
  const T = data.timer, off = new URLSearchParams(location.search).has('notimer');
  let t = 0, asking = false, resting = false;
  const extra = Math.min(300, secs / 2);
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const veil = document.createElement('div'); veil.id = 'restveil';
  const line = document.createElement('p'), back = document.createElement('button');
  back.type = 'button'; back.className = 'btn primary'; back.textContent = T.back;
  veil.append(line, back); document.body.append(veil);
  back.addEventListener('click', () => {
    veil.classList.remove('on'); resting = false; t = 0;
    setTimeout(() => ctx.say(T.backSay, 8000), 1200);
  });

  async function remind() {
    asking = true;
    const p = store.getPromises().filter((x) => x.status === 'open').slice(-1)[0];
    const msg = fill(T.remind, { promise: p ? fill(T.remindPromise, { text: p.text }) : T.remindNoPromise });
    dialogue.start(() => { asking = false; if (!resting) t = Math.min(t, secs - extra); });
    ctx.mascot.play('wave');
    if (!(await dialogue.say(msg, 600))) return;
    const stay = await new Promise((res) => dialogue.replies([
      { label: T.rest, cls: 'primary', onClick: () => res(false) },
      { label: T.stay, cls: 'ghost', onClick: () => res(true) },
    ]));
    if (stay) {
      t = secs - extra; ctx.mascot.play('nod');
      if (!(await dialogue.say(T.staySay, 400))) return;
      setTimeout(() => { dialogue.end(); asking = false; }, 1600);
    } else {
      dialogue.end(); asking = false; resting = true;
      line.textContent = T.restLine; veil.classList.add('on');
    }
  }

  return {
    /** Gọi mỗi khung hình với dt (giây). */
    update(dt) {
      if (off || resting || asking || document.hidden || !host.started()) return;
      t += dt;
      if (t >= secs && host.calm() && !host.inSession()) remind();
    },
    get seconds() { return t; },
    get resting() { return resting; },
  };
}
