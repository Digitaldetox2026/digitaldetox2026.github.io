// Bục cây "Trước - Sau" của phòng Nhận thức: mỗi mục có hai cây nhỏ, cây trái = lần trước, cây phải = hôm nay (của chính bạn).
// Cây cao hơn = lần đó bạn chấm mục đó cao hơn. Không tô màu tốt/xấu: hai màu chỉ để phân biệt hai lần. Mọc lên dần khi hiện.
import * as THREE from 'three';
import { mat, label, go } from './parts.js';
import { hopBo } from '../real/vatlieu.js';
import { SEAT_P, SEAT_R } from './talk-props.js';

const PREV = { trunk: 0x7a5a42, leaf: 0x8fb0c8 }, CUR = { trunk: 0x7a5a42, leaf: 0xe3b25c };
const ease = (k) => { const x = Math.min(1, Math.max(0, k)); return 1 - Math.pow(1 - x, 3); };
const heightOf = (v) => 0.18 + (Math.min(5, Math.max(1, v)) - 1) * 0.17;   // điểm 1-5 -> 0,18 - 0,86 m

/** Bục đặt ở phía trái tầm nhìn của người ngồi ghế (không chắn đường nhìn sang Reset, không chắn biển chỉ đường). */
function spot(narrow) {
  const dx = SEAT_R.x - SEAT_P.x, dz = SEAT_R.z - SEAT_P.z, l = Math.hypot(dx, dz), a = [dx / l, dz / l], left = [a[1], -a[0]];
  const f = narrow ? 3.9 : 3.1, u = narrow ? 1.4 : 2.7;   // màn dọc (điện thoại) nhìn hẹp: dời vào gần đường nhìn hơn
  return { x: SEAT_P.x + a[0] * f + left[0] * u, z: SEAT_P.z + a[1] * f + left[1] * u };
}

export function createCompare({ group }) {
  let at = spot(false), narrow = false;
  let root = null, trees = [], t = 0;

  function makeTree(h, col) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1, 8).translate(0, 0.5, 0), mat(col.trunk, 0.9));
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat(col.leaf, 0.85, { emissive: col.leaf, emissiveIntensity: 0.12 }));
    g.add(trunk, leaf);
    return { g, trunk, leaf, h };
  }

  function build(bars, names) {
    const g = new THREE.Group(); g.position.set(at.x, 0, at.z); g.scale.setScalar(narrow ? 0.6 : 0.72);
    g.rotation.y = Math.atan2(SEAT_P.x - at.x, SEAT_P.z - at.z);   // mặt trước (+z) quay về người ngồi
    const w = 0.95 * bars.length + 0.4;
    const base = new THREE.Mesh(hopBo(w, 0.12, 1.1, 0.04), go(0xc89a6a, [2, 1])); base.position.y = 0.06; g.add(base);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.03, 0.94), mat(0x6b4a33, 1)); soil.position.y = 0.13; g.add(soil);
    const list = [];
    bars.forEach((b, i) => {
      const cx = (i - (bars.length - 1) / 2) * 0.95;
      [[b.prev, PREV, -0.22], [b.cur, CUR, 0.22]].forEach(([v, col, dx], k) => {
        const tr = makeTree(heightOf(v), col); tr.g.position.set(cx + dx, 0.14, -0.05); tr.delay = i * 0.3 + k * 0.15; tr.k = 0; g.add(tr.g); list.push(tr);
        apply(tr, 0.001);
      });
      const lb = label(b.label, 0.82, '#8a5a33'); lb.position.set(cx, 0.14, 0.6); g.add(lb);
    });
    // chú thích hai màu: một chấm màu + tên lần
    [[names.prev, PREV, -0.55], [names.cur, CUR, 0.55]].forEach(([txt, col, dx]) => {
      const lb = label(txt, 0.8, '#' + col.leaf.toString(16).padStart(6, '0')); lb.position.set(dx, 1.15, 0); g.add(lb);
    });
    group.add(g);
    return { g, list };
  }

  function apply(tr, k) {
    const h = Math.max(0.001, tr.h * k);
    tr.trunk.scale.y = h; tr.leaf.position.y = h + 0.08; tr.leaf.scale.setScalar(0.4 + 0.6 * k);
  }

  return {
    /** bars: [{ key, label, prev, cur }], names: { prev, cur } */
    show(bars, names) {
      this.hide();
      if (!bars.length) return;
      narrow = window.innerWidth < window.innerHeight; at = spot(narrow);
      const b = build(bars, names); root = b.g; trees = b.list; t = 0;
    },
    hide() {
      if (root) { group.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); root = null; }
      trees = [];
    },
    get visible() { return !!root; },
    update(dt) {
      if (!root) return;
      t += dt;
      for (const tr of trees) {
        if (tr.k >= 1) continue;
        tr.k = Math.min(1, ease((t - tr.delay) / 1.4)); apply(tr, tr.k);
      }
    },
  };
}
