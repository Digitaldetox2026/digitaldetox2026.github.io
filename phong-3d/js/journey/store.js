// Kho hành trình: sự kiện, lời hẹn, phòng gợi ý, và "hạt" để thung lũng lớn lên. Chỉ lưu trên máy (qua storage.js, khoá "journey.*").
// Trang ngoài thế giới 3D (vd. con-them.html) import thẳng file này để ghi sự kiện: addEvent('craving-done', 'con-them').
import { load, save } from '../storage.js';

/** Sự kiện chuẩn. Loại nào có trong danh sách này mới được tính vào growth(). Loại lạ vẫn được lưu nhưng không tính. */
export const EVENT_TYPES = {
  'promise-made': 'Đã đặt một lời hẹn',
  'promise-done': 'Đã làm xong việc đã hẹn',
  'mindful-done': 'Xong một buổi thở/thiền (phòng Chánh niệm)',
  'habit-done': 'Bỏ một viên bi vào hũ (phòng Thói quen)',
  'challenge-done': 'Xong một ngày thử thách (phòng Thử thách 14 ngày)',
  'offline-done': 'Đi làm việc ngoài màn hình rồi quay về (phòng Ngoài màn hình)',
  'likert-done': 'Làm xong bộ câu hỏi (phòng Nhận thức)',
  'look-done': 'Xong một lượt "Nhìn lâu" (phòng Trò chơi)',
  'game-done': 'Xong một trò chơi ngắn (phòng Trò chơi)',
  'trap-done': 'Chọn cái bẫy và làm cài đặt điện thoại (phòng Hiểu cơ chế)',
  'craving-done': 'Đi hết luồng Cơn thèm (con-them.html)',
};
// Mỗi loại tính tối đa chừng này hạt mỗi ngày (chống bấm liên tục cho nhiều hạt).
const MOI_NGAY = 3;
// Loại nào đã có khoá lưu cũ: lấy số LỚN HƠN giữa khoá cũ và sự kiện mới (không cộng đôi).
const KHOA_CU = {
  'mindful-done': () => Number(load('mindful.count', 0)) || 0,
  'habit-done': () => { const s = load('habits.state', null); return s && Array.isArray(s.marbles) ? s.marbles.length : 0; },
  'challenge-done': () => { const c = load('challenge', null); return c && c.days ? Object.values(c.days).filter((x) => x && x.done).length : 0; },
  'offline-done': () => { const l = load('offscreen.choices', []); return Array.isArray(l) ? l.length : 0; },
  'likert-done': () => { const l = load('likert.history', []); return Array.isArray(l) ? l.length : 0; },
};
/** Số hạt cần để lên bậc 1, 2, 3...: có 9 bậc. */
export const STAGE_AT = [1, 3, 6, 10, 15, 21, 28, 36, 45];

const K_EVENTS = 'journey.events', K_PROMISES = 'journey.promises', K_SUGGESTED = 'journey.suggested', K_META = 'journey.meta';
const listeners = new Set();
const notify = (what) => listeners.forEach((fn) => { try { fn(what); } catch (e) { console.warn('journey listener', e); } });

/** Ngày hôm nay theo giờ máy, dạng YYYY-MM-DD. */
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const arr = (k) => { const v = load(k, []); return Array.isArray(v) ? v : []; };

/** Báo mỗi khi sự kiện/lời hẹn/gợi ý đổi. Trả về hàm huỷ đăng ký. */
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/* ---------- sự kiện ---------- */
export function getEvents() { return arr(K_EVENTS); }

/** Ghi một sự kiện { type, room, date }. type nên là một trong EVENT_TYPES. */
export function addEvent(type, room = null, extra = {}) {
  const ev = { type, room, date: today(), at: new Date().toISOString(), ...extra };
  const list = getEvents(); list.push(ev);
  save(K_EVENTS, list.slice(-600));
  notify({ kind: 'event', event: ev });
  return ev;
}

/* ---------- lời hẹn ---------- */
export function getPromises() { return arr(K_PROMISES); }
const savePromises = (l) => save(K_PROMISES, l.slice(-60));

/**
 * Tạo lời hẹn. Cho { room, ifText, thenText } (chữ "Nếu {ifText}, thì {thenText}.") hoặc { room, text }.
 * Mỗi phòng chỉ giữ MỘT lời hẹn đang mở: có lời hẹn mở trùng chữ thì trả lại chính nó (không tạo trùng),
 * có lời hẹn mở khác chữ thì lời cũ chuyển thành 'changed'.
 */
export function makePromise({ room, ifText = '', thenText = '', text = '', optionId = null }) {
  const full = text || `Nếu ${ifText}, thì ${thenText}.`;
  const list = getPromises();
  const same = list.find((p) => p.status === 'open' && p.room === room && p.text === full);
  if (same) return same;
  list.forEach((p) => { if (p.status === 'open' && p.room === room) p.status = 'changed'; });
  const p = { id: newId(), room, text: full, ifText, thenText, optionId, date: today(), status: 'open' };
  list.push(p); savePromises(list);
  notify({ kind: 'promise', promise: p });
  return p;
}

/** Lời hẹn đang mở CŨ NHẤT từ ngày trước (không tính hôm nay). Không có thì null. */
export function openPromise(day = today()) {
  return getPromises().filter((p) => p.status === 'open' && p.date < day).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}
/** Lời hẹn đang mở của một phòng (mới nhất), hoặc null. */
export function openPromiseOf(room) {
  return getPromises().filter((p) => p.status === 'open' && p.room === room).slice(-1)[0] || null;
}
/** Đổi trạng thái: 'done' | 'skip' | 'changed' | 'open'. Trả về lời hẹn đã đổi hoặc null. */
export function resolvePromise(id, status) {
  const list = getPromises(), p = list.find((x) => x.id === id);
  if (!p) return null;
  p.status = status; if (status !== 'open') p.closedAt = today();
  savePromises(list); notify({ kind: 'promise', promise: p });
  return p;
}

/* ---------- phòng gợi ý ---------- */
export function setSuggested(ids) { save(K_SUGGESTED, [...new Set(ids || [])]); notify({ kind: 'suggested' }); }
export function getSuggested() { return arr(K_SUGGESTED); }

/* ---------- ghi chú nhỏ (ngày hỏi lại gần nhất, bậc thung lũng đã thấy...) ---------- */
export function getMeta(key, fallback = null) { const m = load(K_META, {}) || {}; return key in m ? m[key] : fallback; }
export function setMeta(key, value) { const m = load(K_META, {}) || {}; m[key] = value; save(K_META, m); }

/* ---------- hạt cho thung lũng ---------- */
/** Số hạt từng loại: { loại: số }. Loại có khoá cũ thì lấy max(khoá cũ, sự kiện). */
export function growthBreakdown() {
  const per = {};   // loại -> ngày -> số lần
  for (const e of getEvents()) {
    if (!(e.type in EVENT_TYPES)) continue;
    const d = (per[e.type] = per[e.type] || {});
    d[e.date] = (d[e.date] || 0) + 1;
  }
  const out = {};
  for (const type of Object.keys(EVENT_TYPES)) {
    const fromEvents = Object.values(per[type] || {}).reduce((s, n) => s + Math.min(n, MOI_NGAY), 0);
    const legacy = KHOA_CU[type] ? KHOA_CU[type]() : 0;
    out[type] = Math.max(fromEvents, legacy);
  }
  return out;
}
export function growth() { return Object.values(growthBreakdown()).reduce((s, n) => s + n, 0); }
/** Bậc thung lũng (0..9) ứng với số hạt g. */
export function stageOf(g = growth()) { return STAGE_AT.filter((n) => g >= n).length; }
