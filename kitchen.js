import {createTimer} from './timer.js';
export function suggest(duration,delta){
  return Math.min(3600000,Math.max(30000,Math.round(duration/30000+delta)*30000));
}
export function plan(rows,end,now=Date.now()){
  if(!Number.isFinite(end)||end-now>86400000||rows.length<2) return null;
  const dishes=rows.map(({name,minutes})=>({name:name.trim(),duration:minutes*60000,start:end-minutes*60000}));
  if(dishes.some(d=>!d.name||!Number.isInteger(d.duration/30000)||d.duration<30000||d.start<now))return null;
  return dishes.sort((a,b)=>a.start-b.start);
}
export function mealTimers(dishes){
  return dishes.map(d=>({...createTimer(d.name,d.duration,d.start),startAt:d.start}));
}
// Local kernel regression. Each rating supplies a proxy for preferred duration.
// Favor recent, similar trials. Limit changes to two 30-second ticks.
export function learn(records,key,ms,vote){
  const direction={long:-1,short:1,perfect:0};
  const delta=direction[vote];
  const samples=records.filter(r=>r.key===key&&Object.hasOwn(direction,r.vote)&&Math.abs(r.ms-ms)<=180000).slice(0,12);
  const count=1+samples.length;
  if(!delta||count<3)return {next:suggest(ms,delta),count};
  let sum=suggest(ms,delta),weight=1;
  samples.forEach((r,i)=>{
    const w=Math.exp(-0.5*((r.ms-ms)/90000)**2-i/5)*(r.vote==='perfect'?2:1);
    sum+=w*suggest(r.ms,direction[r.vote]);weight+=w;
  });
  const steps=Math.min(2,Math.max(1,Math.round(delta*(sum/weight-ms)/30000)));
  return {next:suggest(ms,delta*steps),count};
}

export function mealDate(value,now=Date.now()){
  if(!value)return new Date(now+3600000);
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return null;
  const date=new Date(value);
  if(!Number.isFinite(+date)||localMinute(date)!==value)return null;
  return date;
}
export function localMinute(date){
  return new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
