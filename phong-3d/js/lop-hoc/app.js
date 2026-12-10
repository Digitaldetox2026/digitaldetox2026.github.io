// Chế độ lớp học: từng bước một màn, giờ đếm lùi, giáo viên tự bấm Tiếp/Lùi. Không lưu gì về học sinh.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

async function load() {
  const [lh, jr] = await Promise.all([
    fetch('data/lop-hoc.json').then((r) => r.json()),
    fetch('data/journey.json').then((r) => r.json()),
  ]);
  return { lh, jr };
}

const { lh, jr } = await load();
const steps = lh.steps;
let cur = 0, left = steps[0].seconds, running = true, last = performance.now(), hintOn = true, picked = -1;

function roomUrl(room) { return `index.html?goto=${encodeURIComponent(room)}&notimer`; }

function pickOptions(step) {
  return step.pick.map((ref) => {
    const [room, id] = ref.split(':');
    const o = (jr.promises[room]?.options || []).find((x) => x.id === id);
    return o ? { ifText: o.ifText, thenText: o.thenText } : null;
  }).filter(Boolean);
}

function render() {
  const s = steps[cur];
  $('#stepof').textContent = lh.stepOf.replace('{n}', cur + 1).replace('{total}', steps.length);
  const dots = $('#dots'); dots.innerHTML = '';
  steps.forEach((st, i) => {
    const li = el('li', 'lh-dot' + (i === cur ? ' on' : i < cur ? ' past' : ''), st.name);
    dots.append(li);
  });
  $('#prev').textContent = '◂ ' + lh.prev;
  $('#next').textContent = lh.next + ' ▸';
  $('#prev').disabled = cur === 0;
  $('#next').disabled = cur === steps.length - 1;
  $('#hintbtn').textContent = hintOn ? lh.hintHide : lh.hintShow;
  $('#keys').textContent = lh.keys;

  const stage = $('#stage'); stage.innerHTML = '';
  const left_ = el('section', 'lh-main');
  left_.append(el('div', 'lh-kicker', s.name + ' · ' + lh.minutes.replace('{m}', Math.round(s.seconds / 60))));
  left_.append(el('h1', 'lh-big' + (s.pick ? ' sm' : ''), s.big));
  left_.append(el('p', 'lh-sub', s.sub));

  if (s.pick) {
    const list = el('div', 'lh-picks');
    pickOptions(s).forEach((o, i) => {
      const b = el('button', 'lh-pick' + (i === picked ? ' on' : ''));
      b.type = 'button';
      b.append(el('span', 'lh-num', String(i + 1)));
      const t = el('span', 'lh-picktxt');
      t.append(el('b', '', s.pickIf + ' '), document.createTextNode(o.ifText + ', '), el('b', '', s.pickThen + ' '), document.createTextNode(o.thenText));
      b.append(t);
      b.onclick = () => { picked = picked === i ? -1 : i; render(); };
      list.append(b);
    });
    left_.append(list);
    left_.append(el('p', 'lh-note', s.pickNote));
  }
  if (s.room) {
    const a = el('a', 'lh-btn lh-open', lh.openRoom + ' ▸');
    a.href = roomUrl(s.room); a.target = '_blank'; a.rel = 'noopener';
    const wrap = el('div', 'lh-openwrap'); wrap.append(a, el('span', 'lh-note', lh.openHint));
    left_.append(wrap);
  }
  if (s.closing) {
    const a = el('a', 'lh-btn lh-open', s.printLabel);
    a.href = 'lop-hoc-phieu.html'; a.target = '_blank'; a.rel = 'noopener';
    const wrap = el('div', 'lh-openwrap'); wrap.append(a);
    left_.append(wrap);
    left_.append(el('p', 'lh-care', s.care));
  }

  const side = el('aside', 'lh-side');
  const clock = el('div', 'lh-clock'); clock.id = 'clock'; clock.textContent = fmt(left);
  side.append(clock, el('div', 'lh-clocknote')); side.lastChild.id = 'clocknote';
  const ctl = el('div', 'lh-ctl');
  const pb = el('button', 'lh-btn lh-small', running ? lh.pause : lh.resume); pb.id = 'pausebtn'; pb.type = 'button';
  pb.onclick = () => { running = !running; last = performance.now(); pb.textContent = running ? lh.pause : lh.resume; };
  const rb = el('button', 'lh-btn lh-small lh-ghost', lh.reset); rb.type = 'button';
  rb.onclick = () => { left = s.seconds; last = performance.now(); tick(); };
  ctl.append(pb, rb); side.append(ctl);
  if (hintOn) {
    const h = el('div', 'lh-hint'); h.append(el('div', 'lh-hinttitle', lh.hintTitle));
    const ul = el('ul'); s.hint.forEach((t) => ul.append(el('li', '', t))); h.append(ul); side.append(h);
  }
  stage.append(left_, side);
  tick();
}

function tick() {
  const c = $('#clock'); if (!c) return;
  c.textContent = fmt(left);
  c.classList.toggle('low', left <= 10 && left > 0);
  c.classList.toggle('zero', left <= 0);
  $('#clocknote').textContent = left <= 0 ? lh.timeUp : '';
}

function go(n) {
  if (n < 0 || n >= steps.length) return;
  cur = n; left = steps[cur].seconds; running = true; last = performance.now(); picked = -1; render();
}

setInterval(() => {
  const now = performance.now(), dt = (now - last) / 1000; last = now;
  if (running && left > 0) { left = Math.max(0, left - dt); tick(); }
}, 250);

$('#prev').onclick = () => go(cur - 1);
$('#next').onclick = () => go(cur + 1);
$('#hintbtn').onclick = () => { hintOn = !hintOn; render(); };
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(cur + 1);
  else if (e.key === 'ArrowLeft') go(cur - 1);
  else if (e.key === ' ') { e.preventDefault(); $('#pausebtn')?.click(); }
  else if (e.key === 'g' || e.key === 'G') $('#hintbtn').click();
});
document.title = lh.title + ' - ' + lh.brand;
render();
