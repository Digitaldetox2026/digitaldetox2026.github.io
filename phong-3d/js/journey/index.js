// Gom kho hành trình, lời hẹn, hỏi lại, nhắc nghỉ và thung lũng lớn lên thành MỘT đối tượng: ctx.journey.
// main.js chỉ gọi: createJourney(...), journey.update(dt, t), journey.onLobby(), journey.setLite(on), journey.pointSpot(). Xem docs/3d-song/API_JOURNEY.md.
import * as store from './store.js';
import { createPromiseOffer } from './promise.js';
import { createCheckin } from './checkin.js';
import { createSessionTimer } from './session-timer.js';
import { taoVuonSong } from '../sanh/vuon-song.js';

/**
 * ctx: ctx của main.js. host: { zone(), started(), calm(), inSession() }.
 * calm() = đã bấm vào sảnh, không toàn cảnh/màn tối, không khung hay hội thoại đang mở.
 */
export async function createJourney({ ctx, lobbyGroup, host }) {
  const data = await fetch('data/journey.json').then((r) => { if (!r.ok) throw new Error('journey.json'); return r.json(); });
  const q = new URLSearchParams(location.search);
  const grow = q.has('grow') ? Math.max(0, Number(q.get('grow')) || 0) : null;   // ?grow=12: giả số hạt để xem thung lũng (không ghi vào máy)
  const timerSecs = Math.max(5, Number(q.get('timer')) || 600);

  const vuon = taoVuonSong(lobbyGroup);
  const growthNow = () => (grow != null ? grow : store.growth());
  let seen = grow != null ? store.stageOf(grow) : (store.getMeta('seenStage') ?? 0);
  let sinceLobby = 0, pointT = 0, pointStage = 0;
  vuon.setStage(seen, true);

  const promise = createPromiseOffer({ ctx, data });
  const checkin = createCheckin({ ctx, data, host, vuon });
  const timer = createSessionTimer({ ctx, data, host, secs: timerSecs });

  /** Thung lũng có bậc mới: hiện dần và nhờ Reset chỉ tay (chỉ khi đang ở sảnh và yên ắng). */
  function reveal() {
    const target = store.stageOf(growthNow());
    if (target <= seen) return;
    const first = seen === 0;
    seen = target; if (grow == null) store.setMeta('seenStage', seen);
    vuon.setStage(seen, false);
    const info = data.vuon.stages[seen - 1];
    pointStage = seen; pointT = 9;
    ctx.mascot.play('point');
    ctx.say(first ? `${data.vuon.intro} ${info.say}` : info.say, 11000);
  }

  const api = {
    data, store, vuon,
    /** Reset hỏi lời hẹn cuối phòng. Trả về Promise<{status, promise?}>. */
    offerPromise: (roomId, opts) => promise(roomId, opts),
    /** Tạo lời hẹn không qua hội thoại (vd. phòng Thói quen vừa ghép xong "Nếu... thì..."). Không trùng lời đang mở. */
    makePromise: (o) => {
      const text = o.text || `Nếu ${o.ifText}, thì ${o.thenText}.`, had = store.getPromises().some((x) => x.status === 'open' && x.room === o.room && x.text === text);
      const p = store.makePromise(o); if (!had) store.addEvent('promise-made', o.room);
      return p;
    },
    addEvent: (type, room, extra) => store.addEvent(type, room, extra),
    setSuggested: (ids) => store.setSuggested(ids),
    getSuggested: () => store.getSuggested(),
    growth: growthNow,
    stage: () => store.stageOf(growthNow()),
    setLite: (on) => vuon.setLite(on),
    /** Toạ độ {x, z} chỗ vừa mọc (main.js dùng làm mục tiêu cho Reset), hoặc null. */
    pointSpot: () => (pointT > 0 ? vuon.spot(pointStage) : null),
    /** main.js gọi mỗi lần đứng ở sảnh (vào sảnh, từ phòng về): đếm để chờ vài giây rồi báo bậc mới. */
    onLobby: () => { sinceLobby = 0; },
    update(t, dt) {
      vuon.update(t, dt);
      timer.update(dt);
      checkin.update(dt);
      if (pointT > 0) pointT -= dt;
      if (host.zone() === 'lobby' && host.calm()) {
        sinceLobby += dt;
        if (sinceLobby > 3.5 && grow == null && store.stageOf(growthNow()) > seen) reveal();
      } else sinceLobby = 0;
    },
  };
  return api;
}
