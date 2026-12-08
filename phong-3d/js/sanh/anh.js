// Tải trước ảnh vân + mô hình đá cho sảnh (gọi MỘT lần ở main.js trước khi dựng sảnh) để các file dựng cảnh dùng ngay, không cần chờ.
// Ảnh lỗi thì thay bằng ô xám 8x8: cảnh vẫn dựng được (xấu hơn nhưng không hỏng).
import { taiAnh } from '../real/vatlieu.js';

export const A = {};          // tên -> ảnh (Image hoặc canvas)
export const DA = {};         // 'da-moc' | 'da-tang' -> [{p,n,uv,i}]
const DS_ANH = ['troi', 'dat', 'da', 'da-xay', 'vach', 'go', 'ngoi', 'vo', 'la-xanh', 'la-vang', 'duongxi', 'loi', 'da-moc', 'da-tang'];
const DS_JSON = ['da-moc', 'da-tang', 'duongxi'];
const GOC = new URL('../../assets/real/', import.meta.url).href;

function oXam() { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#8c8c84'; g.fillRect(0, 0, 8, 8); return c; }

export async function taiSanh() {
  await Promise.all([
    ...DS_ANH.map((t) => taiAnh(t).then((im) => { A[t] = im && im.width ? im : oXam(); }, () => { A[t] = oXam(); })),
    ...DS_JSON.map((t) => fetch(GOC + t + '.json').then((r) => r.json()).then((j) => { DA[t] = j; }, () => { DA[t] = []; })),
  ]);
}
