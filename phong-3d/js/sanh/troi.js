// Bầu trời + chân trời + sinh vật bay. Theo skill mo-hinh-3d-chan-that/khong-gian.md: MỘT màu sương cho nền, sương và chân trời.
// Vòm trời là ảnh thật (troi.webp) xoay rất chậm (mây trôi); rặng núi/rừng xa vẽ canvas, tan vào sương ở chân.
import * as THREE from 'three';
import * as ve from '../real/ve.js';
import { A } from './anh.js';

export const SUONG = '#d2e2e8', SUONG_GAN = 55, SUONG_XA = 195;

/** Rặng cây + đồi xa mờ sương quây một vòng (chép từ ve.rangCay, đổi màu sương theo SUONG). */
function rangXa(r) {
  const W = 2048, H = 256, sc = new THREE.Color(SUONG).convertLinearToSRGB();
  const rgb = `${Math.round(sc.r * 255)},${Math.round(sc.g * 255)},${Math.round(sc.b * 255)}`;
  const t = ve.anh(THREE, W, H, (g) => {
    const dai = (cao, rang, mau, hat, mauHat) => {
      const y = (x) => H - cao - (ve.nhieuNhieuLop(Math.cos((x / W) * 6.2832) * rang + 20, Math.sin((x / W) * 6.2832) * rang + 20, hat, 4) - 0.5) * cao * 1.5;
      g.fillStyle = mau; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 3) g.lineTo(x, y(x));
      g.lineTo(W, H); g.fill();
      if (!mauHat) return;
      for (let i = 0; i < 7000; i++) { const x = r() * W, top = y(x), py = top + Math.pow(r(), 1.6) * (H - top); g.fillStyle = r.chon(mauHat); g.beginPath(); g.ellipse(x, py, r.khoang(2, 5.5), r.khoang(2.5, 7), 0, 0, 7); g.fill(); }
    };
    dai(150, 5, '#9eb6c4', 1);
    dai(108, 9, '#7f9d9a', 2, ['#8aa6a0', '#74918b', '#97a894']);
    dai(70, 16, '#5a7a58', 5, ['#4c6c48', '#6b8a55', '#92945a', '#456a4a']);
    g.globalCompositeOperation = 'source-atop';
    const mu = g.createLinearGradient(0, H - 120, 0, H);
    mu.addColorStop(0, `rgba(${rgb},0)`); mu.addColorStop(1, `rgba(${rgb},.9)`); g.fillStyle = mu; g.fillRect(0, H - 120, W, 120);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}

/** Trả về { sky (Group đi theo camera), update(t, dt, camPos) }. */
export function taoTroi(r) {
  const sky = new THREE.Group();
  const c = new THREE.Color(SUONG).convertLinearToSRGB();
  const map = ve.anhThat(THREE, A.troi); map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { map: { value: map }, uSuong: { value: new THREE.Vector3(c.r, c.g, c.b) }, uNhuom: { value: new THREE.Color('#fff6ea') }, uXoay: { value: 0 } },
    vertexShader: 'varying vec3 vH; void main() { vH = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform vec3 uSuong, uNhuom; uniform float uXoay; varying vec3 vH;
      void main() {
        vec3 d = normalize(vH);
        float u = fract(atan(d.z, d.x) / 6.28318 + uXoay);
        float v = clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.5708, 0.004, 0.996);
        gl_FragColor = vec4(textureLod(map, vec2(u, v), 0.0).rgb * uNhuom, 1.0);
        #include <colorspace_fragment>
        float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(luma), 0.22);                       // bớt chói xanh
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uSuong, (1.0 - smoothstep(0.0, 0.8, d.y)) * 0.5);  // mờ hơi sương về phía chân trời
        gl_FragColor.rgb = mix(uSuong, gl_FragColor.rgb, smoothstep(0.0, 0.2, d.y));
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), mat); dome.renderOrder = -3; dome.frustumCulled = false; sky.add(dome);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(240, 240, 100, 72, 1, true),
    new THREE.MeshBasicMaterial({ map: rangXa(r), side: THREE.BackSide, alphaTest: 0.5, depthWrite: false, fog: false }));
  ring.renderOrder = -2; ring.frustumCulled = false; sky.add(ring);
  return {
    sky,
    update(t, camPos) {
      sky.position.copy(camPos); ring.position.y = -camPos.y + 18; // chân trời luôn ngang tầm mắt dù nhìn từ cao hay thấp
      mat.uniforms.uXoay.value = t * 0.0016;
    },
  };
}

/** Chim bay xa, bướm quanh hoa, lá rơi: tính chuyển động trong GPU (mỗi loại một lệnh vẽ, rẻ cho máy yếu). */
export function taoSong(uTime, r, { nguonLa = [], laRoi, vungBuom = [] }) {
  const group = new THREE.Group();
  const bay = (geo, lieu, { vay = 9, bien = 0.6 }) => {
    const n = lieu.length, g = new THREE.InstancedBufferGeometry();
    g.index = geo.index; g.setAttribute('position', geo.attributes.position);
    const tamO = new Float32Array(n * 3), ts = new Float32Array(n * 4), mau = new Float32Array(n * 3);
    lieu.forEach((l, i) => { tamO.set(l.tam, i * 3); ts.set([l.bk, l.toc, r() * 6.28, l.co], i * 4); const m = new THREE.Color(l.mau); mau.set([m.r, m.g, m.b], i * 3); });
    g.setAttribute('iTam', new THREE.InstancedBufferAttribute(tamO, 3)); g.setAttribute('iTS', new THREE.InstancedBufferAttribute(ts, 4)); g.setAttribute('iMau', new THREE.InstancedBufferAttribute(mau, 3));
    g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false,
      uniforms: { uTime, uVay: { value: vay }, uBien: { value: bien } },
      vertexShader: `uniform float uTime, uVay, uBien; attribute vec3 iTam, iMau; attribute vec4 iTS; varying vec3 vC;
        void main() {
          float a = iTS.z + uTime * iTS.y, dau = sign(iTS.y);
          vec3 c = iTam + vec3(cos(a) * iTS.x, sin(a * 2.0 + iTS.z) * 0.9 + sin(uTime * 0.9 + iTS.z) * 0.25, sin(a) * iTS.x * 0.75);
          float yaw = atan(-sin(a) * dau, cos(a) * 0.75 * dau);
          vec3 p = position * iTS.w;
          p.y += abs(p.x) * sin(uTime * uVay + iTS.z * 5.0) * uBien;
          float cy = cos(yaw), sy = sin(yaw);
          p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
          vC = iMau; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(c + p, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}',
    });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; group.add(m); return m;
  };
  const chim = new THREE.BufferGeometry();
  chim.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, -0.55, 0, -0.04, -0.03, 0, -0.14, 0, 0, 0.14, 0.55, 0, -0.04, 0.03, 0, -0.14, -0.04, 0, -0.14, 0.04, 0, -0.14, 0, 0, -0.3], 3));
  const ds = [];
  for (let i = 0; i < 9; i++) ds.push({ tam: [r.khoang(-20, 20), r.khoang(24, 38), r.khoang(-40, 10)], bk: r.khoang(30, 70), toc: r.khoang(0.05, 0.1) * (r() < 0.5 ? 1 : -1), co: r.khoang(1.1, 1.6), mau: r.chon(['#2a3239', '#323c44', '#f2f2ee', '#3a444c']) });
  const chimMesh = bay(chim, ds, { vay: 8, bien: 0.75 });
  const buom = new THREE.BufferGeometry();
  buom.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.1, -0.2, 0, 0.12, -0.17, 0, -0.1, 0, 0, 0.1, -0.17, 0, -0.1, 0, 0, -0.08, 0, 0, 0.1, 0.2, 0, 0.12, 0.17, 0, -0.1, 0, 0, 0.1, 0.17, 0, -0.1, 0, 0, -0.08], 3));
  const db = [];
  for (const [x, z] of vungBuom) for (let i = 0; i < 2; i++) db.push({ tam: [x + r.khoang(-1.5, 1.5), 0.9 + r.khoang(0, 0.5), z + r.khoang(-1, 1)], bk: r.khoang(0.8, 2.2), toc: r.khoang(0.5, 1.1) * (r() < 0.5 ? 1 : -1), co: r.khoang(0.9, 1.3), mau: r.chon(['#ffb347', '#f7f26a', '#ffffff', '#ff8fb1', '#8fd0ff']) });
  const buomMesh = db.length ? bay(buom, db, { vay: 24, bien: 1.7 }) : null;

  // lá rơi: mỗi lá có chu kỳ riêng, không đồng bộ
  let laMesh = null;
  if (nguonLa.length && laRoi) {
    const N = 46, g = new THREE.InstancedBufferGeometry(), nen = new THREE.PlaneGeometry(1, 1);
    g.index = nen.index; g.setAttribute('position', nen.attributes.position); g.setAttribute('uv', nen.attributes.uv);
    const tamO = new Float32Array(N * 3), ts = new Float32Array(N * 4), mm = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const [x, z, h, rong] = r.chon(nguonLa);
      tamO.set([x + r.khoang(-rong, rong) * 0.6, h + r.khoang(0.4, 1.3), z + r.khoang(-rong, rong) * 0.6], i * 3);
      ts.set([r.khoang(9, 16), r.khoang(0.5, 0.9), r(), r.khoang(0.13, 0.22)], i * 4);
      const m = new THREE.Color(r.chon(['#ffffff', '#f0d98a', '#e8f0a8'])); mm.set([m.r, m.g, m.b], i * 3);
    }
    g.setAttribute('iTam', new THREE.InstancedBufferAttribute(tamO, 3)); g.setAttribute('iTS', new THREE.InstancedBufferAttribute(ts, 4)); g.setAttribute('iMau', new THREE.InstancedBufferAttribute(mm, 3));
    g.instanceCount = N;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false, uniforms: { uTime, map: { value: laRoi } },
      vertexShader: `uniform float uTime; attribute vec3 iTam, iMau; attribute vec4 iTS; varying vec2 vUv; varying vec3 vC;
        void main() {
          float T = iTS.x, tt = mod(uTime + iTS.z * T, T), k = tt / T;
          vec3 c = iTam; c.y = mix(iTam.y, 0.05, min(k * 1.12, 1.0));
          float bay = 1.0 - step(0.89, k);
          c.x += (sin(tt * 1.3 + iTS.z * 9.0) * iTS.y + tt * 0.3) * (0.4 + 0.6 * bay);
          c.z += cos(tt * 1.0 + iTS.z * 7.0) * iTS.y * 0.7 * (0.4 + 0.6 * bay);
          float a = tt * 2.4 + iTS.z * 20.0;
          vec3 p = vec3(position.x, position.y, 0.0) * iTS.w * (1.0 - smoothstep(0.95, 1.0, k));
          float ca = cos(a), sa = sin(a); p = vec3(p.x * ca, p.y, p.x * sa);
          float tx = (1.0 - bay) * 1.5708 + bay * sin(a * 0.8 + 1.0) * 0.9;
          p = vec3(p.x, p.y * cos(tx), p.y * sin(tx));
          vUv = uv; vC = iMau; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(c + p, 1.0);
        }`,
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec3 vC; void main() { vec4 t = texture2D(map, vUv); if (t.a < 0.4) discard; gl_FragColor = vec4(t.rgb * vC, 1.0);\n#include <colorspace_fragment>\n}',
    });
    laMesh = new THREE.Mesh(g, mat); laMesh.frustumCulled = false; group.add(laMesh);
  }
  return { group, setLite(on) { chimMesh.visible = !on; if (buomMesh) buomMesh.visible = !on; if (laMesh) laMesh.visible = !on; } };
}
