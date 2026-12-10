// Trang "Cơn thèm": luồng ~90 giây, 6 bước. Chữ ở data/con-them.json. Chỉ lưu trên máy (journey/store.js -> storage.js).
import { addEvent } from '../journey/store.js';
import { startReset, reset } from './reset-view.js';
import { runBreath, runWave } from './anim.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), stepEl = $('step');
const TONG = 6;
let D, buoc = 0, tuDon = [];
const tra = { vat: null, camXuc: null, viec: null, daGhi: false };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tạo phần tử; con là chuỗi hoặc phần tử, bỏ qua null/false (QUY_TAC 5). */
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) e.append(kid);
  return e;
}
const don = (fn) => tuDon.push(fn);
function dungMoi() { tuDon.forEach((f) => { try { f(); } catch { /* bỏ qua */ } }); tuDon = []; }

/** Vẽ một bước: nội dung + nút dưới cùng. */
function ve(n, noiDung, nut) {
  dungMoi(); buoc = n;
  stepEl.textContent = n ? D.buoc.replace('{n}', n).replace('{total}', TONG) : '';
  app.replaceChildren(el('div', { class: 'fade' }, noiDung));
  document.querySelector('.dock')?.remove();
  if (nut && nut.length) document.body.append(el('div', { class: 'dock' }, nut));
  scrollTo(0, 0);
}
const nutChinh = (text, fn, extra = '') => el('button', { class: 'btn main ' + extra, type: 'button', onclick: fn }, text);
const nutIm = (text, fn) => el('button', { class: 'btn quiet', type: 'button', onclick: fn }, text);
const care = (text) => el('p', { class: 'care', role: 'note' }, text);

/** Bước chọn một ô: hiện phản hồi, rồi nút Tiếp. */
function chonMot({ n, hoi, phu, chon, phanHoi, giuLai, them, thanhPhan, tiep, truoc }) {
  const fb = el('p', { class: 'line', 'aria-live': 'polite' });
  const dockBtn = nutChinh(D.tiep, () => tiep(da), 'center'); dockBtn.hidden = true;
  let da = null;
  const lop = el('div', { class: 'opts' });
  const noiDung = [truoc, el('h2', {}, hoi), phu && el('p', { class: 'sub' }, phu), lop, fb, thanhPhan];
  chon.forEach((o) => {
    const b = el('button', { class: 'btn', type: 'button', 'data-id': o.id, onclick: () => {
      lop.querySelectorAll('.btn').forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
      da = o; fb.textContent = (o.phanHoi || (phanHoi && phanHoi[o.id])) || ''; giuLai && giuLai(o);
      reset.play('nod'); dockBtn.hidden = false;
      if (them) them(o, fb);
    } }, o.nhan);
    lop.append(b);
  });
  ve(n, noiDung, [dockBtn]);
}

/* ---- 6 bước ---- */
function b1() {
  chonMot({ n: 1, truoc: el('p', { class: 'lead' }, D.chao), hoi: D.b1.hoi, phu: D.b1.phu, chon: D.b1.chon, phanHoi: D.b1.phanHoi,
    giuLai: (o) => { tra.vat = o.id; }, tiep: b2, thanhPhan: el('p', { class: 'foot' }, D.an.text) });
}
function b2() {
  let ca = null;
  chonMot({ n: 2, hoi: D.b2.hoi, phu: D.b2.phu, chon: D.b2.chon, phanHoi: D.b2.phanHoi,
    giuLai: (o) => { tra.camXuc = o.id; },
    them: (o, fb) => { ca && ca.remove(); ca = null; if (o.id === 'buon') { ca = care(D.b2.antoanBuon); fb.after(ca); } },
    tiep: b3 });
}
function b3() {
  const orb = el('i'), chu = el('div', { class: 'orb-text', 'aria-live': 'off' }, ' ');
  const dock = [nutIm(D.boQua, b4)];
  ve(3, [el('h2', {}, D.b3.hoi), el('p', { class: 'sub' }, D.b3.phu), el('div', { class: 'breath' }, el('div', { class: 'orb' }, orb), chu)], dock);
  reset.play('stand');
  const stop = runBreath({ orb, chu, hit: D.b3.hit, tho: D.b3.tho, reduce, onBreath: (v) => reset.breath(v), onEnd: () => {
    chu.textContent = D.b3.xong; document.querySelector('.dock').replaceChildren(nutChinh(D.tiep, b4, 'center'));
  } });
  don(stop); don(() => { reset.breath(0); reset.play('idle'); });
}
function b4() {
  const cv = el('canvas', { class: 'wave', role: 'img', 'aria-label': D.b4.xem });
  const hoiLai = el('div', { hidden: '' });
  const dock = [nutIm(D.boQua, () => hienLai(true))];
  ve(4, [el('h2', {}, D.b4.hoi), D.b4.dong.map((t) => el('p', { class: 'line' }, t)), cv, el('p', { class: 'sub' }, D.b4.nhacLai), hoiLai], dock);
  reset.play('stand');
  const hienLai = (nhanh) => {
    if (!hoiLai.hidden) return; hoiLai.hidden = false;
    const fb = el('p', { class: 'line' }), tiep = nutChinh(D.tiep, b5, 'center'); tiep.hidden = true;
    hoiLai.append(el('h2', {}, D.b4.hoiLai), el('div', { class: 'opts' }, D.b4.chon.map((o) => el('button', { class: 'btn', type: 'button', onclick: (e) => {
      hoiLai.querySelectorAll('.btn').forEach((x) => x.classList.remove('sel')); e.currentTarget.classList.add('sel'); fb.textContent = o.phanHoi; tiep.hidden = false; reset.play('nod');
    } }, o.nhan))), fb);
    document.querySelector('.dock').replaceChildren(tiep);
    if (nhanh) hoiLai.scrollIntoView({ block: 'center' });
  };
  don(runWave(cv, { giay: 14, reduce, onEnd: () => hienLai(false) }));
  don(() => reset.play('idle'));
}
function b5() {
  const ds = [...D.b5.viec[tra.camXuc || 'quen'], { id: 'tuchon', nhan: D.b5.tuChon }];
  chonMot({ n: 5, hoi: D.b5.hoi, phu: D.b5.phu, chon: ds.map((o) => ({ ...o, phanHoi: D.b5.phanHoi })), giuLai: (o) => { tra.viec = o.id === 'tuchon' ? null : o.nhan; }, tiep: b6 });
}
function b6() {
  const nd = () => [el('h2', {}, D.b6.hoi), el('p', { class: 'sub' }, D.b6.phu)];
  const dat = nutChinh(D.b6.datHen, demNguoc, 'center');
  ve(6, nd(), [dat, el('button', { class: 'btn center', type: 'button', onclick: xong }, D.b6.diLam)]);
}
function demNguoc() {
  const end = Date.now() + 10 * 60 * 1000;
  const so = el('div', { class: 'count', role: 'timer' }, '10:00'), msg = el('p', { class: 'line' }, D.b6.nhacDongHo);
  ve(6, [el('h2', {}, D.b6.datHen), so, msg], [el('button', { class: 'btn center', type: 'button', onclick: xong }, D.b6.huyHen)]);
  const tick = () => {
    const con = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    so.textContent = `${String(Math.floor(con / 60)).padStart(2, '0')}:${String(con % 60).padStart(2, '0')}`;
    if (!con) {
      clearInterval(h); so.textContent = '00:00'; msg.textContent = D.b6.henXong;
      document.querySelector('.dock').replaceChildren(nutChinh(D.b6.dung, xong, 'center'), el('button', { class: 'btn center', type: 'button', onclick: xong }, D.b6.tiepXem));
    }
  };
  const h = setInterval(tick, 500); don(() => clearInterval(h)); tick();
}
function xong() {
  if (!tra.daGhi) { tra.daGhi = true; try { addEvent('craving-done', 'con-them'); } catch (e) { console.warn(e); } }
  reset.play('wave');
  const g = D.ghim, huongDan = (k) => [el('h3', {}, g[k].ten), el('ol', {}, g[k].buoc.map((s) => el('li', {}, s)))];
  ve(0, [
    el('h2', {}, D.xong.hoi), D.xong.dong.map((t) => el('p', { class: 'line' }, t)),
    tra.viec && el('p', { class: 'line' }, `${D.xong.viec}: ${tra.viec}.`),
    care(D.an.text),
    el('details', {}, el('summary', {}, g.tieuDe), el('p', { class: 'sub' }, g.phu), huongDan('android'), huongDan('iphone')),
  ], [
    el('a', { class: 'btn main center', href: 'index.html', style: 'text-decoration:none' }, D.xong.veThe),
    nutIm(D.xong.lamLai, () => { tra.vat = tra.camXuc = tra.viec = null; tra.daGhi = false; b1(); }),
  ]);
}

(async function khoiDong() {
  try { D = await (await fetch('data/con-them.json')).json(); }
  catch { app.textContent = 'Không tải được nội dung. Bạn thử tải lại trang nhé. Nếu cần hỗ trợ, hãy nói chuyện với thầy cô hoặc người lớn bạn tin, hoặc gọi 111.'; return; }
  $('t-ve').textContent = D.veThe;
  b1(); startReset();
  window.__conThem = { b1, b2, b3, b4, b5, b6, xong, tra };   // để kiểm thử
})();
