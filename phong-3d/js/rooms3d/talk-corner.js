// Phòng Nhận thức trong không gian: chạm ghế bành -> camera hạ thấp, Reset ngồi ghế đối diện và hỏi chuyện
// (bộ câu hỏi hội thoại ở rooms/likert.js, cách tính điểm không đổi). Kết quả: gợi ý hiện thành biển chỉ đường trong phòng.
import { buildTalkProps, SEAT_P, SEAT_R, signSpots } from './talk-props.js';
import { createSignposts } from './signposts.js';
import { createCompare } from './talk-compare.js';
import { buildBook } from './talk-book.js';
import { openLikert, RETEST_KEY } from '../rooms/likert.js';
import { retestIsDue, dayLabel } from '../rooms/likert-journey.js';
import { load } from '../storage.js';

export function createTalkRoom(built, ctx) {
  const c = built.center;
  const room = ctx.data.rooms.rooms.find((r) => r.id === 'nhan-thuc');
  let noteIn = -1;    // đếm ngược (giây) tới lúc Reset nhắc ngày hẹn làm lại (sau khi nói xong câu chào của phòng)
  let startIn = -1;   // đếm ngược (giây) cho tới khi Reset ngồi xong và bắt đầu hỏi

  const props = buildTalkProps({ built, ctx, on: { sit } });
  const seat = { seat: { x: c.x + SEAT_P.x, z: c.z + SEAT_P.z }, yaw: props.seatYaw };
  const signs = createSignposts({
    group: built.group, picker: ctx.picker, rooms: ctx.data.rooms.rooms, spots: signSpots, faceTo: SEAT_P,
    onGo: (id) => ctx.goto(id, { open: true }),
  });
  const compare = createCompare({ group: built.group });
  const book = room.book ? buildBook({ built, ctx, book: room.book }) : null;   // cuốn cẩm nang trên bục đọc (talk-book.js)
  const seated = () => ctx.sitting === seat;

  /** Đã hẹn làm lại sau 14 ngày: tới hẹn thì nhắc nhẹ, chưa tới thì cho biết ngày hẹn (làm sớm cũng được). */
  function retestNote() {
    const rt = load(RETEST_KEY), RJ = ctx.data.likert.journey.retest;
    return rt && rt.due ? (retestIsDue(rt) ? RJ.due : RJ.pending.replace('{date}', dayLabel(rt.due))) : null;
  }

  function sit() {
    noteIn = -1;
    ctx.visit('nhan-thuc');
    const wasSeated = seated();
    if (!wasSeated) ctx.sitAt(seat);
    ctx.mascot.play('nod');
    startIn = wasSeated ? 0.5 : 1.8;  // chờ Reset đi tới ghế và ngồi rồi mới hỏi
  }

  function talk() {
    openLikert(ctx, { signposts: signs, compare });
  }

  return {
    busy: () => false,
    // ánh sáng ấm, dịu như phòng khách buổi chiều
    lighting: { hemi: 0.85, sky: 0xfff1de, ground: 0x9a7552, sun: 0.3, sunColor: 0xffe2b8 },
    /** Reset chờ cạnh ghế của mình; khi người chơi ngồi thì Reset ngồi ghế đối diện, quay mặt về phía họ. */
    post() {
      if (seated()) return { x: SEAT_R.x, z: SEAT_R.z, pose: 'chair', face: Math.atan2(SEAT_P.x - SEAT_R.x, SEAT_P.z - SEAT_R.z) };
      const x = SEAT_R.x + 1.4, z = SEAT_R.z + 1.0;
      return { x, z, pose: 'idle', face: Math.atan2(-x, 3 - z) };
    },
    enter() { signs.hide(); compare.hide(); startIn = -1; noteIn = retestNote() ? 9.6 : -1; },
    leave() { signs.hide(); compare.hide(); startIn = -1; noteIn = -1; },
    update(t, dt, isActive) {
      props.update(t); signs.update(dt); compare.update(dt); if (book) book.update(t, dt);
      if (!isActive) return;
      props.setChairTag(!seated());
      if (noteIn > 0) { noteIn -= dt; if (noteIn <= 0) { noteIn = -1; if (!seated()) { const n = retestNote(); if (n) ctx.say(n, 9000); } } }
      if (startIn > 0) { startIn -= dt; if (startIn <= 0) { startIn = -1; if (seated()) talk(); } }
    },
  };
}
