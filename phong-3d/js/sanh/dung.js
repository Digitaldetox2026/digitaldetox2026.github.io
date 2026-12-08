// Đồ nghề nhỏ dùng chung cho các file dựng sảnh: rải InstancedMesh, hộp bo cạnh có vân theo mét, gộp khối cùng vật liệu, tấm luôn quay về người xem.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

const dummy = new THREE.Object3D(), mauTam = new THREE.Color();

/** Rải nhiều bản của một hình: list = [{p:[x,y,z], q:[rx,ry,rz], s:[sx,sy,sz], mau:[r,g,b]}]. */
export function rai(geo, mat, list, cha) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  list.forEach((it, i) => {
    dummy.position.set(...it.p); dummy.rotation.set(...(it.q ?? [0, 0, 0]), 'YXZ');
    const s = it.s ?? [1, 1, 1]; dummy.scale.set(s[0], s[1], s[2]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
    if (it.mau) m.setColorAt(i, mauTam.setRGB(it.mau[0], it.mau[1], it.mau[2], THREE.SRGBColorSpace));
  });
  m.count = list.length; m.frustumCulled = false;
  if (cha) cha.add(m);
  return m;
}

/** Đổi UV của hình theo toạ độ (mét): mặt nào quay hướng nào thì chiếu phẳng theo hướng đó. t = số mét cho một lần lặp ảnh. */
export function uvMet(geo, t = 2) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / t, p.getZ(i) / t);
    else if (ax >= az) uv.setXY(i, p.getZ(i) / t, p.getY(i) / t);
    else uv.setXY(i, p.getX(i) / t, p.getY(i) / t);
  }
  uv.needsUpdate = true; return geo;
}

/** Hộp bo cạnh, vân ảnh theo mét. */
export function hop(w, h, d, bo = 0.03, t = 2) {
  return uvMet(new RoundedBoxGeometry(w, h, d, 2, Math.min(bo, w / 2, h / 2, d / 2)), t);
}

/** Tô một màu cố định lên cả hình (cho vật liệu dùng màu đỉnh, gộp được nhiều màu trong một lệnh vẽ). */
export function tomau(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}

/** Gộp danh sách hình (đã ở toạ độ cuối) thành MỘT hình. Hộp bo cạnh không có chỉ số đỉnh, các hình khác có: đưa hết về không chỉ số trước khi gộp. */
export function gopGeo(list) {
  if (!list.length) return null;
  const ds = list.map((x) => { if (!x.index) return x; const n = x.toNonIndexed(); x.dispose(); return n; });
  const g = mergeGeometries(ds, false);
  ds.forEach((x) => x.dispose());
  if (!g) console.warn('gopGeo: thuộc tính không khớp');
  return g;
}
/** Gộp rồi tạo mesh. */
export function gopMot(list, mat, cha) {
  const g = gopGeo(list); if (!g) return null;
  const m = new THREE.Mesh(g, mat); if (cha) cha.add(m); return m;
}

/** Chuyển hình bằng vị trí + góc quay (độ rad XYZ) rồi trả lại hình đó. */
export function dat(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
  geo.applyMatrix4(dummy.matrix); return geo;
}

/**
 * Nhiều tấm luôn quay mặt về người xem (mây thấp, sương, bụi nước) trong MỘT lệnh vẽ, trôi nhẹ.
 * list: [{ p:[x,y,z], w, h, a (độ đậm), troi:[dx,dy,dz], toc }]
 */
export function tam(list, map, uTime, { mau = '#ffffff', gan = [1.2, 4.5], thuTu = 4 } = {}) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), nen = new THREE.PlaneGeometry(1, 1);
  g.index = nen.index; g.setAttribute('position', nen.attributes.position); g.setAttribute('uv', nen.attributes.uv);
  const tamO = new Float32Array(n * 3), co = new Float32Array(n * 3), troi = new Float32Array(n * 4);
  list.forEach((l, i) => { tamO.set(l.p, i * 3); co.set([l.w, l.h ?? l.w, l.a ?? 1], i * 3); troi.set([...(l.troi ?? [0, 0, 0]), l.toc ?? 0.1], i * 4); });
  g.setAttribute('tamO', new THREE.InstancedBufferAttribute(tamO, 3));
  g.setAttribute('co', new THREE.InstancedBufferAttribute(co, 3));
  g.setAttribute('troi', new THREE.InstancedBufferAttribute(troi, 4));
  g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime, map: { value: map }, uMau: { value: new THREE.Color(mau) } },
    vertexShader: `
      uniform float uTime; attribute vec3 tamO, co; attribute vec4 troi; varying vec2 vUv; varying float vA;
      void main() {
        float pha = tamO.x * 1.7 + tamO.z * 0.9;
        vec3 c = (modelMatrix * vec4(tamO, 1.0)).xyz + troi.xyz * vec3(sin(uTime * troi.w + pha), sin(uTime * troi.w * 1.7 + pha * 2.0), cos(uTime * troi.w * 0.8 + pha));
        vec3 d = cameraPosition - c;
        vec3 ngang = normalize(vec3(d.z, 0.0, -d.x));
        vec3 wp = c + ngang * position.x * co.x + vec3(0.0, position.y * co.y, 0.0);
        vUv = uv; vA = co.z * smoothstep(${gan[0].toFixed(2)}, ${gan[1].toFixed(2)}, length(d));
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uMau; varying vec2 vUv; varying float vA;
      void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * uMau, t.a * vA);\n#include <colorspace_fragment>\n}`,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = thuTu; m.frustumCulled = false; return m;
}

/** Lưới theo hàm điểm(u, v) với u, v từ 0 tới 1; UV = (u, v) nhân lap. */
export function luoi(nu, nv, diem, lap = [1, 1]) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...diem(i / nu, j / nv)); uv.push((i / nu) * lap[0], (j / nv) * lap[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
