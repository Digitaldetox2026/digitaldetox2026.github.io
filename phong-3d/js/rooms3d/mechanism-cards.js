// Hình vẽ trong máy (canvas) cho các hiện vật của phòng Hiểu cơ chế: băng thẻ video, thẻ "hay"/"chưa có gì", thẻ chủ đề, mặt gương, màn hình TV.
// Màu pastel dịu, không chói. Không có hình ngoài.
import * as THREE from 'three';

const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const toTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const FONT = (px, w = 700) => `${w} ${px}px "Be Vietnam Pro", system-ui, sans-serif`;
const FEED = [['#f7c9b6', '#ee9f8a'], ['#bde0d0', '#8cc5ac'], ['#c7cff5', '#9ca9e8'], ['#f7e2a6', '#ebc772']];

/** Một thẻ video giả: nền chuyển màu, đồi/mặt trời, nút phát, chấm avatar, vài vạch chữ. */
export function drawVideoCard(g, x, y, w, h, [c1, c2], seed = 0) {
  const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; rr(g, x, y, w, h, 26); g.fill();
  g.save(); rr(g, x, y, w, h, 26); g.clip();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x + w * (0.3 + 0.4 * ((seed * 37) % 10) / 10), y + h * 0.28, w * 0.13, 0, 6.3); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x, y + h * 0.78);
  for (let i = 0; i <= 8; i++) g.lineTo(x + (w * i) / 8, y + h * (0.7 + 0.06 * Math.sin(i * 1.3 + seed)));
  g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x + 34, y + 38, 16, 0, 6.3); g.fill();
  rr(g, x + 60, y + 28, 92, 9, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, x + 60, y + 44, 62, 8, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); const cx = x + w / 2, cy = y + h * 0.47; g.moveTo(cx - 16, cy - 22); g.lineTo(cx + 24, cy); g.lineTo(cx - 16, cy + 22); g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + w - 28, y + h * 0.58 + i * 38, 12, 0, 6.3); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, x + 20, y + h - 52, w * 0.5, 9, 4); g.fill(); rr(g, x + 20, y + h - 34, w * 0.34, 8, 4); g.fill();
}

/** Băng 4 thẻ xếp dọc, lát liền để cuộn mãi (wrap lặp). */
export function feedTexture(visibleFrac) {
  const [c, g] = cvs(256, 1536); g.fillStyle = '#1d2230'; g.fillRect(0, 0, 256, 1536);
  FEED.forEach((col, i) => drawVideoCard(g, 8, i * 384 + 8, 240, 368, col, i + 1));
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, visibleFrac); return t;
}

/** Thẻ lấy ra từ hộp bất ngờ. hit = thẻ "video hay" (ấm, có ngôi sao), ngược lại thẻ "chưa có gì" (xám nhạt). */
export function surpriseCardTexture(hit, text) {
  const [c, g] = cvs(256, 352);
  const gr = g.createLinearGradient(0, 0, 0, 352);
  if (hit) { gr.addColorStop(0, '#fff0bd'); gr.addColorStop(1, '#f6cf7e'); } else { gr.addColorStop(0, '#e6eaef'); gr.addColorStop(1, '#cfd6de'); }
  g.fillStyle = gr; rr(g, 4, 4, 248, 344, 26); g.fill();
  g.lineWidth = 8; g.strokeStyle = hit ? '#e9b24f' : '#b8c1cc'; g.stroke();
  if (hit) {
    g.fillStyle = '#f2a93b'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 34 : 72; g.lineTo(128 + Math.cos(a) * r, 150 + Math.sin(a) * r); }
    g.closePath(); g.fill();
  } else {
    g.fillStyle = '#aab4c0'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(88 + i * 40, 150, 12, 0, 6.3); g.fill(); }
  }
  g.fillStyle = hit ? '#7a4d12' : '#5f6b78'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(30); g.fillText(text, 128, 272);
  return toTex(c);
}

/** Dấu "?" trên ô cửa nhỏ của hộp bất ngờ. */
export function questionTexture() {
  const [c, g] = cvs(256, 160); g.fillStyle = '#34281f'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#f0d9a8'; g.font = FONT(110, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 86);
  return toTex(c);
}

/** Thẻ chủ đề (đứng trên bục gương): nền màu + biểu tượng lớn + tên ngắn. */
export function topicTexture(t) {
  const [c, g] = cvs(256, 340);
  g.fillStyle = t.color; rr(g, 4, 4, 248, 332, 28); g.fill(); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.14)'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '110px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillStyle = '#222'; g.fillText(t.emoji, 128, 140);
  g.fillStyle = '#3d2e1f'; g.font = FONT(36); g.fillText(t.name, 128, 270);
  return toTex(c);
}

/** Mặt gương: lưới 2 cột x 3 hàng. slots[i] = chỉ số chủ đề hoặc -1; fade[i] = 0..1 độ hiện của ô. Vẽ lại khi có thay đổi. */
export function createMirrorFace(topics) {
  const [c, g] = cvs(320, 496), tex = toTex(c);
  function draw(slots, fade) {
    const gr = g.createLinearGradient(0, 0, 320, 496); gr.addColorStop(0, '#e7f0f7'); gr.addColorStop(0.5, '#f7fbfd'); gr.addColorStop(1, '#d5e4ee');
    g.fillStyle = gr; g.fillRect(0, 0, 320, 496);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(110, 0); g.lineTo(0, 150); g.lineTo(0, 80); g.fill();
    for (let i = 0; i < 6; i++) {
      const x = 16 + (i % 2) * 150, y = 14 + Math.floor(i / 2) * 158, w = 138, h = 146, s = slots[i];
      if (s < 0) { g.setLineDash([8, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(120,140,160,.4)'; rr(g, x, y, w, h, 18); g.stroke(); g.setLineDash([]); continue; }
      g.globalAlpha = fade[i]; const t = topics[s];
      g.fillStyle = t.color; rr(g, x, y, w, h, 18); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '62px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillStyle = '#222'; g.fillText(t.emoji, x + w / 2, y + 60);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(x + w / 2 - 9, y + 104); g.lineTo(x + w / 2 + 13, y + 118); g.lineTo(x + w / 2 - 9, y + 132); g.fill();
      g.globalAlpha = 1;
    }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

/** Màn hình TV tự phát tiếp (320x180). Vẽ lại khi trạng thái đổi. */
export function createTvScreen() {
  const [c, g] = cvs(320, 180), tex = toTex(c);
  /** st = { clip: 0..3, progress: 0..1, count: 0 (không đếm) hoặc 3..1, countK: 0..1, stopped: bool, slide: 0..1 (chuyển clip) , prev: clip trước } */
  function draw(st, T) {
    g.fillStyle = '#12151d'; g.fillRect(0, 0, 320, 180);
    const clipAt = (i, dx) => { g.save(); g.translate(dx, 0); drawVideoCard(g, 90, 6, 140, 152, FEED[i % 4], i + 2); g.restore(); };
    if (st.slide < 1) { clipAt(st.prev, 0); g.save(); g.globalAlpha = st.slide; clipAt(st.clip, 0); g.restore(); } else clipAt(st.clip, 0); // chuyển clip bằng cách hiện dần (êm, không giật)
    g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, 20, 166, 280, 6, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, 20, 166, Math.max(6, 280 * st.progress), 6, 3); g.fill();
    if (st.count > 0) {
      g.fillStyle = 'rgba(20,24,34,.62)'; g.fillRect(0, 0, 320, 160);
      g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(160, 74, 36, 0, 6.3); g.stroke();
      g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(160, 74, 36, -Math.PI / 2, -Math.PI / 2 + 6.2832 * st.countK); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(44, 800); g.fillText(String(st.count), 160, 76);
      g.font = FONT(17, 600); g.fillText(T.next, 160, 130);
    } else if (st.stopped) {
      g.fillStyle = 'rgba(20,24,34,.62)'; g.fillRect(0, 0, 320, 160);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(22, 700); g.fillText(T.stopped, 160, 78);
    }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

/** Trang sách mở: trang trái có vài dòng, trang phải có chữ "Hết" nhỏ ở cuối. */
export function bookTexture(endText) {
  const [c, g] = cvs(256, 160);
  g.fillStyle = '#f7efdc'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#e8dcc0'; g.fillRect(126, 0, 4, 160);
  g.fillStyle = 'rgba(80,60,40,.45)';
  for (let i = 0; i < 8; i++) { g.fillRect(12, 18 + i * 16, 100, 3); }
  for (let i = 0; i < 4; i++) { g.fillRect(142, 18 + i * 16, 100, 3); }
  g.fillStyle = '#7a4d2a'; g.font = FONT(22, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(endText, 192, 118);
  return toTex(c);
}

/** Chấm huy hiệu thông báo trên chuông. */
export function badgeTexture(n) {
  const [c, g] = cvs(64, 64); g.fillStyle = '#d9776f'; g.beginPath(); g.arc(32, 32, 28, 0, 6.3); g.fill();
  g.fillStyle = '#fff'; g.font = FONT(36, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 32, 35);
  return toTex(c);
}
