// A single product calendar for the Persian local pilot. User-specific zones are a later migration.
export const ACTIVITY_ZONE = "Asia/Tehran";
const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: ACTIVITY_ZONE, year:"numeric",month:"2-digit",day:"2-digit" });
const DAY = 86400000;
export function calendarDay(value: Date | string): number {
  const parts = formatter.formatToParts(new Date(value));
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return Date.UTC(get("year"),get("month")-1,get("day")) / DAY;
}
export function activityStats(dates: (Date | string)[], now: Date | string) {
  const today = calendarDay(now);
  const days = [...new Set(dates.map(calendarDay).filter(d => d <= today))].sort((a,b)=>a-b);
  const active = new Set(days);
  const start = today - ((new Date(today*DAY).getUTCDay()+1)%7);
  const weekDays = Array.from({length:7},(_,i)=>active.has(start+i));
  let longestStreak = 0, run = 0, previous = -Infinity;
  for (const day of days) { run = day === previous+1 ? run+1 : 1; longestStreak = Math.max(longestStreak,run); previous=day; }
  const last = days.at(-1);
  const daysSinceLastPractice = last === undefined ? 0 : today-last;
  let streakCount = 0;
  if (last !== undefined && daysSinceLastPractice <= 1) {
    for(let d=last;active.has(d);d--) streakCount++;
  }
  return {streakCount,longestStreak,weeklyCompletedDays:weekDays.filter(Boolean).length,daysSinceLastPractice,weekDays};
}
