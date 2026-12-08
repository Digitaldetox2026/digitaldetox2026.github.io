// Hoạ tiết cho cảnh "Ao thu": ảnh thật CC0 trong anh/ (xem NGUON_ANH.md) và phần vẽ thêm bằng canvas.
// Mọi thứ ngẫu nhiên đều theo "hạt giống" cố định để ai vào cũng thấy cảnh giống nhau.

export function taoNgauNhien(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.khoang = (lo, hi) => lo + r() * (hi - lo);
  r.chon = (list) => list[Math.floor(r() * list.length)];
  return r;
}

const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const muot = (t) => t * t * (3 - 2 * t);
const tron = (a, b, t) => a + (b - a) * t;

export function nhieu(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = muot(x - X), v = muot(y - Y), w = muot(z - Z);
  const lop = (k) => tron(tron(hash(X, Y, k), hash(X + 1, Y, k), u), tron(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
  return tron(lop(Z), lop(Z + 1), w);
}
export function nhieuNhieuLop(x, y, z = 0, lop = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < lop; i++) { s += a * nhieu(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; }
  return s / (1 - 0.5 ** lop);
}

export function anh(THREE, w, h, ve, { lap = false, mau = true } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  ve(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (mau) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (lap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Vẽ lặp mép: hình sát mép được vẽ thêm ở phía đối diện để lát liền nhau
function quanMep(w, h, x, y, r, ve) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
    if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
    ve(x + dx, y + dy);
  }
}

const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;

export function thanTruc(THREE, r) {
  return anh(THREE, 128, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#4f6424"); gr.addColorStop(0.32, "#a9b94f"); gr.addColorStop(0.5, "#c3cd68"); gr.addColorStop(0.75, "#869a37"); gr.addColorStop(1, "#4f6424");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = r.chon(["rgba(60,70,20,.25)", "rgba(220,225,140,.2)", "rgba(110,90,30,.2)"]); g.fillRect(r() * w, r() * h, r.khoang(1, 3), r.khoang(4, 30)); }
    for (let y = 30; y < h; y += 102) { // đốt trúc
      g.fillStyle = "#4a5220"; g.fillRect(0, y, w, 4); g.fillStyle = "#d9d79a"; g.fillRect(0, y + 4, w, 3);
      g.fillStyle = "rgba(235,235,200,.35)"; g.fillRect(0, y + 7, w, 10);
    }
  }, { lap: true });
}

export function coCo(THREE, r, cao) {
  return anh(THREE, 256, 256, (g, w, h) => {
    const n = cao ? 26 : 48;
    for (let i = 0; i < n; i++) {
      const x0 = w / 2 + r.khoang(-70, 70), x1 = x0 + r.khoang(-70, 70), y1 = r.khoang(cao ? 4 : 30, cao ? 110 : 170), b = r.khoang(4, cao ? 7 : 9);
      const gr = g.createLinearGradient(0, h, 0, y1);
      const goc = r.khoang(62, 96);
      gr.addColorStop(0, hsl(goc, 42, 16)); gr.addColorStop(1, r() < 0.2 ? hsl(48, 62, 58) : hsl(goc, 48, r.khoang(36, 56)));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - b, h); g.quadraticCurveTo((x0 + x1) / 2 - b, (h + y1) / 2 - 30, x1, y1);
      g.quadraticCurveTo((x0 + x1) / 2 + b, (h + y1) / 2 - 10, x0 + b, h); g.fill();
    }
    if (cao) for (let i = 0; i < 5; i++) { g.fillStyle = "#6e4a24"; g.beginPath(); g.ellipse(w / 2 + r.khoang(-60, 60), r.khoang(24, 80), 6, 24, r.khoang(-0.2, 0.2), 0, 7); g.fill(); }
  });
}

export function laChuoi(THREE, r) {
  return anh(THREE, 512, 192, (g, w, h) => {
    const m = h / 2;
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#49721f"); gr.addColorStop(0.48, "#7fa634"); gr.addColorStop(0.52, "#6e9a2c"); gr.addColorStop(1, "#3c6119");
    g.fillStyle = gr; g.beginPath(); g.moveTo(6, m);
    g.bezierCurveTo(90, -12, 380, -4, 508, m); g.bezierCurveTo(380, h + 4, 90, h + 12, 6, m); g.fill();
    g.strokeStyle = "rgba(205,225,120,.4)"; g.lineWidth = 2;
    for (let x = 20; x < 480; x += 13) { g.beginPath(); g.moveTo(x, m); g.quadraticCurveTo(x + 30, m - 40, x + 62, 6); g.stroke(); g.beginPath(); g.moveTo(x, m); g.quadraticCurveTo(x + 30, m + 40, x + 62, h - 6); g.stroke(); }
    g.strokeStyle = "#c9d27a"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, m); g.lineTo(500, m); g.stroke();
    g.globalCompositeOperation = "destination-out"; // mép lá rách
    for (let i = 0; i < 12; i++) { const x = r.khoang(60, 470), tren = r() < 0.5; g.beginPath(); g.moveTo(x, tren ? -4 : h + 4); g.lineTo(x + r.khoang(5, 14), tren ? -4 : h + 4); g.lineTo(x - r.khoang(14, 44), m + (tren ? -12 : 12)); g.fill(); }
  });
}

export function maiTranh(THREE, r) {
  return anh(THREE, 512, 256, (g, w, h) => {
    g.fillStyle = "#8c7443"; g.fillRect(0, 0, w, h);
    for (let hang = 0; hang < 6; hang++) {
      const y = hang * 44 - 10;
      for (let i = 0; i < 420; i++) {
        const x = r() * w, d = r.khoang(30, 62), m = hsl(r.khoang(36, 48), r.khoang(32, 52), r.khoang(26, 62));
        g.strokeStyle = m; g.lineWidth = r.khoang(1, 2.4);
        quanMep(w, h, x, y, d, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + r.khoang(-7, 7), py + d); g.stroke(); });
      }
      g.fillStyle = "rgba(40,28,10,.28)"; g.fillRect(0, y + 46, w, 6);
    }
  }, { lap: true });
}

export function tuongDat(THREE, r) {
  return anh(THREE, 256, 256, (g, w, h) => {
    g.fillStyle = "#b99566"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r.chon(["rgba(95,70,40,.25)", "rgba(225,196,150,.25)", "rgba(130,100,60,.2)"]); g.beginPath(); g.arc(r() * w, r() * h, r.khoang(0.8, 5), 0, 7); g.fill(); }
  }, { lap: true });
}

// Nan tre đan (nón lá dùng nền sáng, giỏ dùng nền sậm)
export function nanDan(THREE, r, non) {
  return anh(THREE, 512, 256, (g, w, h) => {
    g.fillStyle = non ? "#e3cd95" : "#8f6a35"; g.fillRect(0, 0, w, h);
    if (non) {
      for (let x = 0; x < w; x += 7) { g.fillStyle = r.chon(["rgba(150,115,55,.4)", "rgba(250,236,190,.5)"]); g.fillRect(x, 0, r.khoang(1, 3), h); }
      g.strokeStyle = "rgba(110,80,35,.55)"; g.lineWidth = 2.5; for (let y = 22; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    } else {
      for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 0 : -16; x < w; x += 32) { g.fillStyle = hsl(r.khoang(30, 40), 50, r.khoang(30, 52)); g.fillRect(x, y + 1, 29, 13); }
    }
  }, { lap: true });
}

export function quang(THREE, mauTrong = "rgba(0,0,0,.55)", mauNgoai = "rgba(0,0,0,0)") {
  return anh(THREE, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, mauTrong); gr.addColorStop(1, mauNgoai); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
}


// ───────── từ ảnh thật ─────────

/** Ảnh đã tải → texture lát liền. */
export function anhThat(THREE, img, lap = [1, 1]) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...lap); t.needsUpdate = true;
  return t;
}

const MUC_SANG = [0.55, 0.7, 0.85, 1, 1.18];
/** Cắt cột ảnh lá (mỗi ô 256×192, cuống bên trái) thành từng lá ở nhiều độ sáng. */
export function boLa(img, toi = [6, 16, 4]) { // toi: màu pha vào lá khuất nắng
  return MUC_SANG.map((k) => Array.from({ length: Math.round(img.height / 192) }, (_, i) => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 96;
    const g = c.getContext("2d");
    g.drawImage(img, 0, i * 192, 256, 192, 0, 0, 128, 96);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = k < 1 ? `rgba(${toi},${1 - k})` : `rgba(255,250,200,${k - 1})`; g.fillRect(0, 0, 128, 96);
    return c;
  }));
}
function dan(g, r, bo, sang, x, y, dai, goc, beNgang = 1) {
  const muc = Math.max(0, Math.min(MUC_SANG.length - 1, Math.round(sang * (MUC_SANG.length - 1))));
  g.save(); g.translate(x, y); g.rotate(goc);
  g.drawImage(r.chon(bo[muc]), 0, -dai * 0.375 * beNgang, dai, dai * 0.75 * beNgang);
  g.restore();
}

// Cụm lá cây tán rộng (nền trong suốt); pha thêm vài lá của bộ kia cho tự nhiên
export function cumLa(THREE, r, chinh, phu, tiLePhu) {
  return anh(THREE, 512, 512, (g, w) => {
    const cx = w / 2;
    g.strokeStyle = "#4a3620"; g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28, d = r.khoang(90, 200);
      g.lineWidth = r.khoang(2, 6); g.beginPath(); g.moveTo(cx, cx);
      g.quadraticCurveTo(cx + Math.cos(a + 0.4) * d * 0.5, cx + Math.sin(a + 0.4) * d * 0.5, cx + Math.cos(a) * d, cx + Math.sin(a) * d); g.stroke();
    }
    for (let i = 0; i < 360; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 200, x = cx + Math.cos(a) * d, y = cx + Math.sin(a) * d * 0.92;
      const sang = 0.15 + (i / 360) * 0.5 + (1 - y / w) * 0.45 + r.khoang(-0.15, 0.15); // lá vẽ sau và phía trên sáng hơn
      dan(g, r, r() < tiLePhu ? phu : chinh, sang, x, y, r.khoang(34, 58), a + r.khoang(-1.1, 1.1));
    }
  });
}

// Chùm lá trúc: lá hẹp dài rủ xuống từ cành nhỏ
export function cumLaTruc(THREE, r, bo) {
  return anh(THREE, 512, 512, (g, w) => {
    g.lineCap = "round";
    for (let c = 0; c < 12; c++) {
      const x0 = w / 2 + r.khoang(-40, 40), y0 = w / 2 + r.khoang(-90, 20), a = r() * 6.28, d = r.khoang(60, 165);
      const x1 = x0 + Math.cos(a) * d, y1 = y0 + Math.sin(a) * d * 0.6;
      g.strokeStyle = "#6d7f31"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, w / 2 - 30); g.quadraticCurveTo(x0, y0 - 30, x1, y1); g.stroke();
      for (let i = 0; i < 12; i++) {
        const k = r.khoang(0.35, 1), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k;
        dan(g, r, bo, 0.25 + (c / 12) * 0.6 + r.khoang(-0.15, 0.2), x, y, r.khoang(64, 104), Math.PI / 2 + r.khoang(-1.05, 1.05), 0.85);
      }
    }
  });
}

// Một chiếc lá vàng (lá rơi, lá nằm trên đất, lá nổi)
export function laRoi(THREE, boVang) {
  return anh(THREE, 128, 128, (g) => { g.drawImage(boVang[3][2], 2, 19, 124, 93); });
}

// Lối đất: ảnh đất thật, hai mép tan dần vào cỏ
export function loiDat(THREE, img) {
  return anh(THREE, 512, 1024, (g, w, h) => {
    for (let y = 0; y < h; y += 512) g.drawImage(img, 0, y, 512, 512);
    const d = g.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const noi = Math.min(1, Math.min(y, h - y) / 60); // đầu và cuối ảnh khớp nhau khi lát
      for (let x = 0; x < w; x++) {
        const u = x / w, n = nhieuNhieuLop(x / 44, y / 44, 3, 4) * noi + 0.5 * (1 - noi);
        const mep = Math.min(u, 1 - u) * 2 + (n - 0.5) * 0.9 + (nhieu(x / 14, y / 14, 5) - 0.5) * 0.35 * noi;
        d.data[y * w * 4 + x * 4 + 3] = Math.max(0, Math.min(1, (mep - 0.18) * 2.6)) * 255;
      }
    }
    g.putImageData(d, 0, 0);
  }, { lap: true });
}

// Rặng cây và đồi xa mờ sương, quây một vòng quanh chân trời
export function rangCay(THREE, r) {
  const W = 2048, H = 256;
  const t = anh(THREE, W, H, (g) => {
    const dai = (cao, rang, mau, hat, mauHat) => {
      const y = (x) => H - cao - (nhieuNhieuLop(Math.cos((x / W) * 6.2832) * rang + 20, Math.sin((x / W) * 6.2832) * rang + 20, hat, 4) - 0.5) * cao * 1.5;
      g.fillStyle = mau; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 3) g.lineTo(x, y(x));
      g.lineTo(W, H); g.fill();
      if (!mauHat) return;
      for (let i = 0; i < 7000; i++) { // tán cây lấm tấm
        const x = r() * W, top = y(x), py = top + Math.pow(r(), 1.6) * (H - top);
        g.fillStyle = r.chon(mauHat); g.beginPath(); g.ellipse(x, py, r.khoang(2, 5.5), r.khoang(2.5, 7), 0, 0, 7); g.fill();
      }
    };
    dai(150, 5, "#8ea6b6", 1);
    dai(108, 9, "#718d8c", 2, ["#7b9793", "#66837f", "#8a9b86"]);
    dai(70, 16, "#4e6a4c", 5, ["#42603e", "#5d7a4a", "#87884a", "#3b5a42"]);
    g.globalCompositeOperation = "source-atop";
    const mu = g.createLinearGradient(0, H - 110, 0, H);
    mu.addColorStop(0, "rgba(183,203,209,0)"); mu.addColorStop(1, "rgba(183,203,209,.8)"); g.fillStyle = mu; g.fillRect(0, H - 110, W, 110);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}
