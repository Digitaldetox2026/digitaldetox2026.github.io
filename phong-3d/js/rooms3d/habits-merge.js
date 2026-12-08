// Gộp các khối đứng yên cùng chất liệu thành một mesh để giảm số lệnh vẽ (máy trường, điện thoại yếu).
// Chỉ gộp mesh đặc (không trong suốt, không InstancedMesh, không vùng chạm vô hình). Mesh trong nhánh có userData.keep thì giữ nguyên.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

const keyOf = (m) => [m.type, m.color && m.color.getHex(), m.roughness, m.metalness, m.map ? m.map.uuid : '', m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.flatShading, m.side].join('|');
const mergeable = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.material && !Array.isArray(o.material) && o.material.visible !== false && !o.material.transparent;

/** Gộp mọi mesh đặc trong các nhánh `nodes` vào các mesh mới đặt dưới `root` (toạ độ cục bộ của root). */
export function mergeStatic(root, nodes) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), doomed = [];
  const visit = (o) => {
    if (o.userData.keep) return;
    if (mergeable(o)) {
      const k = keyOf(o.material), g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.morphAttributes = {};
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!buckets.has(k)) buckets.set(k, { mat: o.material, geos: [] });
      buckets.get(k).geos.push(g); doomed.push(o);
    }
    for (const c of o.children) visit(c);
  };
  nodes.forEach(visit);
  for (const o of doomed) { o.parent.remove(o); o.geometry.dispose(); }
  for (const { mat, geos } of buckets.values()) {
    const geo = mergeGeometries(geos, false); if (!geo) continue;
    const m = new THREE.Mesh(geo, mat); root.add(m);
    for (const g of geos) g.dispose();
  }
}
