// Ba bức tranh cho góc "Nhìn lâu" (phòng Trò chơi), tự vẽ bằng canvas (không tải ảnh, không bản quyền).
// Mỗi bức vẽ theo `params` trong data/games.json (số chim, màu cửa sổ...), nên câu hỏi/đáp án luôn khớp tranh.
// Tranh tĩnh, màu dịu, không chữ số. Chi tiết gây nhiễu (mây, vịt, quả táo...) không được hỏi tới.
export const ART_W = 1280, ART_H = 860;

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ell = (g, x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
const rect = (g, x, y, w, h, fill, rad = 0) => { g.fillStyle = fill; g.beginPath(); if (rad) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h); g.fill(); };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const hex = (colors, key) => (colors[key] ? colors[key].hex : key);

function sky(g, top, bottom, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, ART_W, ART_H);
}
const cloud = (g, x, y, s) => { for (const [dx, dy, r] of [[0, 0, 34], [38, -14, 40], [78, 0, 34], [38, 10, 36]]) ell(g, x + dx * s, y + dy * s, r * s, r * s * 0.8, 'rgba(255,255,255,.92)'); };
/** Chia vùng (cols x rows) thành các ô, trả về n tâm ô khác nhau (xáo ngẫu nhiên có hạt) + chút lệch. */
function cells(r, n, x0, y0, w, h, cols, rows, jit) {
  const all = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) all.push([i, j]);
  return shuffle(all, r).slice(0, n).map(([i, j]) => [x0 + (i + 0.5) * (w / cols) + (r() - 0.5) * jit, y0 + (j + 0.5) * (h / rows) + (r() - 0.5) * jit * 0.6]);
}

/* ---------- 1. Làng bên hồ ---------- */
function drawVillage(g, P, C) {
  const r = rng(11);
  sky(g, '#bfe3f2', '#f6efd8', 520);
  ell(g, 1170, 100, 62, 62, '#fff2b8'); ell(g, 1170, 100, 44, 44, '#ffd96a');
  cloud(g, 120, 90, 1.0); cloud(g, 760, 60, 0.8); cloud(g, 1020, 210, 0.7);
  // đồi xa và đồng cỏ
  ell(g, 300, 520, 520, 120, '#a9cf9a'); ell(g, 1000, 530, 560, 130, '#98c58b');
  rect(g, 0, 500, ART_W, 160, '#8fc27f');
  // hồ
  rect(g, 0, 650, ART_W, 210, '#7fb6d6');
  for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; const x = r() * ART_W, y = 670 + r() * 170; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); }
  rect(g, 0, 640, ART_W, 16, '#c9b78a');   // bờ
  // đường nhỏ
  poly(g, [[560, 650], [620, 650], [700, 580], [650, 580]], '#e8d9ae');
  // nhà
  const wallCols = ['#f6e7cf', '#f9d9c0', '#efe3b8', '#f1d6d6'], roofCols = ['#b9603f', '#6f8fb0', '#a8503c', '#7d6aa6'];
  const hx = [60, 340, 620, 900];
  hx.forEach((x, i) => {
    const w = 190, y = 450;
    rect(g, x, y, w, 130, wallCols[i], 6);
    poly(g, [[x - 14, y + 4], [x + w / 2, y - 80], [x + w + 14, y + 4]], roofCols[i]);
    rect(g, x + w - 52, y - 70, 26, 50, '#8b7762');   // ống khói
    rect(g, x + 22, y + 52, 40, 78, '#8a5a3a', 6);    // cửa chính
    ell(g, x + 54, y + 92, 3, 3, '#e8c87a');
    const wc = hex(C, P.windows[i]);
    rect(g, x + 100, y + 40, 54, 50, '#fffaf0', 5);   // khung cửa sổ
    rect(g, x + 106, y + 46, 42, 38, wc, 3);
    g.strokeStyle = '#fffaf0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 127, y + 46); g.lineTo(x + 127, y + 84); g.moveTo(x + 106, y + 65); g.lineTo(x + 148, y + 65); g.stroke();
    ell(g, x + w / 2, y - 22, 9, 9, '#fffaf0');      // cửa tò vò nhỏ (không màu)
  });
  // cây (một số có quả đỏ)
  const treeX = [295, 575, 855, 1150], withFruit = new Set(shuffle([0, 1, 2, 3], rng(5)).slice(0, P.fruitTrees));
  treeX.forEach((x, i) => {
    rect(g, x - 9, 500, 18, 90, '#7a5a3c');
    ell(g, x, 470, 44, 50, '#4f9a5c'); ell(g, x - 24, 490, 30, 30, '#5aa868'); ell(g, x + 26, 488, 28, 28, '#5aa868');
    if (withFruit.has(i)) for (const [dx, dy] of [[-20, 456], [16, 450], [-4, 488], [28, 482], [-30, 484]]) ell(g, x + dx, dy, 7, 7, '#d9453d');
  });
  // hàng rào + hoa nhỏ
  for (let x = 20; x < 260; x += 34) rect(g, x, 592, 10, 40, '#fffaf0', 2);
  rect(g, 14, 602, 250, 6, '#fffaf0');
  for (let i = 0; i < 30; i++) ell(g, 20 + r() * 1240, 610 + r() * 24, 4, 4, ['#fff', '#ffe27a', '#f6a6c1'][i % 3]);
  // thuyền buồm
  const bx = shuffle([210, 500, 790, 1050], rng(9)).slice(0, P.boats);
  bx.forEach((x, i) => {
    const y = 735 + (i % 2) * 36;
    poly(g, [[x - 62, y], [x + 62, y], [x + 40, y + 26], [x - 40, y + 26]], '#8a5a3a');
    rect(g, x - 2, y - 98, 5, 98, '#6a4a30');
    poly(g, [[x + 5, y - 94], [x + 5, y - 8], [x + 62, y - 8]], '#fffaf0');
    poly(g, [[x - 5, y - 80], [x - 5, y - 8], [x - 48, y - 8]], ['#f2c14e', '#ee8fb0'][i % 2]);
  });
  // vịt vàng (nhiễu) và lá sen
  for (const [x, y] of [[380, 800], [940, 790], [1180, 720]]) { ell(g, x, y, 22, 13, '#f7d24d'); ell(g, x + 18, y - 12, 10, 10, '#f7d24d'); poly(g, [[x + 26, y - 12], [x + 38, y - 9], [x + 26, y - 6]], '#e98a3a'); }
  for (const [x, y] of [[120, 790], [680, 820], [1100, 830]]) ell(g, x, y, 30, 12, '#4f9a5c');
  // diều đỏ (nhiễu) với dây
  poly(g, [[1010, 190], [1040, 230], [1010, 270], [980, 230]], '#e0584d');
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(1010, 270); g.quadraticCurveTo(1060, 380, 980, 470); g.stroke();
  // chim (đếm được): chữ V mảnh
  cells(rng(3), P.birds, 40, 70, 940, 250, 4, 2, 90).forEach(([x, y]) => {
    g.strokeStyle = '#38384a'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 24, y + 2); g.quadraticCurveTo(x - 12, y - 15, x, y); g.quadraticCurveTo(x + 12, y - 15, x + 24, y + 2); g.stroke();
  });
}

/* ---------- 2. Góc bàn học ---------- */
function drawDesk(g, P, C) {
  const r = rng(23);
  rect(g, 0, 0, ART_W, ART_H, '#efe4cc');
  rect(g, 0, 380, ART_W, 6, '#d9c9a6');
  // cửa sổ
  rect(g, 70, 70, 290, 290, '#c9a373', 8); rect(g, 88, 88, 254, 254, '#bfe3f2', 4); cloud(g, 130, 160, 0.9);
  rect(g, 212, 88, 8, 254, '#c9a373'); rect(g, 88, 208, 254, 8, '#c9a373');
  // đồng hồ treo (không số), áp phích, ghi chú dán
  ell(g, 700, 160, 78, 78, '#a8774a'); ell(g, 700, 160, 66, 66, '#fffaf0');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rect(g, 700 + Math.sin(a) * 54 - 2, 160 - Math.cos(a) * 54 - 5, 4, 10, '#6a4a30'); }
  g.strokeStyle = '#3a2a20'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(700, 160); g.lineTo(700 + 30, 160 - 24); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(700, 160); g.lineTo(700 - 8, 160 - 48); g.stroke();
  rect(g, 900, 70, 300, 220, '#fffaf0', 6); rect(g, 922, 92, 256, 120, '#9ec9a6'); ell(g, 1050, 150, 40, 40, '#f2c14e'); poly(g, [[922, 212], [1010, 140], [1100, 212]], '#6fa383'); poly(g, [[1020, 212], [1100, 130], [1178, 212]], '#5a9170');
  [['#ffe27a', 430, 90], ['#f6a6c1', 500, 110], ['#9fd6e8', 450, 190], ['#c9e6a4', 540, 200]].forEach(([c, x, y]) => { rect(g, x, y, 64, 64, c, 4); });
  // kệ nhỏ với đồ trang trí
  rect(g, 420, 330, 780, 14, '#a8774a');
  [['#c9805f', 450], ['#6f9fb5', 500], ['#e3c46b', 540]].forEach(([c, x]) => rect(g, x, 260, 34, 70, c, 3));
  ell(g, 800, 300, 26, 30, '#8fb59a'); rect(g, 785, 322, 30, 8, '#c2693c');
  // mặt bàn
  rect(g, 0, 560, ART_W, 300, '#c7955f'); rect(g, 0, 560, ART_W, 14, '#a8774a');
  for (let i = 0; i < 24; i++) { g.strokeStyle = 'rgba(120,80,40,.18)'; g.lineWidth = 2; g.beginPath(); const y = 600 + r() * 240; g.moveTo(r() * 400, y); g.lineTo(600 + r() * 680, y + (r() - 0.5) * 8); g.stroke(); }
  // ống bút + bút (đếm được)
  const cx = 250, base = 690;
  const pencilCols = ['#e0584d', '#4f8fd6', '#f2c14e', '#4fae6a', '#ee8fb0', '#8a63c8', '#ee8a3a', '#6fb5b5'];
  const n = P.pencils;
  for (let i = 0; i < n; i++) {
    const a = -0.55 + (1.1 * i) / Math.max(1, n - 1), len = 150 + (i % 3) * 22;
    g.save(); g.translate(cx, base - 40); g.rotate(a);
    rect(g, -7, -len, 14, len, pencilCols[i % pencilCols.length], 3); poly(g, [[-7, -len], [7, -len], [0, -len - 20]], '#f3d6aa'); poly(g, [[-3, -len - 9], [3, -len - 9], [0, -len - 20]], '#3a2a20');
    g.restore();
  }
  rect(g, cx - 64, base - 80, 128, 150, '#5aa6a6', 12); rect(g, cx - 64, base - 80, 128, 16, '#4a9090', 8);
  rect(g, cx - 50, base - 10, 100, 8, 'rgba(255,255,255,.35)', 4);
  // chồng sách (đếm được)
  const bookCols = ['#c9805f', '#6f9fb5', '#e3c46b', '#8fb59a', '#b58fb5', '#a6523f'];
  let y = 700;
  for (let i = 0; i < P.books; i++) {
    const h = 40 + ((i * 13) % 14), w = 230 - (i % 2) * 24 + (i === 2 ? 14 : 0), x = 640 - w / 2 + (((i * 37) % 21) - 10);
    y -= h; rect(g, x, y, w, h, bookCols[i % bookCols.length], 6); rect(g, x + 10, y + 6, w - 20, h - 12, 'rgba(255,255,255,.18)', 3); rect(g, x + w - 18, y, 4, h, 'rgba(0,0,0,.12)');
  }
  // cốc (hỏi màu) + quai
  const mx = 990, my = 640; g.strokeStyle = hex(C, P.mug); g.lineWidth = 16; g.beginPath(); g.arc(mx + 66, my + 40, 28, -1.2, 1.2); g.stroke();
  rect(g, mx - 62, my - 10, 124, 110, hex(C, P.mug), 14); rect(g, mx - 54, my + 4, 12, 76, 'rgba(255,255,255,.28)', 6); ell(g, mx, my - 10, 62, 10, 'rgba(0,0,0,.2)');
  // nhiễu: táo đỏ, tẩy, thước
  ell(g, 850, 700, 30, 28, '#d9453d'); rect(g, 848, 664, 4, 14, '#6a4a30'); poly(g, [[852, 668], [878, 660], [868, 680]], '#4fae6a');
  rect(g, 420, 740, 190, 22, '#f3d6aa', 4); for (let i = 0; i < 9; i++) rect(g, 436 + i * 20, 740, 2, i % 2 ? 9 : 14, '#8a6a4a');
  rect(g, 1120, 760, 58, 28, '#e8e0f0', 5); rect(g, 1120, 760, 22, 28, '#7aa2d6', 5);
  // cây chậu
  rect(g, 1130, 620, 64, 60, '#c2693c', 6); for (const [dx, dy, rr] of [[0, -40, 34], [-26, -14, 26], [26, -14, 26]]) ell(g, 1162 + dx, 610 + dy, rr, rr, '#4fae6a');
}

/* ---------- 3. Vườn hoa ---------- */
function drawGarden(g, P, C) {
  const r = rng(37);
  sky(g, '#cfe8f5', '#fbf1d8', 500);
  cloud(g, 150, 70, 0.9); cloud(g, 900, 100, 0.8);
  ell(g, 250, 420, 420, 90, '#b7d8a6'); ell(g, 980, 430, 480, 100, '#a8cf98');
  // hàng rào
  rect(g, 0, 420, ART_W, 12, '#fffaf0'); rect(g, 0, 470, ART_W, 12, '#fffaf0');
  for (let x = 14; x < ART_W; x += 46) { poly(g, [[x, 400], [x + 16, 380], [x + 32, 400], [x + 32, 520], [x, 520]], '#fffaf0'); }
  rect(g, 0, 520, ART_W, 340, '#86bf72');
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(60,120,60,.35)'; g.lineWidth = 3; const x = r() * ART_W, y = 540 + r() * 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y - 14); g.stroke(); }
  // hoa: hai hàng 9 ô; P.red bông đỏ, còn lại các màu khác (không đỏ)
  const others = ['#f2c14e', '#ee8fb0', '#8a63c8', '#fffaf0'], slots = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) { if (row && i === 4) continue; slots.push([90 + i * 138 + (row ? 40 : 0) + (r() - 0.5) * 30, (row ? 745 : 650) + (r() - 0.5) * 20]); }   // chừa ô giữa hàng dưới cho ốc sên
  const redIdx = new Set(shuffle(slots.map((_, i) => i), rng(71)).slice(0, P.red));
  slots.forEach(([x, y], i) => {
    const col = redIdx.has(i) ? '#d9453d' : others[i % others.length], h = 90 + (i % 3) * 14;
    g.strokeStyle = '#4a8a52'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + h * 0.9); g.lineTo(x, y); g.stroke();
    ell(g, x - 22, y + 50, 22, 8, '#4a8a52');
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ell(g, x + Math.cos(a) * 24, y + Math.sin(a) * 24, 17, 17, col); }
    ell(g, x, y, 13, 13, col === '#fffaf0' ? '#f2c14e' : '#f7e08a');
  });
  // ốc sên: vỏ tròn có xoắn + thân
  const sx = 664, sy = 832; ell(g, sx - 10, sy + 8, 64, 14, '#d8c9a8'); ell(g, sx + 40, sy - 6, 20, 16, '#d8c9a8'); g.strokeStyle = '#d8c9a8'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx + 48, sy - 18); g.lineTo(sx + 56, sy - 40); g.moveTo(sx + 38, sy - 18); g.lineTo(sx + 36, sy - 40); g.stroke();
  ell(g, sx - 12, sy - 16, 38, 38, hex(C, P.snail)); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(sx - 12, sy - 16, 22, 0.4, 5.6); g.stroke(); g.beginPath(); g.arc(sx - 12, sy - 16, 10, 0.4, 5.6); g.stroke();
  // bình tưới (nhiễu) + bồ công anh nhỏ
  rect(g, 1100, 528, 90, 62, '#7fb0cf', 12); g.strokeStyle = '#7fb0cf'; g.lineWidth = 10; g.beginPath(); g.moveTo(1100, 544); g.lineTo(1050, 508); g.stroke(); g.beginPath(); g.arc(1160, 528, 24, Math.PI, 0); g.stroke();
  for (const [x, y] of [[60, 830], [340, 845], [930, 840]]) ell(g, x, y, 8, 8, '#fffaf0');
  // bướm (đếm được): hai cặp cánh + thân, màu không đỏ
  const wings = [['#f2a43a', '#f7d27a'], ['#6fa8e0', '#b8d8f5'], ['#b48ae0', '#e0cdf5'], ['#4fc2a0', '#b4ead8'], ['#f2c14e', '#fff0b0'], ['#ee8fb0', '#fbd0de']];
  cells(rng(8), P.butterflies, 60, 130, 1160, 250, 4, 2, 110).forEach(([x, y], i) => {
    const [a, b] = wings[i % wings.length];
    g.save(); g.translate(x, y); g.rotate((i % 2 ? 1 : -1) * 0.25);
    ell(g, -17, -10, 18, 22, a); ell(g, 17, -10, 18, 22, a); ell(g, -13, 12, 12, 15, b); ell(g, 13, 12, 12, 15, b);
    rect(g, -3, -16, 6, 38, '#4a3a30', 3); g.restore();
  });
  // ong (nhiễu): vàng sọc đen, nhỏ
  ell(g, 1060, 300, 14, 10, '#f2c14e'); rect(g, 1055, 292, 4, 16, '#3a2a20'); rect(g, 1063, 292, 4, 16, '#3a2a20'); ell(g, 1056, 288, 8, 6, 'rgba(255,255,255,.7)');
}

const PAINTERS = { 'lang-ho': drawVillage, 'ban-hoc': drawDesk, 'vuon-hoa': drawGarden };

/** Vẽ bộ tranh `set` (trong data/games.json) lên g (canvas ART_W x ART_H). */
export function drawArt(g, set, colors) {
  const f = PAINTERS[set.id]; if (!f) throw new Error('games-look-art: không có tranh ' + set.id);
  g.lineCap = 'round'; g.lineJoin = 'round';
  f(g, set.params, colors);
}
