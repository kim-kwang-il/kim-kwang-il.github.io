export const MAX_DURATION = 86400000;
export const MAX_TIMERS = 12;
export function validDuration(ms) {
  return Number.isSafeInteger(ms) && ms >= 1000 && ms <= MAX_DURATION && ms % 1000 === 0;
}
export function remaining(timer, now = Date.now()) {
  if(timer.startAt>now)return timer.startAt-now;
  return timer.status === 'running' ? Math.max(0, timer.endsAt - now) : timer.remainingMs;
}
export function createTimer(label, durationMs, now = Date.now(), id = crypto.randomUUID()) {
  if (!validDuration(durationMs)) throw Error('Invalid duration');
  return {id, label:String(label).trim().slice(0,60), durationMs, remainingMs:durationMs, endsAt:now+durationMs, status:'running', createdAt:now};
}
export function reconcile(timers, now = Date.now()) {
  const finished = [];
  const next = timers.map(t => {
    if (t.status !== 'running' || t.endsAt > now) return t;
    finished.push(t.id);
    return {...t, status:'done', remainingMs:0, endsAt:null};
  });
  return {timers:next, finished};
}
export function pauseTimer(t, now = Date.now()) {
  if (t.status !== 'running') return t;
  const left = remaining(t, now);
  return left > 0 ? {...t, status:'paused', remainingMs:left, endsAt:null} : {...t,status:'done',remainingMs:0,endsAt:null};
}
export function resumeTimer(t, now = Date.now()) {
  if (t.status !== 'paused' || t.remainingMs <= 0) return t;
  return {...t,startAt:null,status:'running',endsAt:now+t.remainingMs};
}
export function resetTimer(t) {
  return {...t,startAt:null,status:'paused',remainingMs:t.durationMs,endsAt:null};
}
export function restartTimer(t, now = Date.now()) {
  return {...t,startAt:null,status:'running',remainingMs:t.durationMs,endsAt:now+t.durationMs};
}
export function formatTime(ms) {
  const total = Math.ceil(Math.max(0,ms)/1000);
  const h = Math.floor(total/3600), m = Math.floor(total%3600/60), s = total%60;
  const pad = n => String(n).padStart(2,'0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
export function validTimer(t) {
  return !!t && typeof t.id === 'string' && typeof t.label === 'string' && t.label.length <= 60 &&
    validDuration(t.durationMs) && Number.isFinite(t.remainingMs) && t.remainingMs >= 0 && t.remainingMs <= t.durationMs &&
    ['running','paused','done'].includes(t.status) &&
    (t.status === 'running' ? Number.isFinite(t.endsAt) : t.endsAt === null);
}
export function extendTimer(t, now=Date.now()) {
  if(t.status==='done'||remaining(t,now)<=0||t.durationMs+30000>MAX_DURATION) return t;
  return {...t,durationMs:t.durationMs+30000,remainingMs:t.remainingMs+30000,
    endsAt:t.status==='running'?t.endsAt+30000:null};
}
