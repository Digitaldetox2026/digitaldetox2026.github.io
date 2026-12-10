// Reset nhỏ trong một canvas. Tải SAU khi trang đã hiện (không chặn); máy yếu hoặc lỗi thì giữ hình tĩnh (SVG trong con-them.html).
let api = { play() {}, breath() {} };
export const reset = { play: (n) => api.play(n), breath: (v) => api.breath(v) };

export function startReset() {
  const box = document.getElementById('reset');
  const cv = document.getElementById('reset-canvas');
  const nav = navigator;
  const yeu = (nav.connection && nav.connection.saveData) || (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2);
  if (!box || !cv || yeu || new URLSearchParams(location.search).has('tinh')) return;
  const chay = async () => {
    try {
      const THREE = await import('three');
      const { createMascot } = await import('../mascot.js');
      const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(1); renderer.setSize(240, 240, false); renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0xa89a92, 1.9));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 5); scene.add(sun);
      const m = createMascot(); scene.add(m.root);
      m.update(0, 0);
      const b = new THREE.Box3().setFromObject(m.root), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      const d = (Math.max(s.y, s.x) * 0.62) / Math.tan((28 * Math.PI) / 360);
      cam.position.set(c.x, c.y + s.y * 0.04, c.z + d); cam.lookAt(c.x, c.y, c.z);
      let t = 0, last = performance.now(), acc = 0;
      const loop = (now) => {
        requestAnimationFrame(loop);
        if (document.hidden) { last = now; return; }
        const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
        if (acc < 1 / 30) return;               // chừng 30 hình/giây là đủ
        t += acc; m.update(t, acc); acc = 0;
        renderer.render(scene, cam);
      };
      requestAnimationFrame(loop);
      api = { play: (n) => m.play(n), breath: (v) => { m.breath = v; } };
      box.classList.add('ready');
      m.play('wave');
    } catch (e) { console.warn('Reset 3D không chạy, dùng hình tĩnh', e); }
  };
  const sau = () => (window.requestIdleCallback ? requestIdleCallback(chay, { timeout: 2500 }) : setTimeout(chay, 600));
  if (document.readyState === 'complete') sau(); else addEventListener('load', sau, { once: true });
}
