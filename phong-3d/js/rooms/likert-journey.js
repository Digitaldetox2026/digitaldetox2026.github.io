// Phần "hành trình" của phòng Nhận thức (thuần tính toán, không đụng giao diện): gợi ý phòng từ câu trả lời của chính bạn,
// so lần làm này với lần trước của CHÍNH bạn, và ngày hẹn làm lại. Chữ ở data/likert.json mục "journey". Không chẩn đoán.
import { band } from './likert-score.js';

const DAY = 86400000;

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayLabel = (key) => { const [, m, d] = key.split('-'); return `${d}/${m}`; };

/**
 * Chọn 2-3 phòng gợi ý. r = kết quả computeScores (+ r.N điểm hiểu biết), data = likert.json, rooms = danh sách phòng của rooms.json.
 * Trả về [{ room, why }] theo thứ tự nên ghé. Luôn có ít nhất 2 phòng (bù từ gợi ý theo mức nếu câu trả lời chưa đủ rõ).
 */
export function suggestRooms(r, data, rooms) {
  const J = data.journey, w = J.weights, score = new Map(), best = new Map(), order = [];
  const add = (room, pts, axis) => {
    if (room === 'nhan-thuc' || !rooms.some((x) => x.id === room)) return;
    if (!score.has(room)) { score.set(room, 0); order.push(room); }
    score.set(room, score.get(room) + pts);
    if (!best.has(room) || pts > best.get(room).pts) best.set(room, { pts, axis });
  };
  const th = data.thresholds;
  const bands = { A: band(r.A, th), B: band(r.B, th), C: band(r.C, th) };
  // D thấp chỉ có nghĩa với người có thấy mệt vì lướt (dRelevant); D thấp = ít đổi sang việc khác
  bands.D = r.dRelevant && r.D != null && r.D < th.dLow ? 'cao' : null;
  // N (nhận ra lúc lướt) thấp = đôi lúc chưa kịp nhận ra
  bands.N = r.N != null ? (r.N < 3 ? (r.N < 2 ? 'cao' : 'vua') : null) : null;
  for (const axis of Object.keys(J.axisRooms)) {
    const pts = w[bands[axis]] || 0;
    if (pts) J.axisRooms[axis].forEach((room, k) => add(room, pts - k * 0.1, axis));
  }
  let picked = order
    .map((room, i) => ({ room, s: score.get(room), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, J.maxRooms).map((x) => x.room);
  if (picked.length < 2) { // câu trả lời chưa nghiêng về trục nào: lấy từ gợi ý theo mức
    const lv = data.levels[(r.level || 1) - 1];
    for (const s of lv.solutions) if (s.room && s.room !== 'nhan-thuc' && !picked.includes(s.room) && picked.length < 2) picked.push(s.room);
  }
  return picked.map((room) => {
    const why = J.why[room] || {}, ax = best.get(room) && best.get(room).axis;
    return { room, why: (ax && why[ax]) || why.default || '' };
  });
}

/**
 * So lần này (cur) với lần trước (prev) của chính bạn. prev/cur có dạng { at, A, B, C, D }.
 * Trả về { days, short, dir: 'up'|'down'|'same', lines: [...], bars: [{ key, label, prev, cur }] } hoặc null nếu không có lần trước.
 */
export function compareHistory(prev, cur, data, now = new Date()) {
  if (!prev || !cur) return null;
  const C = data.journey.compare, eps = C.same;
  const days = Math.max(0, Math.floor((now - new Date(prev.at)) / DAY));
  const dirOf = (a, b) => (a == null || b == null ? null : b - a > eps ? 'up' : a - b > eps ? 'down' : 'same');
  const lines = [], bars = [], diffs = [];
  for (const k of ['A', 'B', 'C', 'D']) {
    const d = dirOf(prev[k], cur[k]);
    if (!d) continue;
    lines.push(C.axes[k][d]);
    if (k !== 'D') { bars.push({ key: k, label: C.axes[k].label, prev: prev[k], cur: cur[k] }); diffs.push(cur[k] - prev[k]); }
  }
  const avg = diffs.length ? diffs.reduce((s, x) => s + x, 0) / diffs.length : 0;
  const dir = diffs.length ? (avg > eps ? 'up' : avg < -eps ? 'down' : 'same') : 'same';
  return { days, short: days < 7, dir, lines, bars };
}

/** Ngày hẹn làm lại = hôm nay + N ngày. */
export function retestDate(days, from = new Date()) { const d = new Date(from); d.setDate(d.getDate() + days); return dayKey(d); }
/** retest = { set, due } hoặc null. Tới hẹn khi hôm nay >= due. */
export const retestIsDue = (retest, now = new Date()) => !!(retest && retest.due && dayKey(now) >= retest.due);
