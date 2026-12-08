// BỘ VẬT LIỆU CHÂN THẬT DÙNG CHUNG cho sảnh và mọi phòng (theo skill "mo-hinh-3d-chan-that").
// Một chỗ duy nhất để: tải ảnh vân CC0 (world/assets/real/, nguồn ở NGUON_ANH.md), tạo vật liệu gỗ/đá/đất/ngói...,
// bóng mềm in dưới chân vật, hộp bo cạnh. Cần thêm loại vật liệu thì thêm vào bảng LOAI bên dưới, đừng viết lại ở file khác.
// Các hàm vẽ canvas và mặt nước có sẵn ở ./ve.js và ./nuoc.js (chép nguyên từ cảnh mẫu của skill).
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';
import { quang } from './ve.js';

const GOC = new URL('../../assets/real/', import.meta.url).href;
const anhCache = new Map();   // tên ảnh -> Promise<HTMLImageElement>
const loader = new THREE.ImageLoader();

/** Tải ảnh vân (tên không đuôi, vd. 'go'). Gọi nhiều lần chỉ tải một lần. */
export function taiAnh(ten) {
  if (!anhCache.has(ten)) anhCache.set(ten, loader.loadAsync(GOC + ten + '.webp'));
  return anhCache.get(ten);
}

/** Tải sẵn nhiều ảnh cùng lúc (gọi lúc dựng cảnh để vật liệu hiện ngay khi vào). */
export const taiTruoc = (ds) => Promise.all(ds.map(taiAnh));

/** Texture lát liền từ ảnh vân thật. lap = [ngang, dọc]. Ảnh chưa tải xong thì tự gắn khi xong. */
export function vanThat(ten, lap = [1, 1]) {
  const t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(lap[0], lap[1]);
  taiAnh(ten).then((img) => { t.image = img; t.needsUpdate = true; });
  return t;
}

// Bảng vật liệu: ảnh vân + độ nhám + màu nhuộm. roughness theo bảng trong references/canh-vat.md.
const LOAI = {
  go:      { anh: 'go',     roughness: 0.6,  color: 0xffffff },  // gỗ ván cũ (sàn, cửa, bàn)
  goToi:   { anh: 'go',     roughness: 0.55, color: 0x8a6a52 },  // gỗ sẫm (khung cửa, chân bàn)
  da:      { anh: 'da',     roughness: 0.95, color: 0xffffff },  // đá rêu
  daXay:   { anh: 'da-xay', roughness: 0.9,  color: 0xf2ece2 },  // tường/bậc đá xây
  vach:    { anh: 'vach',   roughness: 1,    color: 0xffffff },  // vách đá lớn (thác)
  dat:     { anh: 'dat',    roughness: 1,    color: 0xffffff },  // đất rừng
  loi:     { anh: 'loi',    roughness: 1,    color: 0xffffff },  // lối đất có lá
  ngoi:    { anh: 'ngoi',   roughness: 0.8,  color: 0xffffff },  // mái ngói đất nung
  sat:     { anh: 'sat',    roughness: 0.45, color: 0xffffff, metalness: 0.6 }, // sắt sơn sẫm
  vo:      { anh: 'vo',     roughness: 0.95, color: 0xffffff },  // vỏ cây
};

const matCache = new Map();
/**
 * Vật liệu chân thật theo tên trong bảng LOAI. lap = số lần lặp ảnh trên bề mặt (theo mét: ~1 lần mỗi 1-2 m).
 * Dùng chung vật liệu khi cùng loại + cùng lap (đỡ tốn máy). them = thuộc tính ghi đè (vd. { color: 0xd9c7a8 }).
 */
export function vatLieu(loai, lap = [1, 1], them = {}) {
  const k = loai + '|' + lap.join(',') + '|' + JSON.stringify(them);
  if (matCache.has(k)) return matCache.get(k);
  const d = LOAI[loai]; if (!d) throw new Error('vatLieu: chưa có loại ' + loai);
  const m = new THREE.MeshStandardMaterial({ map: vanThat(d.anh, lap), roughness: d.roughness, metalness: d.metalness || 0, color: d.color, ...them });
  matCache.set(k, m); return m;
}

/** Vật liệu trơn có hạt nhẹ (tường vữa, sơn, vải) vẽ bằng canvas: không bề mặt lớn nào một màu phẳng. */
export function vatLieuVua(mau = '#efe6d8', { roughness = 0.95, hat = 0.06, lap = [2, 2], emissive = 0.18 } = {}) {
  const k = 'vua|' + mau + '|' + roughness + '|' + hat + '|' + lap.join(',') + '|' + emissive;
  if (matCache.has(k)) return matCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = mau; g.fillRect(0, 0, 256, 256);
  let s = 12345; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${hat * r()})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(lap[0], lap[1]);
  const col = new THREE.Color(mau);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness, emissive: col, emissiveIntensity: emissive }); // tường trong nhà hay tối: emissive ~0,2
  matCache.set(k, m); return m;
}

/** Hộp bo cạnh (đồ gỗ, tủ, bàn, bậc). bo = bán kính bo (m), mặc định 1,5 cm. */
export const hopBo = (w, h, d, bo = 0.015, chia = 2) => new RoundedBoxGeometry(w, h, d, chia, Math.min(bo, w / 2, h / 2, d / 2));

let quangTex = null;
/** Bóng mềm in sẵn dưới chân vật (thay cho bóng đổ tính toán, nhẹ cho máy trường). Thêm mesh trả về vào group, y ~ 0,01. */
export function bongMem(rong, sau = rong, doDam = 0.45) {
  if (!quangTex) quangTex = quang(THREE, 'rgba(0,0,0,1)', 'rgba(0,0,0,0)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rong, sau).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: quangTex, transparent: true, opacity: doDam, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.position.y = 0.012; m.renderOrder = 1; return m;
}

// ÁNH SÁNG: không thêm HemisphereLight/DirectionalLight vào phòng (đèn trong three.js chiếu TOÀN cảnh, mọi phòng cộng dồn).
// Phòng chỉnh ánh sáng qua variant.lighting (main.js đổi đèn chung khi vào phòng); muốn đèn bàn/đèn ấm thì tối đa 1 PointLight
// có distance <= 12, chỉ bật (visible) khi đang ở phòng đó.
