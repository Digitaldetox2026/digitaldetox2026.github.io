// Hũ bi thủy tinh của phòng Thói quen. Mỗi viên bi = một việc nhỏ đã làm ngoài đời. Vật lý giả đơn giản:
// chỉ viên bi mới thả chuyển động (rơi, nảy nhẹ, nằm yên), các viên cũ đứng yên. Tối đa MAX viên, vẽ bằng InstancedMesh.
// Toạ độ trong file này là toạ độ cục bộ của hũ (gốc ở giữa đáy hũ), đơn vị mét.
import * as THREE from 'three';
import { getAudio, noiseBuffer } from '../audio.js';

const R_IN = 0.088, H = 0.23, BR = 0.0165, FLOOR = 0.012;    // bán kính trong, chiều cao hũ, bán kính bi, độ dày đáy
const G = 7, REST = 0.38, STEP = 1 / 120;
export const MARBLE_COLORS = [0xf5a3a3, 0xf7d28a, 0xa8d8b5, 0x9cc6ee, 0xc9b3ea, 0xf3b4d4, 0x8fd5d0, 0xffffff];

/** Tiếng "cạch" nhỏ của viên bi chạm thủy tinh (tự tổng hợp, rất ngắn, nhẹ). strength 0..1. */
function click(strength) {
  const a = getAudio(); if (!a) return;
  const { ctx, master } = a, t = ctx.currentTime, f = 1900 + Math.random() * 900;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.06);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 + 0.1 * strength, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
  const nb = noiseBuffer();
  if (nb) {
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g2 = ctx.createGain();
    s.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 2;
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.03 * strength + 0.01, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.connect(bp); bp.connect(g2); g2.connect(master); s.start(t, Math.random()); s.stop(t + 0.05);
  }
}

/** max = số bi tối đa. Trả về { group, hit (vật để chạm), drop(colorIdx, {silent}), restore(list), count, update(dt) }. */
export function buildJar(max = 60) {
  const group = new THREE.Group();
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xdff0f5, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R_IN + 0.004, R_IN + 0.004, H, 28, 1, true), glassM); body.position.y = FLOOR + H / 2; body.renderOrder = 3; group.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R_IN + 0.006, R_IN + 0.008, FLOOR, 28), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ea, roughness: 0.1, transparent: true, opacity: 0.55 })); base.position.y = FLOOR / 2; group.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R_IN + 0.005, 0.0045, 6, 28).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe9f6f8, roughness: 0.08, transparent: true, opacity: 0.5 })); rim.position.y = FLOOR + H; group.add(rim);
  // nắp gỗ đặt cạnh hũ (để thấy hũ mở)
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R_IN + 0.012, R_IN + 0.012, 0.026, 24), new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.7 })); lid.position.set(0.23, 0.013, 0.06); group.add(lid);

  const outerM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.03 });
  const coreM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.18 });
  const sph = new THREE.SphereGeometry(BR, 14, 10), core = new THREE.SphereGeometry(BR * 0.5, 8, 6).scale(1, 0.8, 1.3);
  const outer = new THREE.InstancedMesh(sph, outerM, max), inner = new THREE.InstancedMesh(core, coreM, max);
  outer.count = inner.count = 0; outer.renderOrder = 2; outer.frustumCulled = inner.frustumCulled = false;
  group.add(inner, outer);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(R_IN + 0.04, R_IN + 0.04, H + 0.08, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = H / 2; group.add(hit);

  const pos = [], rot = [];            // vị trí cục bộ và hướng xoay của từng viên
  const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  let live = null, acc = 0, hits = 0;  // viên đang rơi: { i, x,y,z, vx,vy,vz, calm, steps, silent }
  const limit = R_IN - BR - 0.002;

  function writeMatrix(i) {
    q.setFromAxisAngle(new THREE.Vector3(0.3, 1, 0.2).normalize(), rot[i]);
    m4.compose(new THREE.Vector3(pos[i].x, pos[i].y, pos[i].z), q, one);
    outer.setMatrixAt(i, m4); inner.setMatrixAt(i, m4);
    outer.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true;
  }
  function setColor(i, idx) {
    col.setHex(MARBLE_COLORS[idx % MARBLE_COLORS.length]); outer.setColorAt(i, col);
    col.multiplyScalar(0.7).lerp(new THREE.Color(0xffffff), 0.15); inner.setColorAt(i, col);
    outer.instanceColor.needsUpdate = inner.instanceColor.needsUpdate = true;
  }

  /** Một bước vật lý cho viên đang rơi; trả về true khi đã nằm yên. */
  function step(b, dt) {
    b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.steps++;
    let touched = false, impact = 0;
    if (b.y < FLOOR + BR) { impact = Math.max(impact, -b.vy); b.y = FLOOR + BR; b.vy = -b.vy * REST; b.vx *= 0.9; b.vz *= 0.9; touched = true; if (Math.abs(b.vy) < 0.12) b.vy = 0; }
    const d = Math.hypot(b.x, b.z);
    if (d > limit && b.y < FLOOR + H) {
      const nx = b.x / d, nz = b.z / d, vr = b.vx * nx + b.vz * nz;
      b.x = nx * limit; b.z = nz * limit; if (vr > 0) { b.vx -= (1 + REST) * vr * nx; b.vz -= (1 + REST) * vr * nz; impact = Math.max(impact, vr); }
      touched = true;
    }
    for (let k = 0; k < pos.length; k++) {
      if (k === b.i) continue;
      const p = pos[k], dx = b.x - p.x, dy = b.y - p.y, dz = b.z - p.z, dd = dx * dx + dy * dy + dz * dz, min = 2 * BR;
      if (dd >= min * min || dd < 1e-10) continue;
      const dist = Math.sqrt(dd), nx = dx / dist, ny = dy / dist, nz = dz / dist, pen = min - dist;
      b.x += nx * pen; b.y += ny * pen; b.z += nz * pen;
      const vn = b.vx * nx + b.vy * ny + b.vz * nz;
      if (vn < 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; b.vz -= (1 + REST) * vn * nz; impact = Math.max(impact, -vn); }
      b.vx *= 0.985; b.vz *= 0.985; touched = true;
    }
    b.vx *= 0.9985; b.vy *= 0.9995; b.vz *= 0.9985;
    if (impact > 0.35 && !b.silent && hits < 4) { hits++; click(Math.min(1, impact / 1.6)); }
    const sp = Math.hypot(b.vx, b.vy, b.vz);
    b.calm = touched && sp < 0.06 ? b.calm + 1 : 0;
    return b.calm > 14 || b.steps > 900;
  }

  function spawn(colorIdx, silent, seed) {
    if (pos.length >= max) return false;
    const i = pos.length, a = (seed * 2.399963) % (Math.PI * 2), r = ((seed * 0.6180339) % 1) * 0.045;
    pos.push({ x: Math.cos(a) * r, y: FLOOR + H + 0.09, z: Math.sin(a) * r }); rot.push(seed * 1.7);
    setColor(i, colorIdx); outer.count = inner.count = pos.length;
    live = { i, x: pos[i].x, y: pos[i].y, z: pos[i].z, vx: Math.cos(a + 2) * 0.05, vy: -0.4, vz: Math.sin(a + 2) * 0.05, calm: 0, steps: 0, silent };
    hits = 0; writeMatrix(i);
    return true;
  }
  function settleNow() {            // chạy hết quá trình rơi ngay (khi nạp lại từ bộ nhớ), không âm thanh
    for (let n = 0; live && n < 1200; n++) if (step(live, STEP)) { Object.assign(pos[live.i], { x: live.x, y: live.y, z: live.z }); live = null; }
    if (live) { Object.assign(pos[live.i], { x: live.x, y: live.y, z: live.z }); live = null; }
  }

  return {
    group, hit,
    get count() { return pos.length; },
    /** Thả một viên bi. silent = không phát tiếng (nạp lại). Trả về false nếu hũ đã đầy. */
    drop(colorIdx = 0, { silent = false } = {}) {
      if (live) settleNow();
      if (!spawn(colorIdx, silent, pos.length + 1)) return false;
      if (silent) { settleNow(); writeMatrix(pos.length - 1); }
      return true;
    },
    /** Nạp lại danh sách màu đã lưu, bi nằm sẵn trong hũ. */
    restore(colors) {
      for (const c of colors.slice(0, max)) { spawn(c, true, pos.length + 1); settleNow(); writeMatrix(pos.length - 1); }
    },
    update(dt) {
      if (!live) return;
      acc = Math.min(acc + dt, 0.1);
      while (acc >= STEP && live) {
        acc -= STEP;
        const done = step(live, STEP);
        Object.assign(pos[live.i], { x: live.x, y: live.y, z: live.z }); rot[live.i] += live.vx * 3;
        if (done) live = null;
      }
      const i = pos.length - 1; if (i >= 0) writeMatrix(live ? live.i : i);
    },
  };
}
