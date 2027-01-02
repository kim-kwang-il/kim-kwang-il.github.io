// Short, original arcade effects. Times are milliseconds. Each layer sweeps
// between two frequencies, with a separate attack and decay for each impact.
const cues={
  tap:     [[0,49,870,580,.17]],
  open:    [[0,47,510,638,.15],[43,64,856,870,.16]],
  back:    [[0,70,720,390,.14]],
  select:  [[0,52,810,850,.17],[45,92,1210,1190,.16]],
  start:   [[0,65,365,620,.22],[58,72,740,755,.21],[123,135,1100,1110,.19]],
  pause:   [[0,62,690,636,.20],[58,119,455,337,.17]],
  resume:  [[0,62,515,590,.18],[52,108,930,980,.21]],
  restart: [[0,65,410,810,.2],[57,57,614,684,.17],[108,144,1220,1240,.18]],
  extra:   [[0,76,720,1050,.16],[64,108,1400,1330,.15]],
  adjust:  [[0,30,635,506,.11]],
  stop:    [[0,125,510,188,.18]],
  heart1:  [[0,104,508,895,.19]],
  heart2:  [[0,104,673,1192,.18]],
  heart3:  [[0,96,812,1395,.17],[84,137,1570,1670,.13]],
  tick:    [[0,43,836,566,.074],[1,17,1640,1030,.026]],
  tock:    [[0,47,708,488,.068],[1,18,1320,866,.026]],
  three:   [[0,86,702,710,.12]],
  two:     [[0,90,846,856,.135]],
  one:     [[0,120,1052,1068,.15]]
};
const rate=24000;
export function effectSamples(name){
  const layers=cues[name];
  const length=Math.max(...layers.map(([delay,ms])=>delay+ms));
  const data=new Float32Array(length*rate/1000);
  for(const [delay,ms,lo,hi,level] of layers){
    const count=ms*rate/1000,offset=delay*rate/1000;
    const soft=name==='tick'||name==='tock';
    let phase=0;
    for(let i=0;i<count;i++){
      const t=i/count;
      phase+=2*Math.PI*(lo+(hi-lo)*t)/rate;
      // Rounded pulse wave. Limited overtones keep tiny speakers from buzzing.
      const pulse=Math.sin(phase)+(soft ? .08 : .28)*Math.sin(3*phase)+(soft ? 0 : .13)*Math.sin(5*phase);
      const attack=Math.min(1,i/(rate*.002));
      const tail=Math.pow(1-t,soft?3:1.45);
      data[offset+i]+=level*attack*tail*pulse;
    }
  }
  return data;
}

const storageKey='daily-pixel-sound-v1';
export function mountGameSound(chimes,soundOn){
  const panel=document.getElementById('game-sound');
  const buttons=document.getElementById('effects-toggle');
  const seconds=document.getElementById('ticks-toggle');
  panel.hidden=false;
  const buffers=new Map();
  const voices=new Map();
  let lastSecond,owner,lastAdjustment=-Infinity,lastButton=-Infinity;

  function quiet(channel){
    for(const [source,kind] of voices){
      if(!channel||kind===channel){
        try{source.stop()}catch{}
        voices.delete(source);
      }
    }
  }
  function play(name,clock=false,preview=false){
    if(!soundOn()||document.hidden||!(clock?seconds:buttons).checked)return;
    const now=performance.now();
    if(clock&&!preview&&now-lastButton<200)return;
    if(!clock){
      if(name==='adjust'){
        if(now-lastAdjustment<55)return;
        lastAdjustment=now;
      }
      lastButton=now;
      quiet('clock');
    }
    try{
      // Never queue a missed beat while the browser is suspended.
      const ctx=chimes.effectContext(!clock||preview);
      if(!ctx||(!preview&&clock&&ctx.state!=='running'))return;
      if(ctx.state!=='running'){
        // Discard stale clicks instead of releasing them together on a later tap.
        quiet();
      }
      if(!buffers.has(name)){
        const pcm=effectSamples(name);
        const buffer=ctx.createBuffer(1,pcm.length,rate);
        buffer.getChannelData(0).set(pcm);
        buffers.set(name,buffer);
      }
      const source=ctx.createBufferSource();
      source.buffer=buffers.get(name);
      source.connect(ctx.destination);
      source.onended=()=>{voices.delete(source);source.disconnect()};
      if(voices.size>=4){
        const oldest=voices.keys().next().value;
        oldest.stop();
        voices.delete(oldest);
      }
      voices.set(source,clock?'clock':'button');
      source.start();
    }catch{} // UI feedback must not interrupt the countdown.
  }
  function refresh(){
    let prefs={};
    try{prefs=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
    buttons.disabled=seconds.disabled=!soundOn();
    buttons.checked=soundOn()&&prefs.buttons!==false;
    seconds.checked=soundOn()&&prefs.seconds!==false;
    if(!buttons.checked)quiet('button');
    if(!seconds.checked)quiet('clock');
  }
  function change(e){
    try{localStorage.setItem(storageKey,JSON.stringify({buttons:buttons.checked,seconds:seconds.checked}))}catch{}
    const clock=e.target===seconds;
    if(!e.target.checked)quiet(clock?'clock':'button');
    else play(clock?'tick':'select',clock,true);
  }
  panel.addEventListener('change',change);
  window.addEventListener('storage',e=>{if(e.key===storageKey)refresh()});
  document.addEventListener('visibilitychange',()=>{
    owner=null;
    if(document.hidden)quiet();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,summary');
    // These actions already have feedback tied to the result of the action.
    if(!b||b.disabled||b.matches(
      '#sound-toggle,#test-sound,#main-action,#chef,#extend,.preset,#shared-start,'+
      '#confirm-change,#custom-form .dialog-submit,#meal-form .dialog-submit,#saved-list .saved-row button:first-child'
    ))return;
    if(b.matches('#choose-action,#settings-action,#edit-time,#meal-open,#save-preset,summary'))play('open');
    else if(b.matches('.icon-button,#keep-current,#shared-dismiss'))play('back');
    else if(b.matches('#votes button,#save-form .dialog-submit,#kitchen-tab,#everyday-tab'))play('select');
    else play('tap');
  },true);
  document.getElementById('chef').addEventListener('pet',e=>play('heart'+e.detail));
  function clock(id,state,ms){
    const left=Math.ceil(ms/1000);
    if(state!=='running'||document.hidden||left<=0){
      if(owner)quiet('clock');
      owner=null;
      return;
    }
    if(id===owner&&left===lastSecond-1){
      play(left<=3?['','one','two','three'][left]:left%2?'tick':'tock',true);
    }
    lastSecond=left;
    owner=id;
  }
  return {refresh,play,clock,quiet};
}
