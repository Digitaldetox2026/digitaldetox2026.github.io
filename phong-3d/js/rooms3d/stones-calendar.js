// Lịch nhắc 14 ngày cho phòng Thử thách: tự sinh file .ics (iCalendar, RFC 5545) ngay trong trình duyệt, không gửi dữ liệu đi đâu.
// Phần sinh nội dung là hàm thuần (chạy được trong Node để kiểm thử); chỉ downloadIcs mới đụng tới trình duyệt.
// Giờ theo múi giờ Asia/Ho_Chi_Minh (UTC+7, không có giờ mùa hè) nên có kèm VTIMEZONE cho lịch nào cũng hiểu.

const CRLF = '\r\n';
const TZID = 'Asia/Ho_Chi_Minh';
const p2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
const enc = new TextEncoder();

/** Thoát ký tự đặc biệt của giá trị TEXT: \ ; , và xuống dòng. */
export const escText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Gập dòng quá 75 byte UTF-8: dòng tiếp theo bắt đầu bằng một dấu cách. Không cắt giữa một ký tự. */
export function fold(line) {
  const out = []; let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join(CRLF);
}

const stamp = (now) => `${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}T${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}Z`;
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ''));

/**
 * Dựng nội dung file .ics.
 * days: mảng ngày từ challenge.json ({day, title, minutes, why, steps}); start: Date (chỉ lấy ngày); hour, minute: giờ nhắc;
 * T: chữ (từ challenge.json mục room.calendar): { calName, summary "{n}" "{title}", descTail, alarm "{n}" "{title}" }.
 */
export function buildIcs({ days, start, hour, minute = 0, T, now = new Date() }) {
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//D-RESET//Thu thach 14 ngay//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${escText(T.calName)}`, `X-WR-TIMEZONE:${TZID}`,
    'BEGIN:VTIMEZONE', `TZID:${TZID}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:ICT', 'END:STANDARD', 'END:VTIMEZONE',
  ];
  days.forEach((day, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const at = `${ymd(date)}T${p2(hour)}${p2(minute)}00`;
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute + (day.minutes || 10));
    const endAt = `${ymd(end)}T${p2(end.getHours())}${p2(end.getMinutes())}00`;
    const v = { n: day.day, title: day.title };
    const desc = [day.why, ...(day.steps || []).map((s, k) => `${k + 1}. ${s}`), T.descTail].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', `UID:dreset-thuthach-${ymd(start)}-${p2(day.day)}@dreset.local`, `DTSTAMP:${stamp(now)}`,
      `DTSTART;TZID=${TZID}:${at}`, `DTEND;TZID=${TZID}:${endAt}`,
      `SUMMARY:${escText(fill(T.summary, v))}`, `DESCRIPTION:${escText(desc)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escText(fill(T.alarm, v))}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join(CRLF) + CRLF;
}

/** Tải file xuống máy (Blob + thẻ a). Chỉ chạy trong trình duyệt. */
export function downloadIcs(text, name = 'd-reset-thu-thach-14-ngay.ics') {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
