// Vỏ gian triển lãm của phòng Hiểu cơ chế: sàn gỗ, tường vữa có chân tường gỗ, trần, đèn rọi ấm, bục trưng bày, biển tên hiện vật.
// Cộng thêm hai tiện ích nhỏ: tween (chuyển động có ease) và faceTo (quay mặt vật về một điểm).
import * as THREE from 'three';
import { vatLieu, vatLieuVua, hopBo, bongMem } from '../real/vatlieu.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { label, mat as newMat } from './parts.js';

export const HALF = 8;
/** Vật liệu trơn dùng chung (cùng màu + độ nhám thì dùng lại một vật liệu: giúp gộp khối, đỡ lệnh vẽ). */
const matMemo = new Map();
export const mat = (c, r = 0.85) => { const k = c + '|' + r; if (!matMemo.has(k)) matMemo.set(k, newMat(c, r)); return matMemo.get(k); };

/**
 * Gộp các khối ĐỨNG YÊN (cùng vật liệu) dưới root thành ít mesh hơn cho nhẹ máy. Khối nào cử động/đổi hiện/ẩn thì gắn userData.keep = true
 * (hoặc nằm trong nhóm có keep) để giữ nguyên. Gọi sau khi dựng xong và đặt xong scale/vị trí.
 */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), gone = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (p.userData.keep || !p.visible) return;
    let g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if (g.index) g = g.toNonIndexed();   // gộp lẫn hình có/không chỉ số (RoundedBox) thì lỗi: đưa hết về không chỉ số
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    const key = Object.keys(g.attributes).sort().join(',');
    const bk = o.material.uuid + '|' + key;   // chỉ gộp hình cùng vật liệu VÀ cùng loại thuộc tính
    if (!buckets.has(bk)) buckets.set(bk, { m: o.material, list: [] });
    buckets.get(bk).list.push(g); gone.push(o);
  });
  for (const o of gone) o.parent.remove(o);
  for (const { m, list } of buckets.values()) {
    const merged = list.length > 1 ? mergeGeometries(list) : list[0];
    if (merged) root.add(new THREE.Mesh(merged, m));
    else for (const g of list) root.add(new THREE.Mesh(g, m));   // gộp không được thì vẫn giữ đủ từng khối, không mất hình
  }
}
export const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
export const easeIO = (k) => { const x = Math.min(1, Math.max(0, k)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;

/** Danh sách chuyển động: run(giây, fn(k 0..1)) trả về lời hứa xong; update(dt) gọi mỗi khung; clear() đưa mọi chuyển động về đích rồi dừng. */
export function makeTweens() {
  const list = [];
  return {
    run(dur, fn, e = easeIO) { return new Promise((res) => list.push({ t: 0, dur, fn, e, res })); },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i]; a.t += dt; const k = Math.min(1, a.t / a.dur);
        a.fn(a.e(k));
        if (k >= 1) { list.splice(i, 1); a.res(); }
      }
    },
    clear() { for (const a of list.splice(0)) { a.fn(a.e(1)); a.res(); } },
    get busy() { return list.length > 0; },
  };
}

/** Quay vật (mặt trước ở +z) nhìn về điểm to = { x, z } (toạ độ trong phòng). */
export const faceTo = (g, to) => { g.rotation.y = Math.atan2(to.x - g.position.x, to.z - g.position.z); return g; };

/** Sàn, tường, trần của gian triển lãm. Ẩn bục/khối mặc định của vỏ phòng chung. */
export function buildShell(built) {
  const group = new THREE.Group(); built.group.add(group);
  for (const k of ['shape', 'pedestal', 'rug']) built.parts[k].visible = false;
  const pi = built.obstacles.indexOf(built.parts.pedObstacle); if (pi >= 0) built.obstacles.splice(pi, 1);
  for (const p of built.parts.plants) p.group.visible = false;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 15.8).rotateX(-Math.PI / 2), vatLieu('go', [3.5, 3.5], { color: 0xffffff, emissive: 0x5a4028 }));
  floor.position.y = 0.012; group.add(floor);

  const plaster = vatLieuVua('#f2e6d2', { lap: [5, 1.5], emissive: 0.3 });
  const dark = vatLieu('goToi', [6, 1], { color: 0xd2b088, emissive: 0x3a2a1a });
  const trim = vatLieu('goToi', [6, 1], { color: 0xb08a60, emissive: 0x2a1c10 });
  /** một đoạn tường: rộng len, đặt ở (x, z), quay rot (mặt nhìn vào phòng) */
  const wall = (len, x, z, rot, withTop = true) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; group.add(g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, withTop ? 4.1 : 3.0), plaster); p.position.y = withTop ? 2.05 : 1.5; g.add(p);
    const wsc = new THREE.Mesh(hopBo(len, 1.0, 0.05, 0.01), dark); wsc.position.set(0, 0.5, 0.03); g.add(wsc);
    const rail = new THREE.Mesh(hopBo(len, 0.07, 0.09, 0.02), trim); rail.position.set(0, 1.04, 0.05); g.add(rail);
    return g;
  };
  wall(15.9, 0, -HALF + 0.012, 0);                 // sau (nhìn về +z)
  wall(15.9, -HALF + 0.012, 0, Math.PI / 2);       // trái
  wall(15.9, HALF - 0.012, 0, -Math.PI / 2);       // phải
  const seg = (15.9 - 3.2) / 2;                    // trước: chừa lối ra rộng 3,2
  wall(seg, -(1.6 + seg / 2), HALF - 0.04, Math.PI, false);
  wall(seg, 1.6 + seg / 2, HALF - 0.04, Math.PI, false);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(Math.PI / 2), vatLieuVua('#f5ecdc', { lap: [4, 4], emissive: 0.35 }));
  ceil.position.y = 4.12; group.add(ceil);
  for (const x of [-5, 0, 5]) { const b = new THREE.Mesh(hopBo(0.26, 0.2, 15.8, 0.03), trim); b.position.set(x, 3.97, 0); group.add(b); }

  // cửa sổ của vỏ phòng chung (B) nằm ở x = ±8, sau mặt tường vữa ±7,988 nên chỉ thấy khung: đẩy vào trong một chút để thấy cảnh
  for (const w of built.parts.windows) w.position.x = Math.sign(w.position.x) * (HALF - 0.035);

  // bảng tên phòng nhỏ lại, đặt giữa tường sau
  for (const o of [built.parts.sign]) o.visible = true;
  built.parts.sign.visible = true; built.parts.sign.scale.setScalar(0.42); built.parts.sign.position.y = 3.35;

  mergeStatic(group);
  return { floor, group };
}

let shadowMat = null;
/** Bóng mềm dưới chân vật; mọi bóng dùng chung một vật liệu (gộp được). */
export function shadow(w, d, o = 0.4) {
  if (!shadowMat) shadowMat = bongMem(1, 1, o).material;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shadowMat); m.position.y = 0.012; m.renderOrder = 1; return m;
}

/** Bục trưng bày bo cạnh, mặt đá kem, chân gỗ; có bóng mềm. Trả về group đặt tại (x, z), mặt trước ở +z, đỉnh bục ở y = h. */
export function plinth(group, x, z, w, d, h = 0.4, lookAt = { x: 0, z: -1 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); faceTo(g, lookAt); group.add(g);
  const base = new THREE.Mesh(hopBo(w + 0.12, 0.08, d + 0.12, 0.02), vatLieu('goToi', [1, 1], { color: 0x8a6a4a })); base.position.y = 0.04; g.add(base);
  const body = new THREE.Mesh(hopBo(w, h - 0.08, d, 0.04), vatLieuVua('#efe2cb', { lap: [1, 1], emissive: 0.25 })); body.position.y = 0.08 + (h - 0.08) / 2; g.add(body);
  g.add(shadow(w + 1.1, d + 1.1));
  return g;
}

/** Biển tên gắn ở mặt trước bục. */
export function nameplate(g, text, w, d, h) {
  const l = label(text, Math.min(w * 0.82, 1.5), '#8a5a33');
  l.position.set(0, h * 0.5, d / 2 + 0.035); g.add(l);
  return l;
}

/** Đèn rọi ấm trên trần: quầng sáng mềm trên sàn + chùm sáng rất nhạt + đĩa đèn (không nhấp nháy). Các đèn dùng chung vật liệu nên gộp được. */
let spotMats = null;
export function spotlight(group, x, z, color = 0xffdca0, radius = 1.7) {
  if (!spotMats) {
    spotMats = {
      pool: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      cone: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }),
    };
  }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(radius, 28).rotateX(-Math.PI / 2), spotMats.pool); pool.position.set(x, 0.026, z); group.add(pool);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, radius * 0.9, 3.7, 20, 1, true), spotMats.cone); cone.position.set(x, 2.15, z); group.add(cone);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16).rotateX(Math.PI / 2), spotMats.lamp); lamp.position.set(x, 4.1, z); group.add(lamp);
  return { pool, cone, lamp };
}
