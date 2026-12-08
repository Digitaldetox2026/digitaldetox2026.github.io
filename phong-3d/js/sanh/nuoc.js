// Mặt nước: hồ giữa quảng trường và hồ chân thác (mặt nước soi bóng trời, gợn sóng nhiều lớp, nắng lóe),
// suối chảy (shader dòng chảy + bọt ven bờ), bụi nước chân thác. Học real/nuoc.js (matAo) và rung-nui/phu.js của skill.
import * as THREE from 'three';
import * as ve from '../real/ve.js';
import { vanThat } from '../real/vatlieu.js';
import { luoi, tam } from './dung.js';
import { FACE_Z } from './vach.js';

export const POND_R = 4.6;
export const POOL = { x: 0, z: FACE_Z + 4.4, r: 4.3 };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Đường tim của suối: x theo z (thẳng gần ghế, uốn nhẹ phía thác). */
export const suoiX = (z) => Math.sin(z * 0.23 + 0.5) * 0.85 * smooth(-14, -22, z);
export const SUOI = { z0: POOL.z + POOL.r - 0.6, z1: -(POND_R - 0.3) };

const GLSL_N = `
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }`;

/** Hồ tròn: nền đá + mặt nước trong suốt soi trời. nang = hướng tới mặt trời. */
export function taoHo(group, uTime, { x, z, r, nang, y = 0.13 }) {
  const bed = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: vanThat('da', [r / 1.6, r / 1.6]), color: 0x6f8a92 }));
  bed.position.set(x, 0.035, z); group.add(bed);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: { uTime, uR: { value: r }, uNang: { value: new THREE.Vector3(...nang).normalize() }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } },
    vertexShader: `varying vec3 vW; varying float vBo; uniform float uR;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vBo = length(position.xz) / uR;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform vec3 uNang; varying vec3 vW; varying float vBo;
      #include <fog_pars_fragment>
      vec2 doc(vec2 p, vec2 hg, float tanSo, float tocDo, float cao) { return hg * cos(dot(p, hg) * tanSo + uTime * tocDo) * cao; }
      void main() {
        vec2 p = vW.xz; vec3 V = cameraPosition - vW; float xa = length(V); V /= xa;
        float mo = 1.0 / (1.0 + xa * 0.09);
        vec2 uon = vec2(sin(p.y * 1.7 + uTime * 0.2), sin(p.x * 1.3 - uTime * 0.17)) * 0.45;
        vec2 s = doc(p + uon, vec2(0.96, 0.28), 4.2, 1.1, 0.022) + doc(p + uon, vec2(-0.37, 0.93), 6.7, 1.5, 0.016)
               + doc(p - uon, vec2(0.55, -0.83), 13.0, 2.2, 0.011) + doc(p, vec2(-0.9, -0.43), 23.0, 2.9, 0.007) * mo;
        s *= mo + 0.25;
        vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
        float fres = pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 3.0);
        vec3 R = reflect(-V, N);
        vec3 mau = mix(vec3(0.07, 0.30, 0.38), vec3(0.50, 0.70, 0.80), fres);
        float gon = clamp((s.x * 0.7 + s.y) * 11.0, -1.0, 1.0);
        mau += vec3(0.16, 0.24, 0.27) * max(gon, 0.0) * (0.35 + fres);
        mau -= vec3(0.03, 0.07, 0.07) * max(-gon, 0.0);
        float nang = pow(max(dot(R, uNang), 0.0), 220.0) * 2.0;
        mau += vec3(1.0, 0.93, 0.72) * nang;
        float a = mix(0.62, 0.2, smoothstep(0.0, 0.75, fres)) + abs(gon) * 0.12 + min(nang, 0.7);
        a *= 1.0 - 0.6 * smoothstep(0.86, 1.0, vBo);
        gl_FragColor = vec4(pow(max(mau, 0.0), vec3(2.2)), clamp(a, 0.0, 0.92));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 56).rotateX(-Math.PI / 2), mat);
  m.position.set(x, y, z); m.renderOrder = 2; group.add(m);
  return m;
}

/** Suối chảy từ hồ chân thác tới hồ giữa quảng trường. */
export function taoSuoi(group, uTime) {
  const { z0, z1 } = SUOI, dai = z1 - z0;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: { uTime, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      #include <fog_pars_fragment>
      ${GLSL_N}
      void main() {
        float f1 = n(vec2(vUv.x * 6.0, vUv.y * 11.0 - uTime * 1.3)), f2 = n(vec2(vUv.x * 15.0 + 3.0, vUv.y * 26.0 - uTime * 2.4));
        float rip = f1 * 0.6 + f2 * 0.4;
        float giua = smoothstep(0.0, 0.2, vUv.x) * smoothstep(0.0, 0.2, 1.0 - vUv.x);
        float bot = (1.0 - giua) * smoothstep(0.38, 0.72, n(vec2(vUv.x * 20.0, vUv.y * 34.0 - uTime * 1.7)));
        vec3 mau = mix(vec3(0.10, 0.36, 0.44), vec3(0.52, 0.76, 0.86), smoothstep(0.35, 0.82, rip));
        mau += vec3(1.0, 0.98, 0.9) * (bot * 0.7 + pow(f2, 7.0) * 0.5);
        float a = clamp(0.72 + rip * 0.2, 0.0, 0.93) * smoothstep(0.0, 0.1, vUv.x) * smoothstep(0.0, 0.1, 1.0 - vUv.x) * 1.1;
        gl_FragColor = vec4(pow(mau, vec3(2.2)), clamp(a, 0.0, 0.95));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const g = luoi(8, 70, (u, v) => {
    const z = z0 + v * dai, w = 1.9 + 0.5 * v; // rộng dần về phía hồ
    return [suoiX(z) + (u - 0.5) * w, 0.07, z];
  }, [1, dai / 3]);
  const m = new THREE.Mesh(g, mat); m.renderOrder = 2; group.add(m);
  return m;
}

/** Bụi nước (sương trắng mịn) ở chân thác. */
export function taoBui(group, uTime, r) {
  const map = ve.quang(THREE, 'rgba(255,255,255,.6)', 'rgba(255,255,255,0)');
  const ds = [];
  for (let i = 0; i < 18; i++) ds.push({ p: [r.khoang(-2.4, 2.4), r.khoang(0.6, 4.2), FACE_Z + r.khoang(0.9, 3)], w: r.khoang(2.6, 5), a: r.khoang(0.22, 0.4), troi: [0.5, 0.7, 0.4], toc: r.khoang(0.4, 0.9) });
  const m = tam(ds, map, uTime, { gan: [3, 9], thuTu: 5 }); group.add(m); return m;
}
