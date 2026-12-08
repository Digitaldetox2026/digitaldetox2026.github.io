// Đồ vật nhỏ của phòng Thói quen (mỗi hàm trả về một nhóm, gốc ở giữa đáy, "mặt trước" hướng +z về phía người chơi):
// 5 đồ đại diện việc nhỏ (giày, sách, thảm + tạ, bình tưới, cốc cọ + bảng màu), đồng hồ cát, điện thoại, sổ, cốc.
// Hình khối bo cạnh, kích thước theo mét. Không có file ngoài.
import * as THREE from 'three';
import { hopBo } from '../real/vatlieu.js';

const std = (c, r = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
export function box(w, h, d, m, x, y, z, parent, bo = 0.008) {
  const o = new THREE.Mesh(hopBo(w, h, d, bo, 2), m); o.position.set(x, y, z); parent.add(o); return o;
}
const cyl = (rt, rb, h, m, x, y, z, parent, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); parent.add(o); return o; };

export function buildShoes() {
  const g = new THREE.Group(), sole = std(0xf4efe6, 0.8), up = std(0xe0705a, 0.85), acc = std(0x3f9a97, 0.8), lace = std(0xfaf7f0, 0.9);
  [[-0.07, 0.12], [0.07, -0.08]].forEach(([x, rot], k) => {
    const s = new THREE.Group(); s.position.x = x; s.rotation.y = rot; g.add(s);
    box(0.1, 0.03, 0.3, sole, 0, 0.015, 0, s, 0.012);
    box(0.092, 0.06, 0.19, up, 0, 0.06, 0.04, s, 0.022);              // thân giày
    box(0.088, 0.07, 0.09, up, 0, 0.075, -0.1, s, 0.03);              // gót
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 10), up); toe.scale.set(1, 0.75, 1.3); toe.position.set(0, 0.05, 0.13); s.add(toe);
    box(0.094, 0.012, 0.07, lace, 0, 0.093, 0.02, s, 0.005);          // lưỡi gà + dây
    for (let i = 0; i < 3; i++) box(0.07, 0.006, 0.008, lace, 0, 0.1, -0.005 + i * 0.027, s, 0.003);
    box(0.004, 0.025, 0.12, acc, 0.047, 0.055, 0.02, s, 0.002); box(0.004, 0.025, 0.12, acc, -0.047, 0.055, 0.02, s, 0.002);
    box(0.092, 0.016, 0.03, acc, 0, 0.125, -0.115, s, 0.006);        // viền cổ giày
  });
  return g;
}

export function buildBooks() {
  const g = new THREE.Group(), pages = std(0xf6efde, 0.95);
  [[0xc9684f, 0.0, 0.2], [0x3f7f9a, 0.045, -0.12], [0xd9b04e, 0.09, 0.08]].forEach(([c, y, rot], i) => {
    const b = new THREE.Group(), cover = std(c, 0.8); b.position.set(0, y, 0); b.rotation.y = rot; g.add(b);
    box(0.205, 0.034, 0.285, pages, 0.004, 0.022, 0, b, 0.004);
    box(0.22, 0.005, 0.3, cover, 0, 0.0025, 0, b, 0.002); box(0.22, 0.005, 0.3, cover, 0, 0.0415, 0, b, 0.002);
    box(0.012, 0.044, 0.3, cover, -0.104, 0.022, 0, b, 0.004);
    if (i === 2) box(0.004, 0.0005, 0.12, std(0xb85c5c, 0.9), 0.05, 0.0435, 0.17, b, 0.0003);   // ruy băng đánh dấu trang
  });
  return g;
}

export function buildMove() {
  const g = new THREE.Group(), teal = std(0x4a9f9a, 0.9), tealL = std(0x86c7c1, 0.9), dark = std(0x3b4048, 0.5, { metalness: 0.4 });
  const roll = cyl(0.058, 0.058, 0.4, teal, 0, 0.058, -0.04, g, 18); roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const e = cyl(0.045, 0.045, 0.004, tealL, s * 0.2, 0.058, -0.04, g, 18); e.rotation.z = Math.PI / 2; }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 20), std(0xf3e8d0, 0.9)); strap.rotation.y = Math.PI / 2; strap.position.set(0.1, 0.058, -0.04); g.add(strap);
  const bar = cyl(0.008, 0.008, 0.24, std(0xb8bcc2, 0.3, { metalness: 0.8 }), 0, 0.04, 0.17, g, 8); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const w = cyl(0.04, 0.04, 0.05, dark, s * 0.11, 0.04, 0.17, g, 6); w.rotation.z = Math.PI / 2; }
  return g;
}

export function buildCan() {
  const g = new THREE.Group(), green = std(0x4f9d77, 0.55, { metalness: 0.3 });
  cyl(0.085, 0.09, 0.16, green, 0, 0.09, 0, g, 20);
  cyl(0.086, 0.086, 0.012, std(0x3d8262, 0.5, { metalness: 0.3 }), 0, 0.175, 0, g, 20);
  cyl(0.07, 0.07, 0.004, std(0x20362b, 1), 0, 0.172, 0, g, 20);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.009, 6, 20, Math.PI), green); handle.position.set(0, 0.095, -0.08); handle.rotation.y = Math.PI / 2; g.add(handle);
  const spout = cyl(0.011, 0.018, 0.22, green, 0, 0.17, 0.15, g, 10); spout.rotation.x = Math.PI / 2 - 0.9; spout.position.set(0, 0.165, 0.17);
  const rose = cyl(0.036, 0.022, 0.03, green, 0, 0.255, 0.27, g, 14); rose.rotation.x = Math.PI / 2 - 0.9;
  return g;
}

export function buildHobby() {
  const g = new THREE.Group(), cer = std(0xefe7d8, 0.4);
  cyl(0.048, 0.04, 0.1, cer, -0.06, 0.05, -0.02, g, 16);
  cyl(0.046, 0.046, 0.004, std(0x3a3030, 1), -0.06, 0.098, -0.02, g, 16);
  [[0xd8624f, -0.012, 0.12], [0xd8624f, 0.01, -0.05], [0xd8624f, 0.02, 0.1], [0xd8624f, -0.02, -0.14]].forEach(([c, dx, tilt], i) => {
    const h = cyl(0.004, 0.0035, 0.2, std(0x8a5a33, 0.6), -0.06 + dx, 0.19, -0.02, g, 6); h.rotation.z = tilt; h.rotation.x = (i - 1.5) * 0.05;
    const tip = cyl(0.0045, 0.0015, 0.032, std(c, 0.8), -0.06 + dx - Math.sin(tilt) * 0.1, 0.19 + Math.cos(tilt) * 0.1 + 0.014, -0.02 + h.rotation.x * -0.1, g, 6); tip.rotation.copy(h.rotation);
  });
  const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.01, 22), std(0xd9b98a, 0.7)); pal.scale.set(1, 1, 0.7); pal.position.set(0.1, 0.01, 0.1); pal.rotation.y = 0.4; g.add(pal);
  [[0xd8624f, 0.0, 0.02], [0xd8624f, 0.04, -0.015], [0xd8624f, 0.065, 0.03], [0xd8624f, -0.045, 0.03]].forEach(([c, x, z]) => { const d = cyl(0.014, 0.014, 0.007, std(c, 0.4), 0.1 + x, 0.017, 0.1 + z, g, 10); });
  return g;
}

/** Đồng hồ cát: cao ~0,26 m x scale. Trả về nhóm; cát chiếm khoảng 70% ở bầu trên. */
export function buildGlass(scale = 1) {
  const g = new THREE.Group(), s = new THREE.Group(); s.scale.setScalar(scale); g.add(s);
  const wood = std(0x7a4f2c, 0.7);
  for (const y of [0.012, 0.268]) cyl(0.075, 0.078, 0.024, wood, 0, y, 0, s, 20);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; cyl(0.007, 0.007, 0.26, std(0x5b3d26, 0.7), Math.cos(a) * 0.062, 0.14, Math.sin(a) * 0.062, s, 6); }
  const prof = [[0.06, 0.024], [0.056, 0.05], [0.04, 0.085], [0.016, 0.115], [0.007, 0.14], [0.016, 0.165], [0.04, 0.195], [0.056, 0.23], [0.06, 0.256]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), new THREE.MeshPhysicalMaterial({ color: 0xd6eef6, roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }));
  glass.renderOrder = 2; s.add(glass);
  const sand = std(0xe8c36a, 0.95);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.012, 0.07, 14), sand); top.position.y = 0.19; s.add(top);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.05, 14), sand); pile.position.y = 0.05; s.add(pile);
  cyl(0.003, 0.003, 0.1, sand, 0, 0.11, 0, s, 5);
  return g;
}

/** Điện thoại nằm trên bàn, màn hình tối có viền sáng nhẹ. */
export function buildPhone() {
  const g = new THREE.Group();
  box(0.072, 0.008, 0.148, std(0x2b3038, 0.3, { metalness: 0.5 }), 0, 0.004, 0, g, 0.01);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.138).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.1, emissive: 0x1a2430, emissiveIntensity: 0.5 }));
  scr.position.y = 0.0085; g.add(scr);
  return g;
}

export function buildMug() {
  const g = new THREE.Group(), c = std(0xf1e6d2, 0.4);
  cyl(0.04, 0.035, 0.09, c, 0, 0.045, 0, g, 16);
  cyl(0.036, 0.036, 0.004, std(0x6b3f22, 0.4), 0, 0.088, 0, g, 16);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12, Math.PI), c); h.position.set(0.045, 0.047, 0); h.rotation.z = -Math.PI / 2; g.add(h);
  return g;
}
