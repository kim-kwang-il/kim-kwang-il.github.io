// An optional twin-dial face. The duration range remains the sole editing control.
const copy={
  ko:['현재 시각','오른쪽 눈금을 누르거나 돌리세요','남은 시간','시작까지','시간','30초 줄이기','30초 늘리기'],
  en:['Local time','Tap or turn the right dial','Time left','Starts in','hours','Subtract 30 seconds','Add 30 seconds'],
  ja:['現在時刻','右の目盛りをタップかドラッグ','残り時間','開始まで','時間','30秒減らす','30秒増やす'],
  es:['Hora local','Toca o gira la esfera derecha','Tiempo restante','Empieza en','horas','Restar 30 segundos','Añadir 30 segundos']
};
const moreLabel={ko:'더보기',en:'More',es:'Más',ja:'その他'};
function dial(timer){
  const count=timer?6:12;
  let face='<svg viewBox="-100 -100 200 200" aria-hidden="true">';
  for(let i=0;i<60;i++){
    const big=i%5===0;
    face+='<path transform="rotate('+i*6+')" stroke="currentColor" stroke-width="'+(big?3:1.4)+'" d="M0 -94v'+(big?9:4)+'"/>';
  }
  for(let i=0;i<count;i++){
    const angle=2*Math.PI*i/count;
    face+='<text x="'+72*Math.sin(angle)+'" y="'+(6-72*Math.cos(angle))+'" text-anchor="middle">'+
      (timer?(i||6)*10:(i||12))+'</text>';
  }
  if(timer)face+='<circle id="minute-arc" r="97" fill="none" stroke="#dc501e" stroke-width="3" transform="rotate(-90)"/><g id="hand"><path d="M-5 2L-2 -58H2L5 2Z"/><path fill="#e25321" d="M-4 -94h8v8l-4 4-4-4z"/></g>';
  else face+='<path id="hours" d="M-5 3h10v-52h-10z"/><path id="minutes" d="M-3 4h6v-65h-6z"/><path id="seconds" fill="#e25321" d="M-1 16h2v-99h-2z"/>';
  const center=timer?'<circle r="17" fill="#131411"/><circle r="15" fill="#3b3c36" stroke="#696b60"/><path id="grip" d="M-2 -14h4v10h-4Z" fill="#ff793a"/>':'<circle r="11"/><circle r="4" fill="#eb5d29"/>';
  return '<div class="dial">'+face+center+'</svg></div>';
}
const rotated=matchMedia('(orientation: portrait)');
function mountStage(){
  const viewport=document.createElement('div'),stage=document.createElement('div');
  viewport.className='classic-viewport';
  stage.className='classic-stage';
  document.body.prepend(viewport);
  viewport.append(stage);
  stage.append(document.querySelector('.site-header'),document.querySelector('main.page'));
  stage.querySelector('.site-header').hidden=true;
}

// Keep the switch's hit area stationary as the cap travels.
function mountSwitch(key,sound){
  const cap=document.createElement('span');
  cap.id='main-keycap';
  key.append(cap);
  let release,at=0,contact=null,startedOn;
  const inside=e=>{
    const r=key.getBoundingClientRect();
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
  };
  function press(){
    clearTimeout(release);
    at=performance.now();
    key.classList.add('pressed');
  }
  function lift(){
    clearTimeout(release);
    release=setTimeout(()=>key.classList.remove('pressed'),Math.max(0,75-performance.now()+at));
  }
  key.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    contact=e.pointerId;
    startedOn=key.dataset.action;
    key.setPointerCapture(contact);
    press();
  };
  key.onpointermove=e=>{
    if(e.pointerId===contact)key.classList.toggle('pressed',inside(e));
  };
  key.onlostpointercapture=key.onpointercancel=()=>{contact=null;lift()};
  key.onkeydown=e=>{
    if(![' ','Enter'].includes(e.key))return;
    if(e.repeat){e.preventDefault();return}
    press();
  };
  key.onkeyup=key.onblur=lift;
  key.addEventListener('click',e=>{
    if(e.detail>0&&(!inside(e)||startedOn&&startedOn!==key.dataset.action)){
      e.preventDefault();e.stopImmediatePropagation();lift();return;
    }
    if(!key.classList.contains('pressed'))press();
    lift();
    try{navigator.vibrate?.(12)}catch{}
    sound();
  },true);
}

// Reuse the original buttons and their handlers in the compact controls dialog.
function mountMore(actions,el){
  const more=document.createElement('button');
  more.type='button';
  more.id='more-action';
  more.setAttribute('aria-haspopup','dialog');
  more.setAttribute('aria-controls','more-dialog');
  more.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg>';
  actions.append(more);

  const menu=document.createElement('dialog');
  menu.id='more-dialog';
  menu.setAttribute('aria-labelledby','more-title');
  menu.innerHTML=`
    <form method="dialog" class="dialog-heading">
      <h2 id="more-title"></h2>
      <button class="icon-button" id="more-close" data-i18n-label="close">×</button>
    </form>
    <div class="adjusters">
      <div class="trim-keys"><button id="less-time">−</button><span id="precise-time" aria-live="polite"></span><button id="more-time">+</button></div>
    </div>
    <div class="more-links"></div>`;
  document.body.append(menu);
  menu.querySelector('.adjusters').append(el('extend'));
  for(const [id,key] of [['queue-action','myTimers'],['meal-open','meal'],['settings-action','settings']]){
    const button=el(id);
    const label=document.createElement('span');
    label.dataset.i18n=key;
    button.removeAttribute('data-i18n');
    button.prepend(label);
    button.querySelector('svg')?.remove();
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>menu.close(),true);
    menu.querySelector('.more-links').append(button);
  }
  more.onclick=()=>{more.focus({preventScroll:true});menu.showModal()};
  menu.addEventListener('click',e=>{
    if(e.target!==menu)return;
    const r=menu.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close();
  });
  // The dish picker already offers another timer. Use this key only during a scheduled wait.
  el('another').dataset.i18n='newTimer';
  return {trim:menu.querySelector('.trim-keys'),minus:el('less-time'),plus:el('more-time'),more,readout:el('precise-time')};
}

export function mountDials(sound){
  document.body.classList.add('classic');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content','#f6f5f0');
  const el=id=>document.getElementById(id);
  el('chef').hidden=true;
  mountStage();
  mountSwitch(el('main-action'),sound);
  const pair=document.createElement('div');
  pair.className='twins';
  pair.innerHTML='<div id="local" role="img">'+dial(false)+'</div><div id="countdown">'+dial(true)+'</div>';
  el('time').before(pair);
  const hint=document.createElement('p');
  // Keep exact seconds and dial instructions available to assistive technology.
  el('time').className='sr-only';
  hint.id='dial-help';
  hint.className='sr-only';
  el('time').after(hint);
  const actions=el('main-action').parentElement;
  actions.prepend(document.querySelector('.display h1'));
  actions.after(el('reason'));
  const {trim,minus,plus,more,readout}=mountMore(actions,el);
  const scale=el('scale'),slider=el('duration');
  el('countdown').append(scale);
  slider.setAttribute('aria-describedby','dial-help');
  function adjust(seconds){
    const target=Math.min(+slider.max,Math.max(+slider.min,seconds));
    if(+slider.value===target)return;
    slider.value=target;
    slider.dispatchEvent(new Event('input'));
  }
  minus.onclick=()=>adjust(+slider.value-30);
  plus.onclick=()=>adjust(+slider.value+30);
  let last,rotation;
  function turn(e,tap){
    const rect=scale.getBoundingClientRect();
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
    // In portrait the stage is turned clockwise, so undo that rotation for input.
    const [x,y]=rotation?[dy,-dx]:[dx,dy];
    const radius=Math.hypot(x,y)/rect.width;
    if(radius<.1)return;
    const pos=(Math.atan2(x,-y)*180/Math.PI+360)%360;
    let value=pos;
    if(tap&&radius>=.29&&radius<=.41&&Math.abs(pos-Math.round(pos/60)*60)<8){
      value=Math.round(pos/60)*60||360;
    }else if(last!==undefined){
      value=last+((pos-last+540)%360-180);
    }else if(pos<1.5)value=360;
    last=Math.min(360,Math.max(3,value));
    adjust(Math.round(last/3)*30);
  }
  scale.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();slider.focus({preventScroll:true});scale.setPointerCapture(e.pointerId);
    last=undefined;rotation=rotated.matches;turn(e,true);
  };
  scale.onpointermove=e=>{
    if(scale.hasPointerCapture(e.pointerId)&&rotation===rotated.matches)turn(e,false);
  };
  scale.onlostpointercapture=()=>last=undefined;
  const rotate=(id,angle)=>el(id).setAttribute('transform','rotate('+angle+')');
  let previous;
  function localTime(){
    const d=new Date(),stamp=d.getHours()*3600+d.getMinutes()*60+d.getSeconds();
    if(stamp!==previous){
      rotate('seconds',stamp*6);rotate('minutes',stamp/10);rotate('hours',stamp/120);
      el('local').setAttribute('aria-label',(copy[document.documentElement.lang]||copy.en)[0]+' '+d.toLocaleTimeString());
      previous=stamp;
    }
    setTimeout(localTime,1000-d.getMilliseconds());
  }
  localTime();
  let lastDraw;
  return (state,ms,lang)=>{
    const seconds=Math.ceil(ms/1000),key=state+seconds+lang;
    if(key===lastDraw)return;
    lastDraw=key;
    const text=copy[lang]||copy.en;
    const hours=seconds>3600;
    const degrees=seconds/(hours?240:10);
    rotate('hand',degrees);
    rotate('grip',degrees);
    const length=2*Math.PI*97;
    el('minute-arc').setAttribute('stroke-dasharray',(length*degrees/360)+' '+length);
    trim.hidden=state!=='ready';
    if(!trim.hidden)readout.textContent=el('time').textContent;
    const title=moreLabel[lang]||moreLabel.en;
    if(more.getAttribute('aria-label')!==title){
      more.setAttribute('aria-label',title);
      el('more-title').textContent=title;
      el('extend').textContent=text[6];
    }
    minus.disabled=seconds<=+slider.min;
    plus.disabled=seconds>=+slider.max;
    minus.setAttribute('aria-label',text[5]);
    plus.setAttribute('aria-label',text[6]);
    if(el('countdown').dataset.hours!==String(hours)){
      el('countdown').dataset.hours=String(hours);
      el('countdown').querySelectorAll('text').forEach((n,i)=>n.textContent=hours?(i?i*4:"24h"):(i||6)*10);
    }
    hint.textContent=state==='ready'?text[1]:(state==='waiting'?text[3]:state==='running'?text[2]:el('clock-state').textContent)+(hours?' · '+text[4]:'');
  };
}
