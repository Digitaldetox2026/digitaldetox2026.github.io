// Sảnh: quảng trường lát đá ở giữa (hồ nước), 7 tòa nhà (mỗi phòng một tòa) xếp vòng tròn, cửa tự mở khi nhân vật lại gần.
// Hình dựng nằm trong js/sanh/ (nha.js, dat.js, cay.js, nuoc.js...); file này chỉ ráp lại và giữ hợp đồng với main.js.
import * as THREE from 'three';
import { buildValley } from './valley.js';
import { taoSan } from './sanh/dat.js';
import { taoNha } from './sanh/nha.js';

export const LOBBY_LIMIT = 14.4;   // nhân vật không đi xa hơn vòng này
const DOOR_OPEN_DIST = 6.5;
export { SUONG, SUONG_GAN, SUONG_XA } from './sanh/troi.js';
export { taiSanh } from './sanh/anh.js';

export function buildLobby(rooms) {
  const group = new THREE.Group();
  const obstacles = [];

  const valley = buildValley({ group, obstacles }); // địa hình, thác, hồ, cây, cỏ, ghế đá, trời
  taoSan(rooms, group);                             // sàn lát đá, lối đi viền màu phòng, tường đá thấp
  const { doors } = taoNha(rooms, group);           // 7 tòa nhà

  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 4), new THREE.MeshBasicMaterial({ color: 0xfbbf24, fog: false }));
  arrow.rotation.x = Math.PI; group.add(arrow);

  const start = new THREE.Vector3(-4, 0, 7.5);
  const dx = doors[0].pos.x - start.x, dz = doors[0].pos.z - start.z;

  return {
    group, doors, obstacles, start, valley,
    startHeading: Math.atan2(dx, dz),        // hướng mặt nhân vật
    startYaw: Math.atan2(-dx, -dz),          // góc camera (đứng sau lưng)
    update(t, dt, player, goalIdx = 0) {
      for (const d of doors) {
        const near = Math.hypot(d.pos.x - player.x, d.pos.z - player.z) < DOOR_OPEN_DIST;
        d.open += ((near ? 1 : 0) - d.open) * (1 - Math.exp(-dt * 4));
        d.left.rotation.y = -d.open * 1.75;
        d.right.rotation.y = d.open * 1.75;
      }
      const p = doors[goalIdx >= 0 ? goalIdx : 0].pos;
      arrow.visible = goalIdx >= 0;
      arrow.position.set(p.x * 1.25, 10.6 + Math.sin(t * 3) * 0.3, p.z * 1.25);
    },
  };
}
