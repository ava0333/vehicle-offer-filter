'use strict';
const $ = id => document.getElementById(id);
const today = new Date();
const now = iso(new Date(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())));
const statuses = {all:'Все', match:'Подходят', review:'Проверить', skip:'Исключены', fav:'★ Избранное'};
const examples = [
 ['Mazda CX-5','155 л.с.','98 000 юаней',1],
 ['Volkswagen Tharu XR','110 hp','88,500 CNY',2],
 ['Hyundai Tucson','200 л.с.','94 000 юаней',4],
 ['Toyota Corolla','—','8.6万元',5],
 ['Hyundai Elantra','115马力','7.25万元',7],
 ['Audi A3','150 hp','108000 RMB',9],
 ['Geely Coolray','150 л.с.','95 000 юаней',15],
 ['Nissan Qashqai','144 hp','90 000 CNY',24],
 ['Changan UNI-Z','180 hp','105000 RMB',32],
 ['Haval Jolion','150 hp','85000–92000 CNY',36],
 ['Volkswagen T-Roc','150马力','10万元',43],
 ['Kia Sportage','150 hp','96000 CNY',85]
].map(([model,h,p,age],i)=>['D'+(101+i),iso(new Date(Date.parse(now)-age*86400000)),[model,h,p].join(' · ')]);
let offers=[], visible=[], tab='all', limit=30;
const favorites=new Set();
function node(tag,text,parent){
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
}
function render(){
  const valid=$('filters').checkValidity();
  const end=$('day').value;
  const start=valid?startDate(end,+$('period').value):'';
  const q=$('query').value.trim().toLowerCase();
  const rows=valid?offers.filter(o=>(o.id+' '+o.text).toLowerCase().includes(q)):[];
  for(const row of rows){
    [row.status,row.reason]=decide(row,start,end,+$('power').value,+$('price').value);
  }
  const belongs=(o,key)=>key==='all'||key===o.status||key==='fav'&&favorites.has(o.id);
  $('tabs').replaceChildren();
  for(const [key,name] of Object.entries(statuses)){
    const b=node('button',name+'  '+rows.filter(o=>belongs(o,key)).length,$('tabs'));
    b.setAttribute('aria-pressed',key===tab);
    b.onclick=()=>{tab=key;limit=30;render()};
  }
  visible=rows.filter(o=>belongs(o,tab));
  const order=$('sort').value;
  visible.sort((a,b)=>order==='date'?b.date.localeCompare(a.date):(a[order]??Infinity)-(b[order]??Infinity));
  $('exportBtn').disabled=!visible.length;
  $('message').textContent=!valid?'Укажите дату и положительные целые лимиты.':!visible.length?
    (tab==='fav'?'Нет избранных в этой выборке. Нажмите ☆ рядом с объявлением.':'Ничего не найдено. Измените поиск или выберите «Все».'):'';
  $('list').replaceChildren();
  for(const o of visible.slice(0,limit)){
    const card=node('article','',$('list'));
    function pair(a,b){
      const box=node('div','',card);
      node('b',a,box);node('span',b,box);
    }
    pair(o.title,o.date.split('-').reverse().join('.')+'  ·  '+o.id);
    pair(fmt(o.price)+' ¥','Цена');
    pair(fmt(o.hp)+' л.с.','Мощность');
    const status=node('div','',card);
    node('em',{match:'Подходит',skip:'Исключено',review:'Проверить'}[o.status],status).className=o.status;
    node('span',o.reason,status);
    const saved=favorites.has(o.id);
    const star=node('button',saved?'★':'☆',card);
    star.className='star';
    star.setAttribute('aria-label',(saved?'Убрать из избранного ':'В избранное ')+o.id);
    star.setAttribute('aria-pressed',saved);
    star.onclick=()=>{saved?favorites.delete(o.id):favorites.add(o.id);render()};
    const details=node('details','',card);
    node('summary','Исходный текст',details);
    node('p',o.text,details);
  }
  $('more').hidden=visible.length<=limit;
}
function reset(){
  $('filters').reset();$('day').value=now;$('sort').value='date';
  tab='all';limit=30;render();
}
function load(data,name){
  offers=data.map(parse);favorites.clear();
  $('source').textContent=name||'ДЕМО • ВЫМЫШЛЕННЫЕ ОБЪЯВЛЕНИЯ';
  $('demo').hidden=!name;
  $('hint').textContent='Файлы обрабатываются в браузере';
  reset();
}
function download(name,data){
  function quote(v){
    let s=String(v??'');
    if(/^\s*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  const csv=data.map(row=>row.map(quote).join(';')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('filters').oninput=$('sort').onchange=()=>{limit=30;render()};
$('filters').onsubmit=e=>e.preventDefault();
$('more').onclick=()=>{limit+=30;render()};
$('reset').onclick=reset;
$('demo').onclick=()=>load(examples);
$('template').onclick=()=>download('example.csv',[['id','published','text'],...examples]);
$('exportBtn').onclick=()=>download('results.csv',[['id','published','text','hp','CNY','status','reason','favorite'],
 ...visible.map(o=>[o.id,o.date,o.text,o.hp,o.price,o.status,o.reason,favorites.has(o.id)])]);
$('importBtn').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    if(file.size>2e6)throw Error('Файл больше 2 МБ');
    const rows=readCSV(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
    if(!favorites.size||confirm('Заменить список и очистить избранное?'))load(rows,file.name);
  }catch(err){$('hint').textContent=err instanceof TypeError?'Сохраните файл в UTF-8':err.message}
};
$('pasteBtn').onclick=()=>{$('posted').value=now;$('error').textContent='';$('modal').showModal()};
$('close').onclick=()=>$('modal').close();
$('apply').onclick=()=>{
  const texts=$('raw').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(!$('posted').reportValidity())return;
  if(!texts.length||texts.length>5000||texts.some(t=>t.length>4000)){
    $('error').textContent='Введите от 1 до 5 000 строк, до 4 000 символов каждая.';return;
  }
  load(texts.map((t,i)=>[String(i+1),$('posted').value,t]),'ТЕКСТ • ВАШИ ОБЪЯВЛЕНИЯ');
  $('modal').close();$('raw').value='';
};
load(examples);
