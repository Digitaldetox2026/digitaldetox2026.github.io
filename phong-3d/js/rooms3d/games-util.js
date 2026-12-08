// Đồ dùng chung cho phòng Trò chơi: hẹn giờ theo khung hình, ease, ghép hình khối, vẽ thẻ/biểu tượng bằng canvas, chuông bấm.
// Chỉ dùng hình khối và hình vẽ trong máy (không tải gì thêm).
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { hopBo } from '../real/vatlieu.js';

export const ease = (k) => { const x = Math.min(1, Math.max(0, k)); return 1 - Math.pow(1 - x, 3); };
/** ?fast: mọi thời gian chạy nhanh hơn để kiểm thử. */
export const SPEED = location.search.includes('fast') ? 6 : 1;

/** Hẹn việc theo thời gian trò chơi (không dùng setTimeout, để thoát phòng là huỷ sạch). update(dt) gọi mỗi khung hình. */
export function createSeq() {
  let list = [], now = 0;
  return {
    later(sec, fn) { list.push({ at: now + sec / SPEED, fn }); },
    clear() { list = []; },
    update(dt) {
      now += dt;
      if (!list.length) return;
      const due = list.filter((x) => x.at <= now);
      if (!due.length) return;
      list = list.filter((x) => x.at > now);
      due.sort((a, b) => a.at - b.at).forEach((x) => x.fn());
    },
  };
}

/** Ghép nhiều hình thành một (đỡ lệnh vẽ). parts: [{ geo, pos:[x,y,z], rot:[x,y,z], color }]. color có thì tô màu theo đỉnh. */
export function bake(parts) {
  const geos = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();   // cùng dạng không chỉ mục để ghép được với nhau
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.pos || [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot || [0, 0, 0]))),
      new THREE.Vector3(...(p.scale || [1, 1, 1])));
    g.applyMatrix4(m);
    if (p.color !== undefined) {
      const c = new THREE.Color(p.color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    return g;
  });
  const out = mergeGeometries(geos, false);
  if (!out) console.error('games bake: ghép hình lỗi', geos.length, geos.map((g) => Object.keys(g.attributes).join('+')).join(' | '));
  return out;
}

/** Vẽ một thẻ chữ nhật bo góc lên canvas rồi để hàm draw(g, w, h) vẽ nội dung. Trả về CanvasTexture. */
export function cardTexture(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const FONT = '"Be Vietnam Pro", system-ui, sans-serif';

/** Nền thẻ: giấy kem, viền màu. */
export function paper(g, w, h, border, fill = '#fff8ea') {
  g.fillStyle = fill; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill();
  g.lineWidth = 12; g.strokeStyle = border; g.stroke();
}

/** Biểu tượng vẽ bằng nét (không phụ thuộc phông chữ): 'ok' dấu tích, 'stop' dấu gạch chéo, 'leaf' lá, 'cloud' đám mây. */
export function drawSymbol(g, kind, cx, cy, s, color) {
  g.save(); g.translate(cx, cy); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = s * 0.16;
  if (kind === 'ok') { g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(-s * 0.12, s * 0.38); g.lineTo(s * 0.52, -s * 0.38); g.stroke(); }
  else if (kind === 'stop') { g.beginPath(); g.moveTo(-s * 0.42, -s * 0.42); g.lineTo(s * 0.42, s * 0.42); g.moveTo(s * 0.42, -s * 0.42); g.lineTo(-s * 0.42, s * 0.42); g.stroke(); }
  else if (kind === 'leaf') {
    g.beginPath(); g.moveTo(-s * 0.5, s * 0.45); g.quadraticCurveTo(-s * 0.55, -s * 0.5, s * 0.5, -s * 0.5); g.quadraticCurveTo(s * 0.55, s * 0.5, -s * 0.5, s * 0.45); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(-s * 0.5, s * 0.45); g.lineTo(s * 0.2, -s * 0.2); g.stroke();
  } else if (kind === 'cloud') {
    g.beginPath(); g.arc(-s * 0.28, s * 0.08, s * 0.26, Math.PI * 0.5, Math.PI * 1.5); g.arc(-s * 0.02, -s * 0.2, s * 0.3, Math.PI, Math.PI * 2); g.arc(s * 0.3, s * 0.06, s * 0.27, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); g.fill();
  }
  g.restore();
}

/** Chuông bấm kiểu quầy lễ tân: đế gỗ + nắp tròn đồng. Trả về nhóm; group.userData.press() cho nảy xuống một chút. */
export function makeBell(woodMat, brassMat) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 20), woodMat); base.position.y = 0.025; g.add(base);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brassMat); dome.position.y = 0.05; g.add(dome);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), brassMat); knob.position.y = 0.22; g.add(knob);
  g.userData.press = 0; g.scale.setScalar(1.3);
  return g;
}

export { hopBo };

/** Bảng tên nhỏ gắn tường; có bản "đã chơi" (viền xanh, dấu tích). */
export function plaque(textPlane, text, color, w = 2.2) {
  const size = Math.min(62, Math.floor(480 / (Math.max(1, text.length) * 0.58)));
  const a = textPlane([{ text, size, y: 70 }], color, 560, 140, w);
  const b = textPlane([{ text: text + '  ✓', size: Math.min(size, 56), y: 70 }], '#3f9456', 560, 140, w);
  b.visible = false;
  const g = new THREE.Group(); g.add(a, b);
  g.userData.setDone = (on) => { a.visible = !on; b.visible = on; };
  return g;
}

/** Nhãn nhỏ trên chuông bấm: nhiều chữ thay nhau (map đổi theo trạng thái). */
export function bellLabels(texts, color = '#8a5a33') {
  const mk = (txt) => cardTexture(420, 130, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill();
    g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#3a2a20'; g.font = `700 56px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3);
  });
  const maps = Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, mk(v)]));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.31), new THREE.MeshBasicMaterial({ map: Object.values(maps)[0], transparent: true, toneMapped: false }));
  m.userData.set = (k) => { m.material.map = maps[k]; m.material.needsUpdate = true; };
  return m;
}
