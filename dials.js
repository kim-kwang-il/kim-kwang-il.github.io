// An optional twin-dial face. The duration range remains the sole editing control.
const copy={
  ko:['현재 시각','오른쪽 바늘을 돌려 시간을 맞추세요','남은 시간','시작까지','시간'],
  en:['Local time','Turn the right hand to set the timer','Time left','Starts in','hours'],
  ja:['現在時刻','右の針を回して時間を設定','残り時間','開始まで','時間'],
  es:['Hora local','Gira la aguja derecha para ajustar el tiempo','Tiempo restante','Empieza en','horas']
};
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
  if(timer)face+='<g id="hand"><path d="M-5 2L-2 -58H2L5 2Z"/><path fill="#e25321" d="M-4 -94h8v8l-4 4-4-4z"/></g>';
  else face+='<path id="hours" d="M-5 3h10v-52h-10z"/><path id="minutes" d="M-3 4h6v-65h-6z"/><path id="seconds" fill="#e25321" d="M-1 16h2v-99h-2z"/>';
  return '<div class="dial">'+face+'<circle r="11"/><circle r="4" fill="#eb5d29"/></svg></div>';
}
export function mountDials(){
  document.body.classList.add('classic');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content','#f6f5f0');
  const el=id=>document.getElementById(id);
  el('chef').hidden=true;
  const pair=document.createElement('div');
  pair.className='twins';
  pair.innerHTML='<div id="local" role="img">'+dial(false)+'</div><div id="countdown">'+dial(true)+'</div>';
  el('time').before(pair);
  const hint=document.createElement('p');
  hint.id='dial-help';
  el('time').after(hint);
  const scale=el('scale'),slider=el('duration');
  el('countdown').append(scale);
  slider.setAttribute('aria-describedby','dial-help');
  let last;
  function turn(e){
    const rect=scale.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    if(Math.hypot(x,y)<rect.width*.12)return;
    const pos=(Math.atan2(x,-y)*180/Math.PI+360)%360;
    // Keep the hand at the end stop when a drag crosses twelve.
    let value=pos;
    if(last!==undefined)value=last+((pos-last+540)%360-180);
    else if(pos<1.5)value=360;
    last=Math.min(360,Math.max(3,value));
    const seconds=Math.round(last/3)*30;
    if(+slider.value!==seconds){slider.value=seconds;slider.dispatchEvent(new Event('input'))}
  }
  scale.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();slider.focus({preventScroll:true});scale.setPointerCapture(e.pointerId);
    last=undefined;turn(e);
  };
  scale.onpointermove=e=>{if(scale.hasPointerCapture(e.pointerId))turn(e)};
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
    rotate('hand',seconds/(hours?240:10));
    if(el('countdown').dataset.hours!==String(hours)){
      el('countdown').dataset.hours=String(hours);
      el('countdown').querySelectorAll('text').forEach((n,i)=>n.textContent=(i||6)*(hours?4:10));
    }
    hint.textContent=state==='ready'?text[1]:(state==='waiting'?text[3]:state==='running'?text[2]:el('clock-state').textContent)+(hours?' · '+text[4]:'');
  };
}
