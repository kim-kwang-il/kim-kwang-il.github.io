import {track} from './metrics.js';
import {validDuration,formatTime} from './timer.js';
const KEY='daily-timer-recovery-v1', PRESETS='daily-timer-saved-v1';
const $=id=>document.getElementById(id);
function read(key,fallback) {try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}}
function write(key,value) {try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
export function initCommerce({tr,getSelection,start,notify}) {
  let saved=read(PRESETS,[]);
  saved=Array.isArray(saved)?saved.filter(p=>p && typeof p.name==='string' && p.name.length<=60 && validDuration(p.duration)).slice(0,50):[];
  let pendingSelection=null;const pro=false,config=null;
  function render() {
    $('pro-action').textContent=pro?tr('proActive'):'Pro';
    $('saved-hint').textContent=pro?tr('proBenefit'):tr('savedHint');
    const list=$('saved-list');list.replaceChildren();
    for(const p of saved) {
      const row=document.createElement('div');row.className='saved-row';
      const run=document.createElement('button');run.type='button';run.className='secondary-button';
      const name=document.createElement('span');name.textContent=p.name;
      const time=document.createElement('span');time.textContent=formatTime(p.duration);run.append(name,time);
      run.onclick=()=>start(p.name,p.duration,p.art);
      const remove=document.createElement('button');remove.type='button';remove.className='secondary-button';remove.textContent='×';
      remove.setAttribute('aria-label',tr('remove'));remove.onclick=()=>{saved=saved.filter(x=>x!==p);write(PRESETS,saved);render();};
      row.append(run,remove);list.append(row);
    }
    $('purchase-area').hidden=pro || !config?.checkout;
    $('restore-form').hidden=pro;
    $('pro-status').textContent=pro?tr('proActive'):!config?.checkout?tr('proUnavailable'):'';
  }
  $('save-preset').onclick=()=>{
    if(saved.length >= (pro?50:2)) {if(!pro)track('free_limit');notify(tr('saveLimit'));return;}
    pendingSelection=getSelection();
    if(!pendingSelection) return;
    $('preset-name').value=pendingSelection.name;
    $('preset-duration').textContent=formatTime(pendingSelection.duration);
    $('save-dialog').showModal();
  };
  $('save-close').onclick=()=>$('save-dialog').close();
  $('save-form').onsubmit=e=>{
    e.preventDefault();const name=$('preset-name').value.trim();
    if(!name || !pendingSelection || saved.length>=(pro?50:2)) return;
    saved.push({name:name.slice(0,60),duration:pendingSelection.duration,art:pendingSelection.art});write(PRESETS,saved);track('preset_saved');
    $('save-dialog').close();render();notify(tr('saved'));
  };
  $('pro-action').parentElement.hidden=true;document.addEventListener('daily-language',render);render();
}
