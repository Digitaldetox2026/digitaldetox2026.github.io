// Phiếu tuần in A4 đen trắng. Chữ ở data/lop-hoc.json. Không lưu gì.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const { phieu: p } = await fetch('data/lop-hoc.json').then((r) => r.json());
document.title = p.title + ' - D-RESET';
const root = document.getElementById('sheet');
root.append(el('div', 'ph-brand', 'D-RESET'), el('h1', 'ph-title', p.title), el('p', 'ph-sub', p.sub), el('p', 'ph-name', p.name));

const pr = el('div', 'ph-promise');
pr.append(el('h2', '', p.promiseTitle));
for (const w of [p.if, p.then]) {
  const row = el('div', 'ph-line'); row.append(el('b', '', w), el('span', 'ph-fill')); pr.append(row);
}
root.append(pr);

const t = el('table', 'ph-table');
const hr = el('tr'); [p.colDay, p.colDone, p.colNote].forEach((h) => hr.append(el('th', '', h)));
t.append(hr);
p.days.forEach((d) => {
  const r = el('tr'); r.append(el('td', 'ph-day', d));
  const c = el('td', 'ph-tickcell'); c.append(el('span', 'ph-box'), el('span', 'ph-ticklbl', p.tick)); r.append(c, el('td', 'ph-notecell'));
  t.append(r);
});
root.append(t, el('p', 'ph-rest', p.restNote), el('p', 'ph-care', p.care));

document.getElementById('printbtn').textContent = p.print;
document.getElementById('printbtn').onclick = () => print();
document.getElementById('backlink').textContent = p.back;
document.getElementById('printhint').textContent = p.printHint;
