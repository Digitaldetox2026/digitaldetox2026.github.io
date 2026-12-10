// Hai hoạt cảnh nhỏ cho trang Cơn thèm: vòng tròn thở và con sóng. Chạy theo đồng hồ thật (performance.now), trả hàm dừng.

/** Thở: hít 4 giây, thở ra 6 giây, 3 vòng (~30 giây). */
export function runBreath({ orb, chu, hit, tho, reduce, onBreath, onEnd }) {
  const HIT = 4000, THO = 6000, VONG = 3, T = (HIT + THO);
  const t0 = performance.now(); let id, xong = false;
  const f = (now) => {
    const t = now - t0, k = t % T, v = Math.floor(t / T);
    if (v >= VONG) { xong = true; orb.style.transform = 'scale(.7)'; onBreath(0); onEnd(); return; }
    const vao = k < HIT, p = vao ? k / HIT : 1 - (k - HIT) / THO;      // 0..1 (1 = đầy hơi)
    const e = p * p * (3 - 2 * p);
    if (!reduce) orb.style.transform = `scale(${0.45 + 0.55 * e})`; else orb.style.transform = 'scale(.75)';
    const nhan = vao ? hit : tho; if (chu.textContent !== nhan) chu.textContent = nhan;
    onBreath(e);
    id = requestAnimationFrame(f);
  };
  id = requestAnimationFrame(f);
  return () => { if (!xong) cancelAnimationFrame(id); };
}

/** Sóng: một con sóng lên tới đỉnh rồi xuống; chấm tròn chạy theo đường sóng trong `giay` giây. */
export function runWave(cv, { giay, reduce, onEnd }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = 0, H = 0, id, xong = false;
  const co = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  co(); addEventListener('resize', co);
  const g = cv.getContext('2d');
  const cao = (x) => Math.exp(-(((x - 0.5) / 0.19) ** 2));            // 0..1 (đỉnh ở giữa)
  const y = (x, t) => H * 0.78 - cao(x) * H * 0.56 + Math.sin(x * 9 + t * 1.4) * 2.2;
  const t0 = performance.now();
  const f = (now) => {
    const t = (now - t0) / 1000, p = Math.min(1, t / giay), tt = reduce ? 0 : t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, y(x / W, tt));
    g.lineTo(W, H); g.closePath(); g.fillStyle = '#9DBDCC'; g.fill();
    g.beginPath(); for (let x = 0; x <= W; x += 4) (x ? g.lineTo(x, y(x / W, tt)) : g.moveTo(x, y(0, tt)));
    g.lineWidth = 3; g.strokeStyle = '#6F97AB'; g.stroke();
    const px = 0.04 + 0.92 * p; g.beginPath(); g.arc(px * W, y(px, tt) - 9, 9, 0, 6.3); g.fillStyle = '#B85C5C'; g.fill();
    if (p >= 1) { xong = true; onEnd(); return; }
    id = requestAnimationFrame(f);
  };
  id = requestAnimationFrame(f);
  return () => { removeEventListener('resize', co); if (!xong) cancelAnimationFrame(id); };
}
