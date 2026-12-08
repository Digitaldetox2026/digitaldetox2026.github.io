// Phòng bên trong: nền + 4 tường + lối ra phía trước, một bệ giữa phòng có vật thể để bước tới.
import * as THREE from 'three';
import { mat, plant } from './scene.js';
import { vatLieu, vatLieuVua, bongMem, taiAnh } from './real/vatlieu.js';
import { boLa, cumLa, taoNgauNhien } from './real/ve.js';

export const ROOM_LIMIT = 7.2;   // nhân vật đi được trong ±7.2
export const HALF = 8;
const OBJ_Z = -3.6;

function makeShape(kind, color) {
  const m = mat(color, 0.4);
  m.emissive = new THREE.Color(color); m.emissiveIntensity = 0.25;
  switch (kind) {
    case 'octa': return new THREE.Mesh(new THREE.OctahedronGeometry(0.8), m);
    case 'dice': return new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), m);
    case 'ico': return new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), m);
    case 'orb': return new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), m);
    case 'stack': {
      const g = new THREE.Group();
      [0.8, 0.6, 0.4].forEach((r, i) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 14), m);
        c.position.y = (i - 1) * 0.32; g.add(c);
      });
      return g;
    }
    case 'flag': {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), mat(0x94a3b8));
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.05), m);
      flag.position.set(0.5, 0.55, 0); g.add(pole, flag);
      return g;
    }
    default: { // cây nhỏ
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 8), mat(0x92400e));
      trunk.position.y = -0.4;
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.2, 8), m);
      top.position.y = 0.5; g.add(trunk, top);
      return g;
    }
  }
}

const rnd = (seed) => { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

/** Tấm bảng gỗ có chữ sơn (ảnh gỗ thật + chữ kem). lines: [{ text, size, y, fill }]. Trả về Mesh phẳng, rộng worldW (m). */
function banGo(lines, px, py, worldW) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = py;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = (img) => {
    const g = cv.getContext('2d'); g.clearRect(0, 0, px, py);
    g.save(); g.beginPath(); g.roundRect(3, 3, px - 6, py - 6, 22); g.clip();
    if (img) g.drawImage(img, 0, 0, 512, 160 * (py / px) * 3.2, 0, 0, px, py); else { g.fillStyle = '#6b4a30'; g.fillRect(0, 0, px, py); }
    g.fillStyle = 'rgba(40,22,10,.32)'; g.fillRect(0, 0, px, py);
    g.restore();
    g.lineWidth = 8; g.strokeStyle = '#3d2614'; g.beginPath(); g.roundRect(5, 5, px - 10, py - 10, 22); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,230,190,.35)'; g.beginPath(); g.roundRect(14, 14, px - 28, py - 28, 16); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of lines) {
      g.font = `700 ${l.size}px "Be Vietnam Pro", system-ui, sans-serif`;
      g.fillStyle = 'rgba(20,10,4,.55)'; g.fillText(l.text, px / 2 + 2, l.y + 3);
      g.fillStyle = l.fill || '#f7ead0'; g.fillText(l.text, px / 2, l.y);
    }
    tex.needsUpdate = true;
  };
  draw(null); taiAnh('go').then(draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * py / px), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
}

let vistaCache = null;
/** Cảnh bên ngoài cửa sổ/giếng trời: trời thật + đồi + tán cây (vẽ một lần, dùng chung). k = 0 trời, 1 cảnh có cây. */
function vista(k) {
  if (!vistaCache) vistaCache = [];
  if (vistaCache[k]) return vistaCache[k];
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = (sky, la) => {
    const g = cv.getContext('2d');
    if (sky) g.drawImage(sky, k ? 1500 : 2300, 150, 1100, 860, 0, 0, 512, 400);
    else { const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#8fc4ee'); gr.addColorStop(1, '#e6f4ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 400); }
    if (k) {
      const r = rnd(41 + k);
      g.fillStyle = '#9ec79a'; g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 262 + Math.sin(x * 0.015 + 1) * 20); g.lineTo(512, 400); g.fill();
      g.fillStyle = '#6fa56c'; g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 320 + Math.sin(x * 0.02 + 3) * 14); g.lineTo(512, 400); g.fill();
      if (la) for (let i = 0; i < 7; i++) { const sz = 150 + r() * 130, x = (i / 6) * 512 + (r() - 0.5) * 60; g.globalAlpha = 0.95; g.drawImage(la[i % la.length], x - sz / 2, 400 - sz * (0.75 + r() * 0.2), sz, sz); }
      g.globalAlpha = 1;
    }
    tex.needsUpdate = true;
  };
  draw(null, null);
  taiAnh('troi').then((sky) => taiAnh('la-xanh').then((img) => {
    const bo = boLa(img, [8, 22, 6]);
    draw(sky, [0, 1].map((i) => cumLa(THREE, taoNgauNhien(90 + i), bo, bo, 0).image));
  }));
  return (vistaCache[k] = tex);
}

let gradTex = null;
function bongGoc() { // dải tối mờ ở chân tường (bóng vẽ sẵn)
  if (!gradTex) {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(30,15,5,.65)'); gr.addColorStop(1, 'rgba(30,15,5,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64); gradTex = new THREE.CanvasTexture(cv);
  }
  return gradTex;
}

let hedgeMat = null;
/** Tường rào cây xanh dày cho khu vườn (lá thật xếp chồng). */
function hedge() {
  if (hedgeMat) return hedgeMat;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.4); t.anisotropy = 8;
  const draw = (bo) => {
    const g = cv.getContext('2d'), r = rnd(5); g.fillStyle = '#2f5f33'; g.fillRect(0, 0, 512, 512);
    if (bo) for (let i = 0; i < 700; i++) {
      const x = r() * 512, y = r() * 512, sz = 50 + r() * 40, lv = Math.min(4, Math.floor(r() * 5));
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (x + dx < -90 || x + dx > 600 || y + dy < -90 || y + dy > 600) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(r() * 6.28); g.drawImage(bo[lv][Math.floor(r() * bo[lv].length)], 0, -sz * 0.375, sz, sz * 0.75); g.restore(); }
    }
    t.needsUpdate = true;
  };
  draw(null); taiAnh('la-xanh').then((img) => draw(boLa(img, [6, 20, 5])));
  return (hedgeMat = new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: 0x1b3a1e, emissiveIntensity: 0.45 }));
}

export function buildRoom(room, center) {
  const group = new THREE.Group();
  group.position.copy(center);
  const color = new THREE.Color(room.color);
  const white = new THREE.Color(0xffffff);
  const obstacles = [];
  const garden = room.id === 'thu-thach';   // khu vườn: tường rào cây, trời mở, không trần
  const wallHex = new THREE.Color('#f2dfc2').lerp(color, 0.1).getStyle();
  const woodDark = vatLieu('go', [2, 1], { color: new THREE.Color(0xb48560).multiplyScalar(1.5), emissive: 0x6a4a30, emissiveIntensity: 0.9 });

  // sàn gỗ ván lặp theo mét (mỗi vòng ảnh ~2,4 m), có sàn nền để không hở mép
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 0.8, 0.3, 2 * HALF + 0.8), mat(0x6b4a30));
  floor.position.y = -0.15; group.add(floor);
  const floorWood = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF).rotateX(-Math.PI / 2),
    vatLieu('go', [7, 7], { color: new THREE.Color(0xffffff).lerp(color, 0.08).multiplyScalar(1.75), emissive: 0x5a3a1e, emissiveIntensity: 0.5 }));
  floorWood.position.y = 0.004; floorWood.visible = !garden; group.add(floorWood);

  // tường vữa có hạt (vườn thì tường rào cây)
  const wm = garden ? hedge() : vatLieuVua(wallHex, { lap: [5, 2.5], hat: 0.07, emissive: 0.22 });
  const walls = new THREE.Group(); group.add(walls);
  const wall = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); m.position.set(x, y, z); walls.add(m); };
  const T = 0.3, W = 2 * HALF + T;
  wall(W, 4.2, T, 0, 2.1, -HALF - T / 2);        // sau
  wall(T, 4.2, W, -HALF - T / 2, 2.1, 0);        // trái
  wall(T, 4.2, W, HALF + T / 2, 2.1, 0);         // phải
  const seg = (W - 3.2) / 2;                      // trước: chừa lối ra rộng 3,2
  wall(seg, 4.2, T, -(1.6 + seg / 2), 2.1, HALF + T / 2);
  wall(seg, 4.2, T, 1.6 + seg / 2, 2.1, HALF + T / 2);
  wall(3.2, 1.2, T, 0, 3.6, HALF + T / 2);

  // ván chân tường + dải bóng tối ở góc tường-sàn
  const skirting = new THREE.Group(); group.add(skirting); skirting.visible = !garden;
  const sk = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), woodDark); m.position.set(x, 0.08, z); skirting.add(m); };
  sk(2 * HALF, 0.05, 0, -HALF + 0.025); sk(0.05, 2 * HALF, -HALF + 0.025, 0); sk(0.05, 2 * HALF, HALF - 0.025, 0);
  sk(HALF - 1.7, 0.05, -(1.7 + (HALF - 1.7) / 2), HALF - 0.025); sk(HALF - 1.7, 0.05, 1.7 + (HALF - 1.7) / 2, HALF - 0.025);
  const shade = new THREE.Group(); group.add(shade);
  const sd = (len, x, z, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bongGoc(), transparent: true, depthWrite: false, opacity: garden ? 0.5 : 0.7 }));
    m.rotation.y = rot; m.position.set(x, 0.016, z); m.renderOrder = 1; shade.add(m);
  };
  sd(2 * HALF, 0, -HALF + 0.5, 0); sd(2 * HALF, -HALF + 0.5, 0, Math.PI / 2); sd(2 * HALF, HALF - 0.5, 0, -Math.PI / 2);
  sd(HALF - 1.7, -(1.7 + (HALF - 1.7) / 2), HALF - 0.5, Math.PI); sd(HALF - 1.7, 1.7 + (HALF - 1.7) / 2, HALF - 0.5, Math.PI);

  // trần: vữa kem, xà gỗ, giếng trời kính nhìn lên trời thật
  const ceiling = new THREE.Group(); group.add(ceiling); ceiling.visible = !garden;
  const skylight = new THREE.Group(); group.add(skylight); skylight.visible = !garden;
  { const cm = vatLieuVua('#f3e4c8', { lap: [4, 4], hat: 0.05, emissive: 0.75 });
    const SK = { x: 0, z: 1.6, s: 3.4 }, h = SK.s / 2;
    const strip = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), cm); m.position.set(x, 4.2, z); ceiling.add(m); };
    strip(2 * HALF, HALF + SK.z - h, 0, -HALF + (HALF + SK.z - h) / 2);                  // phía sau giếng trời
    strip(2 * HALF, HALF - SK.z - h, 0, SK.z + h + (HALF - SK.z - h) / 2);               // phía trước
    strip(HALF - h, SK.s, -(h + (HALF - h) / 2), SK.z); strip(HALF - h, SK.s, h + (HALF - h) / 2, SK.z);
    const beam = (w, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, d), woodDark); m.position.set(x, y, z); ceiling.add(m); };
    for (const z of [-6.0, -3.0, 0.0, 6.2]) beam(2 * HALF, 0.3, 0, 4.07, z);
    for (const x of [-h - 0.06, h + 0.06]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, SK.s + 0.24), woodDark); m.position.set(x, 4.05, SK.z); skylight.add(m); }
    for (const z of [SK.z - h - 0.06, SK.z + h + 0.06]) { const m = new THREE.Mesh(new THREE.BoxGeometry(SK.s + 0.24, 0.3, 0.12), woodDark); m.position.set(0, 4.05, z); skylight.add(m); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, SK.s), woodDark); bar.position.set(0, 4.22, SK.z); skylight.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(SK.s, 0.06, 0.06), woodDark); bar2.position.set(0, 4.22, SK.z); skylight.add(bar2);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(SK.s + 0.2, SK.s + 0.2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: vista(0), toneMapped: false })); sky.position.set(0, 4.45, SK.z); skylight.add(sky);
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bongSang(), color: 0xfff0cc, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false }));
    patch.position.set(0, 0.025, SK.z); skylight.add(patch);
  }

  // cửa sổ gỗ hai bên tường, nhìn ra trời và cây
  const windows = [];
  if (!garden) [[-HALF, Math.PI / 2, 1], [HALF, -Math.PI / 2, 0]].forEach(([x, ry, k]) => {
    const g = new THREE.Group(); g.position.set(x, 2.2, 1.6); g.rotation.y = ry; group.add(g); windows.push(g);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.7), new THREE.MeshBasicMaterial({ map: vista(1), toneMapped: false })); view.position.z = 0.01; g.add(view);
    const fr = (w, h, px, py, d = 0.14) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodDark); m.position.set(px, py, d / 2); g.add(m); };
    fr(2.6, 0.14, 0, 0.92); fr(2.6, 0.14, 0, -0.92); fr(0.14, 1.7, -1.22, 0); fr(0.14, 1.7, 1.22, 0); fr(0.05, 1.7, 0, 0, 0.08); fr(2.3, 0.05, 0, 0, 0.08);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.07, 0.3), woodDark); sill.position.set(0, -0.99, 0.15); g.add(sill);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false })); glass.position.z = 0.09; g.add(glass);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bongSang(), color: 0xfff0cc, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false }));
    pool.position.set(0, -2.17, 1.7); g.add(pool);
  });

  // lối ra: khung gỗ + bảng "Về sảnh" gỗ trên mặt tường trong
  const ex = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), woodDark); m.position.set(x, y, HALF - 0.1); group.add(m); };
  ex(0.24, 3.0, -1.72, 1.5); ex(0.24, 3.0, 1.72, 1.5); ex(3.68, 0.24, 0, 3.0);
  const exitSign = banGo([{ text: '← Về sảnh', size: 84, y: 82 }], 520, 150, 2.4);
  exitSign.rotation.y = Math.PI; exitSign.position.set(0, 3.62, HALF - 0.01); group.add(exitSign);

  // bảng tên phòng: tấm gỗ chữ sơn (giữ chữ tên + "Bản demo")
  const sign = new THREE.Group();
  { const nm = room.icon + ' ' + room.name;
    const plaque = banGo([
      { text: nm, size: Math.min(96, Math.floor(690 / ((room.name.length + 2) * 0.58))), y: room.demo ? 92 : 120 },
      ...(room.demo ? [{ text: 'Bản demo', size: 60, fill: '#ffd58a', y: 190 }] : []),
    ], 760, 250, 5.2);
    sign.add(plaque); }
  sign.position.set(0, 3.1, -HALF + 0.02); group.add(sign);

  // mặc định cho phòng demo: thảm vân, bệ đá xây, khối hình ở giữa (phòng riêng sẽ ẩn các phần này)
  const rugCv = document.createElement('canvas'); rugCv.width = rugCv.height = 256;
  { const g = rugCv.getContext('2d'), c1 = color.clone().lerp(white, 0.55).getStyle(), c2 = color.clone().lerp(white, 0.8).getStyle(), r = rnd(3);
    g.fillStyle = c2; g.beginPath(); g.arc(128, 128, 127, 0, 6.3); g.fill();
    g.strokeStyle = c1; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(128, 128, 92, 0, 6.3); g.stroke();
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 * r()})`; g.fillRect(r() * 256, r() * 256, 2, 2); } }
  const rugTex = new THREE.CanvasTexture(rugCv); rugTex.colorSpace = THREE.SRGBColorSpace;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.8, 36).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  rug.position.set(0, 0.02, OBJ_Z); group.add(rug);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.9, 20), vatLieu('daXay', [2, 1]));
  pedestal.position.set(0, 0.45, OBJ_Z); group.add(pedestal);
  const pbong = bongMem(2.8, 2.8, 0.5); pbong.position.y = -0.45 + 0.03; pedestal.add(pbong);
  const pedObstacle = { x: center.x, z: center.z + OBJ_Z, r: 0.95 };
  obstacles.push(pedObstacle);

  const shape = makeShape(room.shape, room.color);
  shape.position.set(0, 2.1, OBJ_Z); group.add(shape);

  const plants = []; // chậu cây mặc định: phòng có nội thất riêng có thể ẩn đi và đặt cây khác đúng chỗ
  for (const [x, z, c] of [[-6.6, -6.6], [6.6, -6.6], [-6.6, 4.8, 0x86efac], [6.6, 4.8, 0x86efac]]) {
    const p = plant(x, z, c); group.add(p.group); plants.push({ x, z, group: p.group });
    obstacles.push({ x: center.x + x, z: center.z + z, r: p.obstacle.r });
  }

  return {
    room, group, center: center.clone(), obstacles,
    // phòng có nội thất riêng (rooms3d/) được ẩn/thay các phần này. Khoá mới (2026-12-08): floorWood (sàn gỗ), walls, skirting, shade (bóng góc),
    // ceiling (trần + xà), skylight (giếng trời), windows (mảng 2 cửa sổ), garden (true = phòng vườn, đã tự bỏ trần/cửa sổ/sàn gỗ)
    parts: { shape, pedestal, rug, sign, floor, pedObstacle, plants, floorWood, walls, skirting, shade, ceiling, skylight, windows, garden },
    object: new THREE.Vector3(center.x, 0, center.z + OBJ_Z),
    exit: new THREE.Vector3(center.x, 0, center.z + HALF - 0.4),
    spawn: new THREE.Vector3(center.x, 0, center.z + 4.6),
    update(t) { shape.rotation.y = t * 0.8; shape.position.y = 2.1 + Math.sin(t * 1.6) * 0.1; },
  };
}

let sangTex = null;
function bongSang() { // vệt sáng mềm hình vuông mờ dần ở mép
  if (!sangTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sangTex = new THREE.CanvasTexture(cv);
  }
  return sangTex;
}
