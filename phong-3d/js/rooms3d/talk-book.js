// Cuốn cẩm nang của nhóm đặt trên bục đọc trong phòng Nhận thức. Chạm sách: Reset nói một câu, chạm lần nữa thì mở PDF ở tab mới
// (mở ở lần chạm thứ hai để trình duyệt không chặn cửa sổ và người chơi kịp đọc lời Reset). Chữ ở data/rooms.json, mục "book" của phòng.
import * as THREE from 'three';
import { mat, label, proxy, go } from './parts.js';
import { hopBo, bongMem } from '../real/vatlieu.js';

export const BOOK_POS = { x: 0.9, z: 1.2 };   // giữa-phải, ngay tầm nhìn khi vào phòng (cả màn hình dọc điện thoại); không chắn đường tới ghế bành, cách thảm và biển chỉ đường

/** Đường tới file trong web D-RESET: bản công khai ../web/, chạy trên máy thì web ở cổng 5177. */
export function webUrl(rel) {
  const h = location.hostname;
  return h === 'localhost' || h === '127.0.0.1' ? `${location.protocol}//${h}:5177/${rel}` : `../web/${rel}`;
}

/** Mặt bìa vẽ trong máy (không tải ảnh ngoài): nền xanh đêm, tiêu đề, vòng cầu "AI". */
function coverTexture(b) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 448; const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 448); bg.addColorStop(0, '#16224a'); bg.addColorStop(1, '#0c1432');
  g.fillStyle = bg; g.fillRect(0, 0, 320, 448);
  g.fillStyle = '#eef3fb'; g.fillRect(0, 50, 320, 150);
  g.fillStyle = '#16224a'; g.textAlign = 'left'; g.font = '700 25px sans-serif';
  b.titleLines.forEach((t, i) => g.fillText(t, 22, 92 + i * 30));
  g.fillRect(22, 150, 130, 4); g.font = '13px sans-serif'; g.fillStyle = '#34406a'; g.fillText(b.subtitle, 22, 178);
  const gl = g.createRadialGradient(160, 320, 10, 160, 320, 95); gl.addColorStop(0, '#9fe8ff'); gl.addColorStop(0.35, '#2c7fb8'); gl.addColorStop(1, 'rgba(12,20,50,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(160, 320, 95, 0, 6.3); g.fill();
  g.fillStyle = '#dff6ff'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.fillText('AI', 160, 331);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** on: không cần. Trả về { update(t) }. */
export function buildBook({ built, ctx, book }) {
  const group = built.group, c = built.center, P = BOOK_POS;
  const root = new THREE.Group(); root.position.set(P.x, 0, P.z);
  root.rotation.y = Math.atan2(-P.x, 4 - P.z); root.scale.setScalar(1.15);   // quay mặt về phía lối vào
  group.add(root);
  root.add(bongMem(1.5, 1.5, 0.45));
  const wood = go(0xd2a878, [1, 1]);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.95, 12), wood); stem.position.y = 0.48; root.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.06, 20), wood); foot.position.y = 0.03; root.add(foot);
  const slab = new THREE.Mesh(hopBo(0.72, 0.05, 0.5, 0.015), wood); slab.position.set(0, 1.0, 0); slab.rotation.x = -0.4; root.add(slab);
  const lip = new THREE.Mesh(hopBo(0.72, 0.05, 0.06, 0.012), wood); lip.position.set(0, 0.93, 0.2); lip.rotation.x = -0.4; root.add(lip);

  const cover = new THREE.MeshStandardMaterial({ map: coverTexture(book), roughness: 0.6, emissive: 0x4a5a99, emissiveIntensity: 0 });
  const side = mat(0xf3ead8, 0.9), spine = mat(0x16224a, 0.7);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.07), [side, spine, side, side, cover, spine]); // +x,-x,+y,-y,+z(bìa trước),-z
  const holder = new THREE.Group(); holder.position.set(0, 1.4, -0.02); holder.rotation.x = -0.4; holder.add(mesh); root.add(holder);
  const tag = label(book.label, 1.25, '#16224a'); tag.position.set(0, 1.98, 0); root.add(tag);
  root.add(proxy(0.55, 1.35));

  built.obstacles.push({ x: c.x + P.x, z: c.z + P.z, r: 0.5 });
  let armed = 0;   // giây còn lại mà lần chạm thứ hai sẽ mở sách
  const entry = ctx.picker.register({ object: root, reach: 30, haloAt: [0, 1.4, 0.1], haloSize: 1.6, haloColor: 0xfde68a, onTap: () => {
    if (armed > 0) {
      armed = 0; ctx.mascot.play('nod');
      const w = window.open(webUrl(book.pdf), '_blank');
      if (!w) ctx.say(book.blocked, 6000);
    } else {
      armed = 20; ctx.mascot.play('point'); ctx.say(book.say, 9000);
    }
  } });
  return {
    update(t, dt) {
      if (armed > 0) armed -= dt;
      tag.position.y = 1.98 + Math.sin(t * 1.6) * 0.04;
      cover.emissiveIntensity = armed > 0 ? 0.12 + Math.sin(t * 4) * 0.04 : 0;
      if (entry.sprite) entry.sprite.material.opacity = armed > 0 ? 0.8 : 0.5;
    },
  };
}
