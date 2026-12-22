import {validDuration} from './timer.js';
export function shareURL(origin,name,duration) {
  if(!validDuration(duration)) throw Error('Invalid duration');
  const url=new URL('/',origin);
  url.searchParams.set('timer','1');
  url.searchParams.set('seconds',String(duration/1000));
  url.searchParams.set('name',String(name).trim().slice(0,60) || 'Timer');
  return url.href;
}
export function parseShare(search) {
  const q=new URLSearchParams(search);
  if(q.get('timer')!=='1' || !/^\d{1,5}$/.test(q.get('seconds') || '')) return null;
  const duration=Number(q.get('seconds'))*1000, name=(q.get('name') || '').trim().slice(0,60);
  return validDuration(duration) && name ? {name,duration} : null;
}
