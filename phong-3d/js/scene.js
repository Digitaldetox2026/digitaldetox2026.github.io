// Đồ dùng chung để dựng cảnh: vật liệu, bảng chữ, cây, chậu cây. Mọi thứ low-poly, không dùng file hình.
import * as THREE from 'three';
import { vatLieuVua, bongMem, taiAnh } from './real/vatlieu.js';
import { boLa, cumLa, taoNgauNhien } from './real/ve.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });

/** Bảng chữ phẳng (Plane + canvas), đặt sát mặt tường, không dùng sprite nên không bị cắt vào tường. */
export function textPlane(lines, color, px, py, worldW) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = py;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff';
  g.beginPath(); g.roundRect(4, 4, px - 8, py - 8, 28); g.fill();
  g.lineWidth = 10; g.strokeStyle = color; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l) => {
    g.fillStyle = l.fill || '#0f172a';
    g.font = `700 ${l.size}px "Be Vietnam Pro", system-ui, sans-serif`;
    g.fillText(l.text, px / 2, l.y);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * py / px),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  return m;
}

/** Cây: thân cao để tán lá nằm TRÊN đầu nhân vật. Trả về { group, obstacle }. */
export function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.28 * s, 2.4 * s, 7), mat(0x92400e));
  trunk.position.y = 1.2 * s;
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.6 * s, 2.6 * s, 8), mat(0x22c55e));
  c1.position.y = (2.4 + 1.3) * s;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 2.2 * s, 8), mat(0x4ade80));
  c2.position.y = (2.4 + 2.6 + 0.7) * s;
  g.add(trunk, c1, c2); g.position.set(x, 0, z);
  return { group: g, obstacle: { x, z, r: 0.5 * s } };
}

let tanTex = null;
/** Ảnh tán lá thật (cụm lá vẽ từ ảnh lá CC0), tải một lần dùng chung; chưa tải xong thì trả về null. */
function tanLaTex() {
  if (!tanTex) {
    tanTex = { map: null };
    taiAnh('la-xanh').then((img) => {
      const bo = boLa(img, [8, 22, 6]);
      tanTex.map = cumLa(THREE, taoNgauNhien(7), bo, bo, 0);
      for (const m of tanTex.mats || []) { m.map = tanTex.map; m.visible = true; m.needsUpdate = true; }
    });
  }
  return tanTex;
}

/** Tán lá thật: vài tấm lá cắt viền cắm chéo nhau, cao h (m), rộng ~h*0.8. Trả về Group (gốc ở chân tán). */
export function tanLa(h = 1.0, tint = 0xffffff) {
  const t = tanLaTex(), g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: t.map, color: tint, roughness: 0.85, alphaTest: 0.45, side: THREE.DoubleSide, emissive: 0x17331a, emissiveIntensity: 0.5, visible: !!t.map });
  (t.mats = t.mats || []).push(m);
  const w = h * 0.95, rr = (() => { let q = 11; return () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const geos = [], o = new THREE.Object3D();
  for (let i = 0; i < 9; i++) {   // nhiều tấm nghiêng khác nhau để tán nhìn tròn, không thấy cạnh phẳng; gộp thành MỘT lệnh vẽ
    const k = i / 9;
    o.position.set((rr() - 0.5) * h * 0.25, h * (0.35 + 0.45 * rr()), (rr() - 0.5) * h * 0.25);
    o.rotation.set((rr() - 0.5) * 1.1, k * Math.PI * 2 + rr(), (rr() - 0.5) * 0.7); o.scale.setScalar(0.65 + 0.4 * rr()); o.updateMatrix();
    geos.push(new THREE.PlaneGeometry(w, w).applyMatrix4(o.matrix));
  }
  g.add(new THREE.Mesh(mergeGeometries(geos), m));
  return g;
}

/** Chậu gốm bo tròn (cao h, miệng rộng r) có đất; mặt miệng ở y = h. Màu gốm men nhạt. */
export function chauGom(r = 0.3, h = 0.5, mau = '#c9805f') {
  const g = new THREE.Group();
  const prof = [[0, 0], [r * 0.62, 0], [r * 0.72, 0.02 * h], [r * 0.92, h * 0.55], [r, h * 0.9], [r * 1.04, h], [r * 0.93, h], [r * 0.9, h * 0.93], [0.001, h * 0.93]].map(([x, y]) => new THREE.Vector2(x, y));
  const pot = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), vatLieuVua(mau, { roughness: 0.55, hat: 0.1, emissive: 0.1 })); g.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 1 })); soil.position.y = h * 0.9; g.add(soil);
  const bong = bongMem(r * 3.2, r * 3.2, 0.45); g.add(bong);
  return g;
}

/** Chậu cây trong phòng: chậu gốm bo + tán lá thật. Trả về { group, obstacle }. color chỉ nhuộm nhẹ lá. */
export function plant(x, z, color = 0x4ade80) {
  const g = new THREE.Group();
  const light = color === 0x4ade80, pot = chauGom(0.34, 0.52, light ? '#c9805f' : '#e3d3b8'); g.add(pot);
  for (const [dx, dz, hh] of [[0, 0, 1.25], [0.1, 0.06, 0.8]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, hh * 0.6, 5), new THREE.MeshStandardMaterial({ color: 0x4a3a22 })); st.position.set(dx, 0.5 + hh * 0.3, dz); g.add(st); }
  const leaf = tanLa(1.25, light ? 0xffffff : 0xe6ffe0); leaf.position.y = 0.5; g.add(leaf);
  g.position.set(x, 0, z);
  return { group: g, obstacle: { x, z, r: 0.45 } };
}
