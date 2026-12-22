import {mealDate,localMinute,plan} from '../kitchen.js';
import {messages} from '../i18n.js';
const lang=document.documentElement.lang,words=messages[lang];
const input=document.querySelector('#dinner'), list=document.querySelector('#starts');
input.value=localMinute(mealDate());
function update(){
  list.replaceChildren();
  const date=mealDate(input.value);
  const dishes=input.value&&date&&plan([{name:words.pasta,minutes:10},{name:words.eggs,minutes:8}],+date);
  input.setCustomValidity(dishes?'':words.late);
  if(!dishes){list.textContent=words.late;return;}
  for(const dish of dishes){
    const row=document.createElement('div'),time=document.createElement('time');
    time.dateTime=localMinute(new Date(dish.start));
    time.textContent=new Date(dish.start).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'});
    row.append(time,document.createTextNode(dish.name+' · '+dish.duration/60000+' '+words.minUnit));
    list.append(row);
  }
}
input.oninput=update;
input.form.addEventListener('submit',e=>{update();if(!input.reportValidity())e.preventDefault();});
update();
