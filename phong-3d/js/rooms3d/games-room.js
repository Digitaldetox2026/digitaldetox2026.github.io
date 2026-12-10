// Phòng Trò chơi ('tro-choi'): "Phòng luyện chú ý" trong không gian 3D, hai góc chơi chạy thật:
//  1) Bàn tình huống (games-situations.js): 6 tình huống từ web, chạm tấm gỗ để chọn, Reset phản hồi nhẹ nhàng.
//  2) Đèn chú ý (games-lanterns.js): trò dừng lại trước khi chạm, khoảng 1 phút.
//  3) Nhìn lâu (games-look.js): ngắm một bức tranh nhiều chi tiết 60-120 giây rồi trả lời 3 câu (so với chính mình).
// Chữ ở data/games.json (tự tải ở đây). Lưu nhẹ trên máy: khoá "games.played" (đã chơi góc nào, không lưu điểm).
// Đối tượng phòng: busy, lighting, post, enter, leave, intro, update, setLite (giống rooms3d/talk-corner.js).
import { buildGamesProps } from './games-props.js';
import { createTableStation, TABLE_RESET } from './games-situations.js';
import { createLanternStation, RACK_RESET } from './games-lanterns.js';
import { createLookStation, LOOK_RESET } from './games-look.js';
import { createSeq } from './games-util.js';
import { load, save } from '../storage.js';

const KEY = 'games.played';

export function createGamesRoom(built, ctx) {
  const c = built.center;
  let ready = null;                 // { props, table, lanterns, look } sau khi tải xong chữ
  let at = 'table';                 // góc Reset đang đứng cạnh
  const played = load(KEY, { table: false, lanterns: false, look: false });
  let wantIntro = false;

  fetch('data/games.json').then((r) => { if (!r.ok) throw new Error('games'); return r.json(); }).then((data) => {
    const props = buildGamesProps({ built, ctx });
    const seqT = createSeq(), seqL = createSeq(), seqK = createSeq();
    const table = createTableStation({ built, ctx, data, seq: seqT, onPlayed: () => { played.table = true; save(KEY, played); table.setPlayed(true); } });
    const lanterns = createLanternStation({ built, ctx, data, seq: seqL, played: () => played.lanterns, onPlayed: () => { played.lanterns = true; save(KEY, played); lanterns.setPlayed(true); } });
    const look = createLookStation({ built, ctx, data, seq: seqK, onPlayed: () => { played.look = true; save(KEY, played); } });
    table.setPlayed(played.table); lanterns.setPlayed(played.lanterns);
    ready = { props, table, lanterns, look, seqT, seqL, seqK, data, lite: false };
    if (ctx.lite) props.setLite(true);
    if (wantIntro) intro();
  }).catch((e) => console.warn('Phòng Trò chơi: không tải được data/games.json', e));

  function intro() {
    if (!ready) { wantIntro = true; return; }
    ctx.say(ready.data.intro, 9000); ctx.mascot.play('point');
  }
  const stopAll = () => { if (!ready) return; ready.table.stop(false); ready.lanterns.stop(false); ready.look.stop(false); ready.seqT.clear(); ready.seqL.clear(); ready.seqK.clear(); };

  return {
    busy: () => !!ready && (ready.table.busy() || ready.lanterns.busy() || ready.look.busy()),
    // ánh sáng ấm, dịu như phòng chơi buổi chiều
    lighting: { hemi: 0.8, sky: 0xfff0dc, ground: 0x8f6f52, sun: 0.22, sunColor: 0xffe0b0 },
    /** Reset đứng cạnh góc đang chơi, quay mặt về phía người chơi. */
    post() {
      if (ready && ready.look.active()) at = 'look'; else if (ready && ready.lanterns.busy()) at = 'lanterns'; else if (ready && ready.table.active()) at = 'table';
      const p = at === 'look' ? LOOK_RESET : at === 'lanterns' ? RACK_RESET : TABLE_RESET;
      return { x: p.x, z: p.z, pose: 'idle', face: Math.atan2(ctx.player.x - (c.x + p.x), ctx.player.z - (c.z + p.z)) };
    },
    enter() { stopAll(); at = 'table'; },
    leave() { stopAll(); },
    intro,
    setLite(l) { if (ready) ready.props.setLite(l); },
    update(t, dt, isActive) {
      if (!ready) return;
      ready.props.update(t, isActive);
      if (!isActive) return;
      ready.seqT.update(dt); ready.seqL.update(dt); ready.seqK.update(dt);
      ready.table.update(dt, t); ready.lanterns.update(dt, t); ready.look.update(dt, t);
    },
  };
}
