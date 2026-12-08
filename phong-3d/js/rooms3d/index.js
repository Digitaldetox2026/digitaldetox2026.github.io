// Phòng nào có nội thất riêng (chạm vật thể thay vì khung chữ) thì khai báo ở đây. Thêm phòng = thêm một dòng.
import { createMindfulRoom } from './mindful-flow.js';
import { createTalkRoom } from './talk-corner.js';
import { createStonesRoom } from './stones-flow.js';
import { createGamesRoom } from './games-room.js';
import { createMechanismRoom } from './mechanism-room.js';
import { createHabitsRoom } from './habits-room.js';
import { createOffscreenRoom } from './offscreen-room.js';

export const ROOM_VARIANTS = {
  'chanh-niem': createMindfulRoom,
  'nhan-thuc': createTalkRoom,
  'thu-thach': createStonesRoom,
  // 4 phòng làm tiếp (2026-12-08): hàm trả về null thì phòng vẫn là "Bản demo" cũ
  'tro-choi': createGamesRoom,
  'hieu-co-che': createMechanismRoom,
  'thoi-quen': createHabitsRoom,
  'ngoai-man-hinh': createOffscreenRoom,
};
