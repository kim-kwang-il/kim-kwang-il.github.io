import {mountDials} from './dials.js?v=24';
import {showChef} from './pixel.js';
import {createChime} from './chime.js?v=23';
import {mealDate,localMinute,plan,mealTimers,learn} from './kitchen.js';
import {track,initMetrics} from './metrics.js';
import {shareURL,parseShare} from './share.js';
import {initCommerce} from './commerce.js';
import {messages} from './i18n.js?v=18';
import {extendTimer,MAX_TIMERS,validDuration,validTimer,remaining,createTimer,reconcile,pauseTimer,resumeTimer,resetTimer,restartTimer,formatTime} from './timer.js';

const $ = id => document.getElementById(id);
const presets = [{id:'pasta',minutes:10},{id:'tea',minutes:3},{id:'eggs',minutes:8},{id:'rice',minutes:20},{id:'focus',minutes:25},{id:'cooking',minutes:10},{id:'break',minutes:5},{id:'laundry',minutes:45}];
const paths = {
  pasta:'<path d="M2 13h20q-1 6-8 7h-4q-7-1-8-7ZM9 21h6M6 13V8q0-3 3-3h12M9 13V9q0-2 2-2h10M12 13V9h4"/>',
  tea:'<path d="M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2M9 8v4l-2 2v2h4v-2l-2-2"/>',
  eggs:'<path d="M19.5 14.5a7.5 7.5 0 0 1-15 0C4.5 10 8 2 12 2s7.5 8 7.5 12.5Z"/><circle cx="12" cy="14" r="3.4"/>',
  rice:'<path d="M2 11h20q-1 7-8 8v2h-4v-2q-7-1-8-8ZM4 11q-1-4 3-4 0-3 3-2 2-4 5 0 4-1 4 3 2 0 1 3M9 9l1-1m4-1 1 1"/>',
  focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  cooking:'<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM2 11h20M7 8h10M10 5h4M4 14H2m20 0h-2"/>',
  break:'<path d="M3 9h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM17 10h2a3 3 0 0 1 0 6h-2M2 22h18M7 3v3m5-3v3"/>',
  laundry:'<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="14" r="5"/><path d="M8 6h1m3 0h4M8 14q2-2 4 0t4 0"/>',
  play:'<path d="m8 5 11 7-11 7z"/>',pause:'<path d="M8 5v14m8-14v14"/>',
  reset:'<path fill="none" d="M3.5 10a8.5 8.5 0 1 1 1.1 6.7M3.5 4.5V10H9"/>',
  remove:'<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  bell:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
  empty:'<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6M5 5l-2 2"/>'
};
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
const STORAGE = 'daily-timer-v1';
let language='en', sound=true, timers=[], selected=null, draft='pasta', group='kitchen', toastTimeout, registration, editingIncoming=false;
const tr = key => messages[language][key] || messages.en[key] || key;
function readState() {
  try {
    const data=JSON.parse(localStorage.getItem(STORAGE) || '{}');
    language=Object.hasOwn(messages,data.language) ? data.language : 'en';
    sound=typeof data.sound==='boolean' ? data.sound : true;
    timers=Array.isArray(data.timers) ? data.timers.filter(validTimer).slice(0,MAX_TIMERS) : [];
    timers=reconcile(timers).timers;
  } catch {language='en';sound=true;timers=[];}
}
function save() {
  try {localStorage.setItem(STORAGE,JSON.stringify({language,sound,timers}));} catch {}
}
function toast(message) {
  (document.querySelector('dialog[open]')||document.body).append($('toast'));
  $('toast').textContent=message;
  $('toast').classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),3000);
}
const chimes=createChime(()=>toast(tr('soundBlocked')));
function unlockAudio() { if(sound) chimes.prepare(); }
function chime() { if(sound) chimes.play(); }
function labelFor(t) {return presets.some(p=>p.id===t.presetId) ? tr(t.presetId) : t.label;}
function current() {return timers.find(t=>t.id===selected);}
function localize() {
  document.documentElement.lang=language;
  document.querySelectorAll('.guides-link').forEach(link=>link.href='/guides/'+language+'/index.html');
  document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));
  document.querySelectorAll('[data-i18n-label]').forEach(el=>el.setAttribute('aria-label',tr(el.dataset.i18nLabel)));
  $('settings-close').setAttribute('aria-label',tr('close'));
  $('language').value=language;$('language').setAttribute('aria-label',tr('language'));
  $('close-dialog').setAttribute('aria-label',tr('close'));
  $('custom-action').innerHTML=icon('plus');
  $('custom-action').append(document.createTextNode(tr('newTimer')));
  renderSound();renderNotifications();
  document.dispatchEvent(new Event('daily-language'));
}
function renderSound() {
  const b=$('sound-toggle');
  if($('test-sound')) $('test-sound').hidden=!sound;
  if(!sound) chimes.stop();
  b.innerHTML=icon(sound?'sound':'mute');
  b.setAttribute('aria-label',tr(sound?'soundOn':'soundOff'));
  b.title=tr(sound?'soundOn':'soundOff');
  b.setAttribute('aria-pressed',String(sound));
}
function renderNotifications() {
  const b=$('notify-action');
  let key='enableNotifications';
  if (!('Notification' in window)) key='unsupported';
  else if (Notification.permission==='granted') key='notificationsOn';
  else if (Notification.permission==='denied') key='notificationsDenied';
  b.textContent=tr(key);b.disabled=key!=='enableNotifications';
}
function alertFinished(t) {
  toast(tr('doneToast')+' · '+labelFor(t));
  if ('Notification' in window && Notification.permission==='granted') {
    const title=tr('notifyTitle'), options={body:labelFor(t),icon:'/icon-192.png',tag:t.id,silent:!sound};
    if (registration) registration.showNotification(title,options).catch(()=>{});
    else try {new Notification(title,options);} catch {}
  }
}
let adjusted=null;
const historyKey='daily-kitchen-v1';
let records=[];
try{const data=JSON.parse(localStorage.getItem(historyKey));if(Array.isArray(data))records=data.filter(r=>r&&validDuration(r.next)&&validDuration(r.ms)).slice(0,50);}catch{}
const preferred=p=>records.find(r=>r.key===p.id)?.next??p.minutes*60000;
const durationOf=p=>adjusted??preferred(p);
const waiting=t=>t?.startAt>Date.now();
function line(box,text){const el=document.createElement('div');el.textContent=text;box.append(el);}
function saveRecords(){
  try{localStorage.setItem(historyKey,JSON.stringify(records));}catch{}
  adjusted=null;render();
}
$('erase').onclick=()=>{records=[];saveRecords();};
function feedback(){
  const t=current();
  $('taste').hidden=!(t?.status==='done'&&['pasta','tea','rice','eggs','cooking'].includes(t.presetId)&&t.durationMs<=3600000);
  $('votes').replaceChildren();
  if(!$('taste').hidden){
    for(const key of ['short','perfect','long']){
      const b=document.createElement('button');b.className='secondary-button';b.textContent=tr(key);
      b.onclick=()=>{
        const {next,count}=learn(records,t.presetId,t.durationMs,key);
        records=[{key:t.presetId,ms:t.durationMs,next,count,at:Date.now(),vote:key},...records].slice(0,50);
        timers=timers.filter(x=>x.id!==t.id);draft=t.presetId;selected=null;save();saveRecords();track('feedback_saved');toast(tr('nextTime')+' · '+formatTime(next));
      };$('votes').append(b);
    }
  }
  $('history').hidden=!records.length;$('records').replaceChildren();
  for(const r of records)line($('records'),new Date(r.at).toLocaleDateString(language)+' · '+tr(r.key)+' '+formatTime(r.ms)+' · '+tr(r.vote)+' → '+formatTime(r.next));
}
function addDish(p){
  const row=document.createElement('div');
  row.innerHTML='<label class="field"><span></span><input maxlength="60" required></label><label class="field"><span></span><input type="number" min="0.5" step="0.5" max="1440" required></label><button class="icon-button" type="button">×</button>';
  const [name,minutes]=row.querySelectorAll('input');
  row.querySelectorAll('span').forEach((el,i)=>el.textContent=tr(i?'minutes':'dish'));
  if(p){name.value=tr(p.id);minutes.value=p.example??preferred(p)/60000;}
  const remove=row.querySelector('button');remove.title=tr('remove');remove.onclick=()=>{row.remove();preview();};
  $('dishes').append(row);preview();
}
function preview(){
  const rows=[...$('dishes').children].map(row=>{const [a,b]=row.querySelectorAll('input');return {name:a.value,minutes:Number(b.value)};});
  const result=plan(rows,new Date($('serve').value).getTime());
  const box=$('timeline');box.replaceChildren();
  $('add-dish').disabled=rows.length>=MAX_TIMERS;
  if(rows.length+timers.length>MAX_TIMERS){line(box,tr('limit'));return null;}
  if(!result){line(box,rows.length<2?tr('addDish'):tr('late'));return null;}
  for(const d of result)line(box,new Date(d.start).toLocaleString(language,{weekday:'short',hour:'2-digit',minute:'2-digit'})+' · '+d.name);
  return result;
}
let guidedMeal=false;
function openMeal(example=false){
  guidedMeal=example;
  const date=mealDate(example?new URLSearchParams(location.search).get('serve'):null);
  $('serve').value=date?localMinute(date):'';
  $('dishes').replaceChildren();
  for(const p of [presets[0],presets[2]])addDish(example?{...p,example:p.minutes}:p);
  $('meal-dialog').showModal();
}
$('meal-open').onclick=()=>{unlockAudio();openMeal();};
$('add-dish').onclick=()=>addDish();
$('meal-form').oninput=preview;
$('meal-form').onsubmit=e=>{
  e.preventDefault();const result=preview();if(!result)return;
  unlockAudio();const batch=mealTimers(result);
  for(const t of batch){
    const match=presets.slice(0,4).find(p=>tr(p.id)===t.label);
    if(match)t.presetId=match.id;
  }
  timers.unshift(...batch);selected=batch[0].id;
  save();track('meal_scheduled');if(guidedMeal)track('guide_started');$('meal-dialog').close();render();$('queue-dialog').showModal();
};

$('original').onclick=()=>{adjusted=presets.find(p=>p.id===draft).minutes*60000;renderClock();};
const slider=$('duration');
slider.oninput=()=>{adjusted=Number(slider.value)*1000;renderClock();};
$('extend').onclick=()=>{const t=current();if(t)changeTimer(t.id,x=>extendTimer(x));};
$('another').onclick=()=>$('picker-dialog').showModal();
$('next').onclick=()=>$('queue-dialog').showModal();
function scale(seconds){
  if(slider.dataset.seconds===String(seconds))return;
  slider.dataset.seconds=seconds;slider.value=seconds;
  const ticks=$('ticks');ticks.replaceChildren();
  for(let i=-20;i<=20;i++){
    const n=seconds/30+i;
    if(n<1||n>120)continue;
    const mark=document.createElement('i');
    mark.style.left=(50+i*2.5)+'%';
    if(n%10===0&&Math.abs(i)<19)mark.textContent=n/2;
    if(!i)mark.className='needle';
    ticks.append(mark);
  }
}
const showDials=new URLSearchParams(location.search).get('theme')==='classic'?mountDials(()=>{if(sound)chimes.keyClick();}):null;
if(!showDials){
  let drag;
  $('scale').addEventListener('pointerdown',e=>{
    e.preventDefault();slider.focus();$('scale').setPointerCapture(e.pointerId);
    drag={x:e.clientX,start:Number(slider.value)};
  });
  $('scale').onpointermove=e=>{
    if(!drag)return;
    slider.value=drag.start+Math.round((drag.x-e.clientX)/(slider.clientWidth*.025))*30;
    slider.oninput();
  };
  $('scale').onlostpointercapture=()=>drag=null;
}
function renderPresets() {
  const ids=group==='kitchen'?['pasta','tea','eggs','rice']:['focus','cooking','break','laundry'];
  $('kitchen-tab').setAttribute('aria-pressed',String(group==='kitchen'));
  $('everyday-tab').setAttribute('aria-pressed',String(group==='everyday'));
  $('page-title').textContent=tr(group+'Title');
  $('page-intro').textContent=tr(group+'Intro');
  document.querySelector('.preset-hint').textContent=tr(group==='kitchen'?'exampleHint':'everydayHint');
  const box=$('presets');box.replaceChildren();
  for (const p of presets.filter(p=>ids.includes(p.id))) {
    const b=document.createElement('button');b.type='button';b.className='preset'+(!selected && draft===p.id?' selected':'');
    b.setAttribute('aria-pressed',String(!selected && draft===p.id));
    b.innerHTML=icon(p.id)+'<span class="preset-name"></span><span class="preset-duration"></span>';
    b.querySelector('.preset-duration').textContent=(preferred(p)===p.minutes*60000?p.minutes+' '+tr('minUnit'):tr('personal')+' '+formatTime(preferred(p)));
    b.setAttribute('aria-label',tr(p.id)+' · '+(preferred(p)===p.minutes*60000?p.minutes+' '+tr('minUnit'):tr('personal')+' '+formatTime(preferred(p))));
    b.querySelector('.preset-name').textContent=tr(p.id);
    b.onclick=()=>{adjusted=null;selected=null;draft=p.id;$('picker-dialog').close();render();};
    box.append(b);
  }
}
function actionButton(key,shape,fn) {
  const b=document.createElement('button');b.type='button';b.innerHTML=icon(shape);
  b.title=tr(key);b.setAttribute('aria-label',tr(key));
  b.onclick=()=>{unlockAudio();fn();};return b;
}
function changeTimer(id,fn) {
  timers=timers.map(t=>t.id===id?fn(t):t);save();render();
}
function toggleTimer(id) {
  changeTimer(id,t=>t.status==='running'?pauseTimer(t):t.status==='paused'?resumeTimer(t):restartTimer(t));
}
function removeTimer(id) {
  timers=timers.filter(t=>t.id!==id);
  if(selected===id) selected=null;
  save();render();
}
function renderList() {
  $('count').textContent=String(timers.length);$('count').hidden=!timers.length;
  $('queue-action').setAttribute('aria-label',tr('myTimers')+' · '+timers.length);
  $('clear-done').hidden=!timers.some(t=>t.status==='done');
  const list=$('timer-list');list.replaceChildren();
  if (!timers.length) {
    const empty=document.createElement('div');empty.className='empty-state';
    empty.innerHTML='<strong></strong><p></p>';
    empty.querySelector('strong').textContent=tr('emptyTitle');empty.querySelector('p').textContent=tr('emptyHint');
    list.append(empty);return;
  }
  for (const t of timers) {
    const card=document.createElement('div');card.className='timer-card'+(selected===t.id?' active':'');
    const title=document.createElement('button');title.type='button';title.className='timer-card-title';title.textContent=labelFor(t);
    title.onclick=()=>{selected=t.id;$('queue-dialog').close();render();};
    const time=document.createElement('div');time.className='timer-card-time';time.dataset.timeId=t.id;time.textContent=formatTime(remaining(t));
    const status=document.createElement('div');status.className='timer-card-status';status.textContent=waiting(t)?tr('until'):tr(t.status==='done'?'finished':t.status);
    const controls=document.createElement('div');controls.className='timer-controls';
    if(!waiting(t))controls.append(actionButton(t.status==='running'?'pause':t.status==='paused'?'resume':'restart',t.status==='running'?'pause':'play',()=>toggleTimer(t.id)));
    if(!waiting(t))controls.append(actionButton('reset','reset',()=>changeTimer(t.id,resetTimer)));
    controls.append(actionButton('remove','remove',()=>removeTimer(t.id)));
    card.append(title,time,status,controls);list.append(card);
  }
}
function renderClock() {
  const t=current(), p=presets.find(p=>p.id===draft) || presets[2];
  const ms=t?remaining(t):durationOf(p), duration=t?t.durationMs:ms;
  const formatted=formatTime(ms);
  if($('time').textContent!==formatted) $('time').textContent=formatted;
  $('time').classList.toggle('long',formatted.length>5);
  $('clock-state').textContent=tr(t?(t.status==='done'?'finished':t.status):'ready');
  $('clock-label').textContent=t?(waiting(t)?tr('until')+' · ':'')+labelFor(t):tr(p.id);
  $('main-action').hidden=waiting(t);
  $('clock').dataset.state=t?t.status:'ready';
  const faceState=waiting(t)?'waiting':$('clock').dataset.state;
  if(showDials)showDials(faceState,ms,language);
  else showChef(faceState,ms/duration,language,t?t.presetId:p.id);
  $('scale').hidden=!!t;
  $('ring').parentElement.hidden=!t||waiting(t);
  $('extend').hidden=!t||waiting(t)||t.status==='done'||duration>86370000;
  $('another').hidden=!t;
  $('another').setAttribute('aria-label',tr('newTimer'));
  $('choose-action').title=tr('chooseTimer');
  slider.setAttribute('aria-label',tr('editTime'));
  const learned=!t&&adjusted===null&&records.find(r=>r.key===p.id);
  $('reason').hidden=!learned;
  if(learned)$('basis').textContent=learned.count>=3?tr('model').replace('{n}',learned.count):tr('personal');
  if(!t){scale(ms/1000);slider.setAttribute('aria-valuetext',formatted);}
  const other=timers.filter(x=>x!==t&&x.status!=='paused').sort((a,b)=>remaining(a)-remaining(b))[0];
  $('next').hidden=!other;
  if(other)$('next').textContent=(waiting(other)?tr('until')+' · ':'')+labelFor(other)+'  ·  '+(other.status==='done'?tr('finished'):formatTime(remaining(other)))+'  ›';

  $('ring').style.width=(100*Math.max(0,Math.min(1,ms/duration)))+'%';
  const action=t?(t.status==='running'?'pause':t.status==='paused'?'resume':'restart'):'start';
  const actionKey=action+':'+language;
  if($('main-action').dataset.action!==actionKey) {
    $('main-action').dataset.action=actionKey;
    const face=$('main-keycap')||$('main-action');
    face.innerHTML=icon(action==='pause'?'pause':action==='restart'?'reset':'play');
    face.append(document.createTextNode(tr(action)));
  }
}
function render() {renderPresets();renderList();renderClock();feedback();}
function addTimer(label,ms,presetId) {
  if (timers.length>=MAX_TIMERS) {toast(tr('limit'));return false;}
  if (!validDuration(ms)) {toast(tr('invalid'));return false;}
  const t=createTimer(label,ms);
  if(presetId) t.presetId=presetId;
  timers.unshift(t);selected=t.id;save();render();track('timer_started');return true;
}
function tick() {
  let sounded=false;
  const due=timers.filter(t=>t.startAt&&t.startAt<=Date.now());
  if(due.length){
    due.forEach(t=>{delete t.startAt;if(t.endsAt>Date.now())track('timer_started');});save();render();
    const names=due.filter(t=>t.endsAt>Date.now()).map(labelFor);
    if(names.length){const msg=tr('cook')+' · '+names.join(', ');toast(msg);chime();sounded=true;
      if(registration&&'Notification' in window&&Notification.permission==='granted')registration.showNotification(msg,{silent:!sound}).catch(()=>{});
    }
  }
  const result=reconcile(timers);
  if(result.finished.length) {
    timers=result.timers;save();render();
    if(!sounded)chime();
    result.finished.forEach(()=>track('timer_finished'));
    result.finished.forEach(id=>{const t=timers.find(x=>x.id===id);if(t) alertFinished(t);});
  } else {
    renderClock();
    document.querySelectorAll('[data-time-id]').forEach(el=>{
      const t=timers.find(x=>x.id===el.dataset.timeId);
      if(t) el.textContent=formatTime(remaining(t));
    });
  }
}

$('main-action').onclick=()=>{
  unlockAudio();const t=current();
  if(t) toggleTimer(t.id);
  else {const p=presets.find(p=>p.id===draft) || presets[2];const learned=adjusted===null&&records.find(r=>r.key===p.id);
    if(addTimer(tr(p.id),durationOf(p),p.id)&&learned)track(learned.count>=3?'model_started':'personal_started');}
};
$('test-sound')?.addEventListener('click',chime);
$('sound-toggle').onclick=()=>{sound=!sound;if(sound)chime();save();renderSound();};
$('language').onchange=e=>{language=e.target.value in messages?e.target.value:'en';save();localize();render();};
$('clear-done').onclick=()=>{timers=timers.filter(t=>t.status!=='done');if(!current()) selected=null;save();render();};
$('notify-action').onclick=async()=>{
  if(!('Notification' in window)) return;
  try {await Notification.requestPermission();} catch {}
  renderNotifications();
};
function openCustom(prefill=null, incomingEdit=true) {
  unlockAudio();
  if(timers.length>=MAX_TIMERS) {toast(tr('limit'));return;}
  editingIncoming=!!prefill && incomingEdit;
  const seconds=prefill ? prefill.duration/1000 : 300;
  $('custom-name').value=prefill?.name || '';
  $('custom-hours').value=String(Math.floor(seconds/3600));
  $('custom-minutes').value=String(Math.floor(seconds%3600/60));
  $('custom-seconds').value=String(seconds%60);
  $('form-error').textContent='';$('custom-dialog').showModal();
}
$('choose-action').onclick=()=>$('picker-dialog').showModal();
$('picker-close').onclick=()=>$('picker-dialog').close();
$('queue-action').onclick=()=>$('queue-dialog').showModal();
$('queue-close').onclick=()=>$('queue-dialog').close();
$('settings-action').onclick=()=>$('settings-dialog').showModal();
$('settings-close').onclick=()=>$('settings-dialog').close();
$('custom-action').onclick=()=>{$('queue-dialog').close();openCustom();};
$('edit-time').onclick=()=>{
  const t=current(), p=presets.find(p=>p.id===draft);
  $('picker-dialog').close();
  if(t) openCustom({name:labelFor(t),duration:t.durationMs},false);
  else if(p) openCustom({name:tr(p.id),duration:durationOf(p)},false);
};
function switchGroup(next) {
  if(group===next) return;
  group=next; adjusted=null; selected=null; draft=next==='kitchen'?'pasta':'focus'; render();
}
$('kitchen-tab').onclick=()=>switchGroup('kitchen');
$('everyday-tab').onclick=()=>switchGroup('everyday');
$('close-dialog').onclick=()=>$('custom-dialog').close();
$('custom-form').onsubmit=e=>{
  e.preventDefault();
  const name=$('custom-name').value.trim();
  const ms=(Number($('custom-hours').value)*3600+Number($('custom-minutes').value)*60+Number($('custom-seconds').value))*1000;
  if(!name || !validDuration(ms)) {$('form-error').textContent=tr('invalid');return;}
  unlockAudio();
  if(addTimer(name,ms)) {
    $('custom-dialog').close();
    if(editingIncoming) {
      $('shared-timer').hidden=true;track(fromGuide?'guide_started':'shared_timer_started');
    }
    editingIncoming=false;
  }
};
window.addEventListener('storage',e=>{if(e.key===STORAGE){readState();if(!current()) selected=null;localize();render();}});
// A restored timer may not have had a user gesture on this page yet.
document.addEventListener('click',()=>{
  if(timers.some(t=>t.status==='running'))unlockAudio();
},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
readState();
selected=timers.find(t=>t.status==='running')?.id || null;
const requestedLanguage=new URLSearchParams(location.search).get('lang');
if(requestedLanguage && Object.hasOwn(messages,requestedLanguage)) {language=requestedLanguage;save();}
localize();render();
setInterval(tick,250);
if('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('/sw.js').then(r=>{registration=r;}).catch(()=>{});
}

initCommerce({
  tr,notify:toast,
  getSelection:()=>{
    const t=current();
    if(t) return {name:labelFor(t),duration:t.durationMs};
    const p=presets.find(p=>p.id===draft) || presets[2];
    return {name:tr(p.id),duration:durationOf(p)};
  },
  start:(name,duration)=>{unlockAudio();if(addTimer(name,duration)) $('queue-dialog').close();}
});

const incoming=parseShare(location.search);
const fromGuide=new URLSearchParams(location.search).get('source')==='guide';
const mealGuide=!incoming&&fromGuide&&new URLSearchParams(location.search).get('guide')==='meal';
if(mealGuide){
  openMeal(true);
  const clean=new URL(location.href);
  for(const key of ['source','guide','serve'])clean.searchParams.delete(key);
  history.replaceState(null,'',clean);
}
if(incoming) {
  $('shared-timer').hidden=false;
  if(fromGuide) {$('incoming-title').dataset.i18n='quickTimer';$('incoming-title').textContent=tr('quickTimer');}
  $('shared-description').textContent=incoming.name+' · '+formatTime(incoming.duration);
  $('shared-edit').onclick=()=>openCustom(incoming);
  $('shared-start').onclick=()=>{unlockAudio();if(addTimer(incoming.name,incoming.duration)) {$('shared-timer').hidden=true;track(fromGuide?'guide_started':'shared_timer_started');}};
  $('shared-dismiss').onclick=()=>$('shared-timer').hidden=true;
}
$('share-action').onclick=()=>{
  const t=current(), p=presets.find(p=>p.id===draft) || presets[2];
  const name=t?labelFor(t):tr(p.id), duration=t?t.durationMs:durationOf(p);
  const url=shareURL(location.origin,name,duration);
  $('share-link').value=url;
  $('share-close').setAttribute('aria-label',tr('close'));
  $('share-dialog').showModal();
};
$('share-close').onclick=()=>$('share-dialog').close();
$('share-copy').onclick=async()=>{
  try {await navigator.clipboard.writeText($('share-link').value);track('share_copied');toast(tr('linkCopied'));}
  catch {$('share-link').focus();$('share-link').select();}
};

initMetrics().then(()=>{if(incoming||mealGuide) track(fromGuide?'guide_opened':'share_opened');});
