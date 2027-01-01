// One low-resolution scene. The real timer owns all time and progress.
const pad=document.getElementById('chef');
const ctx=pad.querySelector('canvas').getContext('2d');
const tall=matchMedia('(max-aspect-ratio: 1/2)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const labels={ko:'고양이 쓰다듬기',en:'Pet the cat',ja:'猫をなでる',es:'Acariciar al gato'};
const palette={
  x:'#101832', w:'#fff6d9', c:'#fffef7', t:'#e7bc92', o:'#ffaf49', d:'#d77831',
  k:'#562f37', r:'#fc6457', h:'#ff9a87', f:'#ffcd53', y:'#fff79c',
  a:'#7ad1bb', b:'#5492a0', g:'#214460', m:'#bdffdc', l:'#607eac', u:'#a7d4eb'
};
function box(x,y,w,h,color){
  ctx.fillStyle=palette[color]||color;
  ctx.fillRect(x,y,w,h);
}
function sprite(x,y,rows){
  rows.forEach((row,i)=>{
    for(let j=0;j<row.length;j++)if(row[j]!=='.')box(x+j,y+i,1,1,row[j]);
  });
}
const cat=[
  '.........xxxxxxx.........',
  '......xxxcccccccxxx......',
  '.....xcccccwcccccccx.....',
  '....xccccccwccccccwcx....',
  '....xwcccwcccccwcccwx....',
  '.....xwwwwwwwwwwwwwx.....',
  '...xx.xcccccccccccx.xx...',
  '..xwxxxwwwwwwwwwwwxxxwx..',
  '..xowwxxxxxxxxxxxxxwwox..',
  '..xohowwwooowooowwwohhx..',
  '..xooowwwwowwwowwwwooox..',
  '.xoowwwwwwwwwwwwwwwwwoox.',
  '.xowwwwwwwwwwwwwwwwwwwox.',
  'xowwwwwwwwwwwwwwwwwwwwwox',
  'xwwwwwwwwwwwwwwwwwwwwwwwx',
  'xwwwwwwwwwwwwwwwwwwwwwwwx',
  'xwwhhhwwwwwwkwwwwwwhhhwwx',
  '.xwwwwwwwwxwxwxwwwwwwwwx.',
  '.xtwwwwwwwwxxxwwwwwwwwtx.',
  '..xxtwwwwwwwwwwwwwwwtxx..',
  '....xxxtttttttttttxxx....',
  '....xowxrrrrrrrrrxwox....',
  '...xowwwxxrrrfrxxwwwox...',
  '...xowwwwwxxrxxwwwwwox...',
  '...xowwwwwwwxwwwwwwwox...'
];
const pot=[
  '..xxxxxxxxxxxxxxxxx..',
  'xxhccccccccccccchhhxx',
  'xrxxxxxxxxxxxxxxxxxrx',
  'xxrhccrrrrrrrrrrrkxxx',
  '..xrhhrrrrrrrrrrrkx..',
  '..xrhrrrrrrrrrrrrkx..',
  '..xrrrrrrrrrrrrrdkx..',
  '...xddddddddddddkx...',
  '....xxxxxxxxxxxxx....'
];
const star=['...y...','..yfy..','yyfffyy','.yfffy.','..fff..','.ff.ff.','.f...f.'];
const heart=['.rr.rr.','rhhrrrr','rhrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'];
const plant=['....gg..g...','..g.gmagaa.g','.gaagaaagmag','..bamabbgaa.','g..baaagab..','gma.gabgaaa.','.gabgbag..g.','..gbggag....','...xxxxxx...','..xllllllx..','..xuuuuuux..','...xlbbbx...','...xlbbbx...','....xxxx....'];
let phase,level,recipe,frame=0,pet=0,combo=0,lastTap=-Infinity,loop;

function dusk(inset){
  for(const [y,color] of [[0,'#192845'],[6,'#1d3053'],[12,'#253c65'],[17,'#304f7a'],[21,'#44628d'],[24,'#866f90'],[26,'#dc8e8e'],[29,'#ffb16d']])box(0,y,120,42-y,color);
  for(const [x,y] of [[4,7],[28,15],[9,18],[86,10],[74,6],[111,15],[101,3],[37,4],[52,1],[15,3]])box(x,y,1,1,'u');
  for(const [x,y] of [[22,8],[94,16],[108,6]])sprite(x,y,['.u.','uwu','.u.']);
  for(const [x,y] of [[-6,19],[21,24],[83,23],[103,18]]){
    box(x,y+3,22,1,'#7586ab');box(x+4,y+2,13,1,'#7586ab');box(x+7,y,6,2,'#7586ab');box(x+1,y+4,17,1,'#f7b398');
  }
  // Rooftops and warm kitchen windows.
  for(let i=0;i<16;i++){
    const top=24+(i*13%9);
    box(i*8,top,8,40-top,'#253b61');
    box(i*8+1,top-1,4,1,'#253b61');
    for(let j=0;j<3;j++)box(i*8+2+j*2,top+3,1,2,(i+j)%3?'l':'f');
  }
  box(0,34,120,8,'#162744');
  box(0,37,120,1,'x');box(0,38,120,1,'#ffcf8b');
  box(0,39,120,4,'#c67c58');box(0,43,120,3,'#74434a');
  for(let x=0;x<120;x+=12){box(x,40,6,1,'#db9563');box(x+7,44,3,1,'#58354a');}
  sprite(7+inset,25,plant);sprite(103-inset,25,plant);
}
function kitten(hop,love){
  const x=36,y=14-hop;
  sprite(x,y,cat);
  for(const eye of [6,17]){
    if(love)sprite(x+eye-1,y+13,['.xx.','x..x']);
    else if(phase==='paused'||phase==='waiting'||frame%22===17)box(x+eye-1,y+15,4,1,'x');
    else sprite(x+eye,y+13,['xx','xx','xx']);
  }
  for(const paw of [3,16])sprite(x+paw,36-hop,['.xxxx.','xwwwwx','xwwwtx','.xxxx.']);
  if(phase==='paused'||phase==='waiting')sprite(62,15,['uuuu','..u.','.u..','uuuu']);
}
function cooking(active,done){
  const heat=active||phase==='paused';
  box(64,38,22,3,'x');box(65,39,20,1,'l');
  if(active)for(let x=67;x<=81;x+=4)sprite(x,36-((frame+x)%2),['.f.','ror','rrr']);
  sprite(64,29,pot);
  if(done){
    const dish=recipe==='tea'?['..aa..mm...','.maamamaa..','aammmaaaaaa']:
      recipe==='eggs'?['..wwwww....','.wwffwwwww.','wwffffwwffw']:
      recipe==='rice'?['...ccccc...','.ccccccccw.','wcccccccccc']:
      ['....aama....','..ffraafff..','.fyffrrfyff.','ffrrfyfffrff'];
    sprite(69,30-dish.length,dish);
  }else{
    const lift=active?(frame%2)*(level+1):0;
    sprite(66,24-lift,['......xxxxx......','.....xllbbbx.....','..xxxxxxxgxxxxx..','.xhhhrrrrrrrrrdx.','xhhhhrrrrrrrrrrdx','xxxxxxxxxxxxxxxxx']);
  }
  if(heat||done){
    for(let i=0;i<level+1;i++){
      const n=active?(frame+2*i)%5:2;
      sprite(70+i*4+(n%2),17-n,['.u','u.','u.','.u']);
    }
  }
}
function paint(){
  if(!ctx)return;
  const active=phase==='running',done=phase==='done';
  const hop=reduced.matches?0:pet>0?[0,1,3,4,2][pet-1]:active&&frame%6<3?1:0;
  // A narrower frame magnifies the cooking scene on tall screens.
  const inset=tall.matches?14:0;
  if(ctx.canvas.width!==120-2*inset)ctx.canvas.width=120-2*inset;
  ctx.setTransform(1,0,0,1,-inset,0);
  dusk(inset);kitten(hop,pet||done);cooking(active,done);
  if(pet){
    for(let i=0;i<combo;i++)sprite(45+(2*i-combo+1)*9,3,heart);
  }else if(done){
    for(const [x,y] of [[34,6],[46,2],[58,6]])sprite(x,y,star);
  }
  if(done||(pet&&combo===3)){
    for(let i=0;i<16;i++)box(8+i*7,(13*i+frame*2)%30,1,2,['r','f','a','c'][i%4]);
  }
}
function animate(){
  clearTimeout(loop);
  if(document.hidden)return;
  paint();
  if(pet||(!reduced.matches&&(phase==='running'||phase==='ready'||(phase==='done'&&frame<16)))){
    loop=setTimeout(()=>{
      if(pet)pet=reduced.matches?0:pet-1;
      else frame++;
      animate();
    },pet?(reduced.matches?850:145):phase==='ready'?210:180);
  }
}
pad.onclick=()=>{
  const now=performance.now();
  combo=now-lastTap<1050?combo%3+1:1;
  lastTap=now;pet=5;animate();
};
document.addEventListener('visibilitychange',animate);
reduced.addEventListener?.('change',animate);
tall.addEventListener?.('change',paint);
export function showChef(state,ratio,language,preset){
  const label=labels[language]||labels.en;
  if(pad.getAttribute('aria-label')!==label)pad.setAttribute('aria-label',label);
  const stage=ratio>2/3?0:ratio>1/3?1:2;
  if(state===phase&&stage===level&&recipe===preset)return;
  if(state!==phase){frame=0;pet=0;}
  phase=state;level=stage;recipe=preset;animate();
}
