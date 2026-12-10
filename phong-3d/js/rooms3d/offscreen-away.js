// Phần "đi ra ngoài" của phòng Ngoài màn hình: nhớ trạng thái "đang ra ngoài" (storage.js), màn tối "Mình về rồi", câu rủ bạn.
// Chữ ở data/offscreen.json. Không gửi gì đi đâu: câu rủ do học sinh tự gửi (navigator.share hoặc sao chép).
import { load, save, remove } from '../storage.js';

const OUT_KEY = 'offscreen.out';
export const getOut = () => { const o = load(OUT_KEY, null); return o && o.id ? o : null; };
export const setOut = (o) => save(OUT_KEY, o);
export const clearOut = () => remove(OUT_KEY);
/** Ghi lần "về rồi" (feel = 0/1/2) vào offscreen.choices và xoá trạng thái 'đang ra ngoài'. Dùng chung cho phòng và sảnh. */
export function recordBack(o, feel) {
  const list = load('offscreen.choices', []);
  list.push({ id: o.id, at: new Date().toISOString().slice(0, 10), feel });
  save('offscreen.choices', list.slice(-30));
  clearOut();
}

const CSS = `#awayveil{position:fixed;inset:0;z-index:45;background:#0b1220;opacity:0;pointer-events:none;transition:opacity 2.6s ease;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;color:#e2e8f0}
#awayveil.on{opacity:1;pointer-events:auto}#awayveil p{margin:0;max-width:420px;font-size:18px;line-height:1.5}
#awayveil .awk{opacity:0;transition:opacity 1s 2.2s;display:flex;flex-direction:column;align-items:center;gap:12px}#awayveil.on .awk{opacity:1}
#awayveil .awclock{font-size:22px;letter-spacing:1px;color:#94a3b8;min-height:30px;font-variant-numeric:tabular-nums}
#awayveil .awlink{background:none;border:0;color:#94a3b8;font-size:14px;text-decoration:underline;cursor:pointer;padding:6px}`;

const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

/** Màn tối: chữ nhẹ, đồng hồ nhỏ (tuỳ chọn, mặc định ẩn), nút "Mình về rồi". onBack chạy khi bấm nút. */
export function createVeil(T, onBack) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const veil = document.createElement('div'); veil.id = 'awayveil'; veil.setAttribute('role', 'dialog'); veil.setAttribute('aria-label', 'Đang làm việc ngoài màn hình');
  const line = document.createElement('p'), clock = document.createElement('div'), tog = document.createElement('button'), back = document.createElement('button');
  const box = document.createElement('div'); box.className = 'awk';
  clock.className = 'awclock'; clock.setAttribute('aria-live', 'off');
  tog.type = 'button'; tog.className = 'awlink'; back.type = 'button'; back.className = 'btn primary'; back.textContent = T.back;
  box.append(clock, back, tog); veil.append(line, box); document.body.append(veil);
  let since = 0, showClock = false;
  const setTog = () => { tog.textContent = showClock ? T.clockHide : T.clockShow; };
  const draw = () => { clock.textContent = showClock ? fmt(Date.now() - since) : ''; };
  tog.addEventListener('click', () => { showClock = !showClock; setTog(); draw(); });
  back.addEventListener('click', () => { hide(); onBack(); });
  function hide() { veil.classList.remove('on'); }
  setTog();
  return {
    show(startedAt) { since = startedAt || Date.now(); line.textContent = T.line; draw(); veil.classList.add('on'); back.focus({ preventScroll: true }); },
    hide,
    get on() { return veil.classList.contains('on'); },
    tick() { if (showClock && veil.classList.contains('on')) draw(); },
    destroy() { veil.remove(); st.remove(); },
  };
}

/** Rủ bạn: mở bảng chia sẻ của máy nếu có, không thì sao chép. Trả 'shared' | 'copied' | 'fail' | 'cancel'. Phải gọi từ lúc bấm nút. */
export async function shareInvite(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return 'copied'; } } catch { /* thử cách cũ */ }
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
    document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove();
    return ok ? 'copied' : 'fail';
  } catch { return 'fail'; }
}
