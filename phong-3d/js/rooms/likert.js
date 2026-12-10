// Phòng Nhận thức: Reset hỏi từng câu NGAY TRONG KHUNG CẢNH (bong bóng cạnh Reset, nút trả lời ở dưới màn hình),
// rồi nhận xét tình trạng và gợi ý cách dùng web. Chữ ở data/likert.json. Tính điểm ở likert-score.js (không đổi).
// Tùy chọn signposts ({ show(items), hide() }): gợi ý có phòng đi kèm hiện thành biển chỉ đường dựng trong không gian
// thay vì danh sách thẻ (dùng ở phòng Nhận thức, rooms3d/talk-corner.js). Không truyền thì dùng danh sách thẻ như cũ.
// Tùy chọn compare ({ show(bars, names), hide() }): bục cây "lần trước - hôm nay" (rooms3d/talk-compare.js).
// Phần gợi ý phòng + so với lần trước nằm ở likert-journey.js; chữ ở data/likert.json mục "journey".
import { el, closePanel } from '../ui.js';
import { dialogue } from '../dialogue.js';
import { computeScores, band, awarenessScore, awarenessChoice } from './likert-score.js';
import { load, save, remove } from '../storage.js';
import { suggestRooms, compareHistory, retestDate, dayLabel, dayKey } from './likert-journey.js';

const HISTORY_KEY = 'likert.history';
export const RETEST_KEY = 'likert.retest';   // { set, due } (ngày YYYY-MM-DD): hẹn làm lại sau 14 ngày

export function openLikert(ctx, { onDone, back: backTo, signposts, compare } = {}) {
  const data = ctx.data.likert, C = data.chat;
  const items = data.items; // bộ 17 câu chung: 4 câu làm quen + 11 câu thang 1-5 + 2 câu hiểu biết
  let token = 0;
  closePanel();
  if (signposts) signposts.hide();
  if (compare) compare.hide();
  dialogue.start(() => { token++; });
  const answers = {}, part0 = {};
  // i = -1: chào; 0..n-1: câu hỏi; n: kết quả
  const aw = data.awareness;
  const steps = [...data.part0.map((p) => ({ t: 'p0', p })), ...items.map((it, idx) => ({ t: 'q', it, idx })),
    ...(aw ? aw.items.map((it, idx) => ({ t: 'n', it, idx })) : [])];
  let i = -1;
  ctx.mascot.play('wave');

  const questionLines = (s) => {
    if (s.t === 'p0') return s.p === data.part0[0] ? [C.p0Lead, s.p.text] : [s.p.text];
    if (s.t === 'n') {
      const q = s.it.type === 'choice' ? s.it.text : `“${s.it.text}”`;
      return s.idx === 0 ? [aw.lead, ...(s.it.type === 'choice' ? [] : [aw.scaleQuestion]), q] : [q];
    }
    const lines = [], first = items.findIndex((x) => x.axis === s.it.axis) === s.idx;
    if (first) lines.push(C.axisIntro[s.it.axis]);
    if (C.mid[s.idx]) lines.push(C.mid[s.idx]);
    if (s.idx === 0) lines.push(data.scaleQuestion);
    lines.push(`“${s.it.text}”`);
    return lines;
  };

  async function render() {
    const tk = ++token;
    dialogue.replies([]); dialogue.sheet(null);
    dialogue.progress(Math.max(0, Math.min(i, steps.length)), steps.length);
    if (i === -1) {
      if (!(await dialogue.say(C.greet, 500)) || tk !== token) return;
      dialogue.replies([{ label: C.start, cls: 'primary', onClick: () => { i = 0; render(); } }]);
      return;
    }
    if (i >= steps.length) return result(tk);
    const s = steps[i];
    if (!(await dialogue.say(questionLines(s), 450)) || tk !== token) return;
    dialogue.replies([...choicesFor(s), { label: C.back, cls: 'ghost', onClick: () => { i = Math.max(-1, i - 1); render(); } }]);
  }

  function choicesFor(s) {
    const next = () => { i++; render(); };
    if (s.t === 'p0') return s.p.options.map((o) => ({ label: o, onClick: () => { part0[s.p.id] = o; next(); } }));
    if (s.t === 'n' && s.it.type === 'choice') return s.it.options.map((o, k) => ({ label: o, onClick: () => { answers[s.it.id] = k + 1; next(); } }));
    const pick = (v) => () => { answers[s.it.id] = v; next(); };
    return [...data.scale.map((x) => ({ label: `${x.v}. ${x.label}`, onClick: pick(x.v) })),
      s.it.never ? { label: data.neverLabel, cls: 'choice alt', onClick: pick('never') } : null];
  }

  /** Chờ người chơi bấm "Tiếp" rồi mới nói đoạn sau, để kịp đọc. */
  const waitNext = (tk) => new Promise((res) => dialogue.replies([{ label: 'Tiếp ▸', cls: 'primary', onClick: () => res(tk === token) }]));

  async function result(tk) {
    const r = computeScores(answers, items, data);
    if (!r.level) {
      if (!(await dialogue.say(C.notEnough, 500))) return;
      dialogue.replies([{ label: C.again, cls: 'primary', onClick: reset }]); return;
    }
    const history = load(HISTORY_KEY, []);
    const prev = history.length ? history[history.length - 1] : null;
    const N = awarenessScore(answers, aw);
    r.N = N;
    const n5item = aw && aw.items.find((x) => x.type === 'choice');
    const N5 = n5item ? awarenessChoice(answers, n5item) : null; // thứ bậc 1-4; 'Mình không chắc' = null
    const cur = { at: new Date().toISOString(), level: r.level, A: r.A, B: r.B, C: r.C, D: r.D, N, N5 };
    history.push(cur);
    save(HISTORY_KEY, history.slice(-20)); // chỉ điểm tổng hợp, không lưu từng câu trả lời
    remove(RETEST_KEY);                    // vừa làm xong thì hẹn cũ hết việc; muốn thì hẹn lại ở cuối
    if (ctx.journey) ctx.journey.addEvent('likert-done', 'nhan-thuc');
    const J = data.journey, rooms = ctx.data.rooms.rooms;
    const route = suggestRooms(r, data, rooms);   // 2-3 phòng gợi ý từ câu trả lời của chính bạn
    if (ctx.journey) ctx.journey.setSuggested(route.map((x) => x.room));
    const lv = data.levels[r.level - 1];
    ctx.mascot.play(r.level <= 2 ? 'nod' : 'wave');
    dialogue.progress(steps.length, steps.length);

    if (!(await dialogue.say(C.thanks, 500)) || tk !== token) return;
    if (!(await waitNext(tk))) return;
    if (!(await dialogue.say([C.levelLead + ':', el('p', { class: 'level' }, `Mức ${lv.level}: ${lv.name}`), lv.mascot, lv.summary], 700)) || tk !== token) return;
    if (!(await waitNext(tk))) return;

    const dBand = r.D == null ? null : r.D < data.thresholds.dLow ? 'thap' : r.D >= data.thresholds.dHigh ? 'cao' : 'vua';
    const notice = [['A', band(r.A, data.thresholds)], ['B', band(r.B, data.thresholds)], ['C', band(r.C, data.thresholds)], ['D', dBand]]
      .filter(([k, b]) => b && (k !== 'D' || r.dRelevant)).map(([k, b]) => data.axisFeedback[k][b]);
    if (!(await dialogue.say([C.noticeLead, el('ul', { class: 'bullets' }, notice.map((t) => el('li', {}, t))), r.controlNote ? data.controlNote : null].filter(Boolean), 700)) || tk !== token) return;
    if (!(await waitNext(tk))) return;

    const solsNode = el('div', { class: 'sols' }, lv.solutions.map(solutionCard));
    const useSigns = !!signposts && route.length > 0;
    if (useSigns) {
      signposts.show(route.map((x) => ({ room: x.room })));
      const nameOf = (x) => { const m = rooms.find((q) => q.id === x.room); return `${m.icon} ${m.name}`; };
      const list = el('ul', { class: 'bullets' }, route.map((x) => el('li', {}, el('b', {}, nameOf(x)), x.why ? `. ${x.why}` : '')));
      const care = lv.solutions.filter((x) => !x.room); // việc không có phòng: nói với thầy cô, làm lại sau...
      const careList = care.length ? [J.route.extraLead, el('ul', { class: 'bullets' }, care.map((x) => el('li', {}, `${x.icon} `, el('b', {}, x.title), x.text ? `. ${x.text}` : '')))] : [];
      if (!(await dialogue.say([J.route.lead.replace('{rooms}', route.map(nameOf).join(' rồi ')), list], 500)) || tk !== token) return;
      if (!(await waitNext(tk))) return;
      if (!(await dialogue.say([...careList, J.route.tail, C.signLead], 500)) || tk !== token) return;
    } else {
      dialogue.sheet(solsNode);
      if (!(await dialogue.say(C.solutionsLead + ' Bấm nút trong danh sách để đi thẳng tới đó.', 500)) || tk !== token) return;
    }
    if (!(await waitNext(tk))) return;
    dialogue.sheet(null);

    // so với lần làm trước của chính bạn (nếu có): cây cao thấp ở bục bên trái, lời trung tính
    const cmp = compareHistory(prev, cur, data);
    if (cmp) {
      const CM = J.compare;
      if (compare) compare.show(cmp.bars, { prev: CM.prevName, cur: CM.curName });
      if (!(await dialogue.say([CM.lead, el('p', { class: 'small' }, cmp.short ? CM.short : CM.gap.replace('{days}', cmp.days)), CM.howTo], 700)) || tk !== token) return;
      if (!(await waitNext(tk))) return;
      if (!(await dialogue.say(el('ul', { class: 'bullets' }, cmp.lines.map((t) => el('li', {}, t))), 700)) || tk !== token) return;
      if (!(await waitNext(tk))) return;
      if (!(await dialogue.say([CM.overall[cmp.dir], cmp.dir === 'up' ? el('p', { class: 'safe' }, data.safety) : null].filter(Boolean), 700)) || tk !== token) return;
      if (!(await waitNext(tk))) return;
    }

    // lời hẹn "Nếu... thì..." (journey) ngay trong hội thoại này; "Để lần sau" thì đi tiếp
    if (ctx.journey) await ctx.journey.offerPromise('nhan-thuc');
    if (tk !== token) return;

    const extra = [r.dLow && r.dRelevant ? data.dLowTip : null].filter(Boolean);
    if (!(await dialogue.say([...extra, el('p', { class: 'small' }, data.disclaimer + ' ' + data.draftNote)], 700)) || tk !== token) return;
    let retestSet = false;
    const setRetest = async () => {
      const due = retestDate(J.retest.days);
      save(RETEST_KEY, { set: dayKey(), due }); retestSet = true;
      dialogue.replies([]);
      if (!(await dialogue.say(J.retest.set.replace('{date}', dayLabel(due)), 400)) || tk !== token) return;
      finalReplies();
    };
    const finalReplies = () => dialogue.replies([
      !retestSet ? { label: J.retest.button, onClick: setRetest } : null,
      backTo ? { label: backTo.label, cls: 'primary', onClick: () => { dialogue.end(true); backTo.action(); } } : null,
      useSigns
        ? { label: C.seeSigns, onClick: () => dialogue.end(true) }
        : { label: 'Xem lại gợi ý', onClick: () => { dialogue.sheet(solsNode); dialogue.say('Gợi ý của mình đây. Bấm nút trong danh sách để đi thẳng tới đó nhé.', 300); } },
      { label: C.detail, onClick: () => showDetail(r) },
      { label: C.again, cls: 'ghost', onClick: reset },
      { label: 'Đóng', cls: 'ghost', onClick: () => dialogue.end() },
    ]);
    finalReplies();
    onDone && onDone(r);
  }

  function solutionCard(s) {
    const room = s.room ? ctx.data.rooms.rooms.find((x) => x.id === s.room) : null;
    return el('div', { class: 'sol' },
      el('div', { class: 'sol-head' }, el('span', { class: 'sol-ico' }, s.icon), el('b', {}, s.title)),
      el('p', {}, s.text),
      room ? el('button', { type: 'button', class: 'btn ghost small-btn', onClick: () => { dialogue.end(true); ctx.goto(room.id, { open: true }); } },
        `Đi tới ${room.name}${room.demo ? ' (bản demo)' : ''}`) : null);
  }

  function showDetail(r) {
    const fmt = (v) => (v == null ? '-' : v.toFixed(1).replace('.', ','));
    dialogue.sheet(el('div', {}, el('ul', { class: 'axes' }, ['A', 'B', 'C', 'D'].map((k) =>
      el('li', {}, el('span', {}, data.axes[k]), el('b', {}, fmt(r[k]) + ' / 5'))).concat(
      r.N != null ? [el('li', {}, el('span', {}, `${aw.title} (không tính vào mức)`), el('b', {}, fmt(r.N) + ' / 5'))] : [])),
    el('p', { class: 'small' }, `Điểm cao ở ba mục đầu nghĩa là việc lướt đang ảnh hưởng nhiều hơn. Điểm cao ở "${data.axes.D}" là điều tốt.`)));
    dialogue.say('Đây là điểm chi tiết của bạn.', 300);
  }

  function reset() { if (compare) compare.hide(); for (const k in answers) delete answers[k]; for (const k in part0) delete part0[k]; i = -1; render(); }

  render();
}
