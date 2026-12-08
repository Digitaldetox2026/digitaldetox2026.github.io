// Mặt ao + bóng in dưới nước + gió lay cây.
// Bóng nước làm theo cách nhẹ cho kính: dựng bản lật ngược của vật xuống dưới mặt ao (không vẽ cảnh lần hai),
// mặt nước trong suốt phủ lên trên.

export const MUC_NUOC = -0.35;
const SO_VONG = 8;

/** Gắn gió lay (và độ lung linh nếu là bóng dưới nước) vào một vật liệu có sẵn của three. */
export function lay(material, uTime, { gio = 0, theoCao = false, bong = false } = {}) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = "uniform float uTime;\n" + s.vertexShader.replace("#include <project_vertex>", `
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      wp = modelMatrix * wp;
      ${gio ? `
      float k = ${theoCao ? "clamp(transformed.y, 0.0, 1.0) * clamp(transformed.y, 0.0, 1.0)" : "1.0"};
      float pha = wp.x * 0.55 + wp.z * 0.4;
      float con = 0.6 + 0.4 * sin(uTime * 0.31 + pha * 0.21);
      wp.x += (sin(uTime * 1.25 + pha) + 0.35 * sin(uTime * 3.1 + pha * 2.7)) * ${gio.toFixed(4)} * k * con;
      wp.z += cos(uTime * 0.95 + pha * 1.3) * ${(gio * 0.6).toFixed(4)} * k * con;` : ""}
      ${bong ? `
      float sau = clamp((${MUC_NUOC.toFixed(2)} - wp.y) * 0.5, 0.0, 1.0);
      wp.x += sin(wp.y * 11.0 + uTime * 2.1 + wp.z * 2.0) * 0.035 * sau;
      wp.z += cos(wp.y * 7.0 + uTime * 1.6 + wp.x * 2.0) * 0.02 * sau;` : ""}
      vec4 mvPosition = viewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => `lay-${gio}-${theoCao}-${bong}`;
  return material;
}

/** Mặt ao theo đúng đường bờ. veBo(góc) trả về điểm bờ [x, z]. */
export function matAo(THREE, { tam, veBo, uTime, mauSuong, gan, xa, huongNang }) {
  const SEG = 160, VONG = [0, 0.35, 0.6, 0.8, 0.93, 1];
  const pos = [], sau = [], idx = [];
  VONG.forEach((v) => {
    for (let i = 0; i <= SEG; i++) {
      const [x, z] = veBo((i / SEG) * Math.PI * 2, 0.14);
      pos.push(tam[0] + (x - tam[0]) * v, MUC_NUOC, tam[1] + (z - tam[1]) * v);
      sau.push(v);
    }
  });
  for (let j = 0; j < VONG.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a = j * (SEG + 1) + i, b = a + SEG + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("bo", new THREE.Float32BufferAttribute(sau, 1));
  geo.setIndex(idx);

  const vong = Array.from({ length: SO_VONG }, () => new THREE.Vector4(0, 0, -100, 0));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: {
      uTime, uVong: { value: vong },
      uNang: { value: new THREE.Vector3(...huongNang).normalize() },
      fogColor: { value: new THREE.Color(mauSuong) }, fogNear: { value: gan }, fogFar: { value: xa },
    },
    vertexShader: `
      attribute float bo;
      varying vec3 vW; varying float vBo;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz; vBo = bo;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec4 uVong[${SO_VONG}]; uniform vec3 uNang;
      varying vec3 vW; varying float vBo;
      #include <fog_pars_fragment>
      vec2 doc(vec2 p, vec2 huong, float tanSo, float tocDo, float cao) {
        return huong * cos(dot(p, huong) * tanSo + uTime * tocDo) * cao;
      }
      void main() {
        vec2 p = vW.xz;
        vec3 V = cameraPosition - vW;
        float xa = length(V); V /= xa;
        float mo = 1.0 / (1.0 + xa * 0.09); // xa thì gợn mịn dần, đỡ lấp loá
        vec2 uon = vec2(sin(p.y * 1.7 + uTime * 0.2), sin(p.x * 1.3 - uTime * 0.17)) * 0.45;
        vec2 s = doc(p + uon, vec2(0.96, 0.28), 4.2, 1.1, 0.022)
               + doc(p + uon, vec2(-0.37, 0.93), 6.7, 1.5, 0.016)
               + doc(p - uon, vec2(0.55, -0.83), 13.0, 2.2, 0.011)
               + doc(p, vec2(-0.9, -0.43), 23.0, 2.9, 0.007) * mo;
        s *= mo + 0.25;
        float sangVong = 0.0;
        for (int i = 0; i < ${SO_VONG}; i++) {
          float tuoi = uTime - uVong[i].z;
          if (tuoi < 0.0 || tuoi > 5.0) continue;
          vec2 d = p - uVong[i].xy; float r = length(d);
          float dau = tuoi * 0.42 + 0.05;
          float goi = exp(-pow((r - dau) * 5.5, 2.0)) + 0.6 * exp(-pow((r - dau * 0.55) * 7.0, 2.0));
          float song = sin((r - dau) * 34.0) * goi * uVong[i].w * (1.0 - tuoi / 5.0);
          s += d / max(r, 0.001) * song * 0.09; sangVong += song;
        }
        vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
        float nghieng = clamp(dot(V, N), 0.0, 1.0);
        float fres = pow(1.0 - nghieng, 3.0);
        vec3 R = reflect(-V, N);
        // nhìn thẳng xuống: màu nước xanh ngọc; nhìn là là: trời in loang loáng
        vec3 mau = mix(vec3(0.035, 0.150, 0.130), vec3(0.34, 0.55, 0.66), fres);
        float gon = clamp((s.x * 0.7 + s.y) * 11.0, -1.0, 1.0);
        mau += vec3(0.16, 0.24, 0.27) * max(gon, 0.0) * (0.35 + fres);
        mau -= vec3(0.03, 0.07, 0.07) * max(-gon, 0.0);
        float nang = pow(max(dot(R, uNang), 0.0), 260.0) * 2.2;
        mau += vec3(1.0, 0.93, 0.72) * nang + vec3(0.35, 0.45, 0.48) * max(sangVong, 0.0);
        float a = mix(0.58, 0.17, smoothstep(0.0, 0.75, fres));
        a += abs(gon) * 0.13 + min(nang, 0.7) + abs(sangVong) * 0.35;
        a *= 1.0 - 0.55 * smoothstep(0.9, 1.0, vBo); // sát bờ trong veo, thấy đáy
        // màu ở trên là màu màn hình → đổi về tuyến tính để bước colorspace trả lại đúng
        gl_FragColor = vec4(pow(max(mau, 0.0), vec3(2.2)), clamp(a, 0.0, 0.92));
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 2;
  let k = 0;
  return {
    mesh,
    /** Thả một vòng sóng lan tại (x, z) */
    gon(x, z, manh = 1) { vong[k].set(x, z, uTime.value, manh); k = (k + 1) % SO_VONG; },
  };
}
