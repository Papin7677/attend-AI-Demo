/** Date helpers. All "now" values come from the simulated clock in the server store. */

export const HOUR = 3600_000;
export const DAY = 24 * HOUR;

export function ymd(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function weekday(t: number): number {
  const w = new Date(t).getDay();
  return w === 0 ? 7 : w; // 1 = Monday … 7 = Sunday
}

export function at(t: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(t);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export function hm(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayLabel(t: number): string {
  const d = new Date(t);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function dateTime(t: number): string {
  return `${dayLabel(t)}, ${hm(t)}`;
}

export function dateLabelFromYmd(s: string): string {
  const [y, m, d] = s.split('-').map(Number);
  return dayLabel(new Date(y, m - 1, d, 12).getTime());
}

/** Previous school days (Mon–Fri) before the given time, newest first. */
export function pastSchoolDays(t: number, n: number): number[] {
  const out: number[] = [];
  let d = t - DAY;
  while (out.length < n) {
    const w = weekday(d);
    if (w <= 5) out.push(d);
    d -= DAY;
  }
  return out;
}

export function age(birth: string, now: number): number {
  const [y, m, d] = birth.split('-').map(Number);
  const n = new Date(now);
  let a = n.getFullYear() - y;
  if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--;
  return a;
}

export function duration(ms: number): string {
  if (ms <= 0) return '0 min';
  const h = Math.floor(ms / HOUR);
  const m = Math.floor((ms % HOUR) / 60000);
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}
