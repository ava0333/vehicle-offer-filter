'use strict';
function fmt(n){ return n == null ? '—' : n.toLocaleString('ru-RU'); }
function iso(d){ return d.toISOString().slice(0,10); }
function extract(text,unit){
  const pattern=new RegExp('(?:^|[^0-9.,+–/−-])([0-9]{1,3}(?:[ ,\\u00a0\\u202f][0-9]{3})+|[0-9]+)(?:([.][0-9]+))?\\s*('+unit+')(?![a-zа-я])','gi');
  const nums=new Set();
  for(const m of text.matchAll(pattern)){
    if(/\d\s*[-–/+]\s*$|\d[ ,\u00a0\u202f]+$/.test(text.slice(0,m.index+1)))continue;
    const value=Number(m[1].replace(/[,\s]/g,'')+(m[2]||''));
    nums.add(m[3]==='万元'? Math.round(value*1e8)/1e4 : value);
  }
  const [v]=nums;
  return nums.size===1 && v>0 && v<=Number.MAX_SAFE_INTEGER ? v : null;
}
function parse([id,date,text]){
  const hp=extract(text,'hp|л\\.?\\s*с\\.?|马力');
  const price=extract(text,'万元|元|CNY|RMB|юан(?:ь|я|ей)');
  const title=text.split(/[·|•\n]/)[0].trim();
  return {id,date,text,hp,price,title:(title||id).slice(0,72)};
}
function startDate(end,months){
  if(!months)return '0001-01-01';
  const d=new Date(end);
  const day=d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth()-months);
  const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));
  d.setUTCDate(Math.min(day,last.getUTCDate()));
  return iso(d);
}
function decide(o,start,end,hp,price){
  if(!/^\d{4}-\d\d-\d\d$/.test(o.date)||!Number.isFinite(Date.parse(o.date))||iso(new Date(o.date))!==o.date)return ['review','Проверьте дату'];
  if(o.date<start||o.date>end)return ['skip','Вне периода'];
  if(/\d\s*[-–—~/至]\s*\d/.test(o.text))return ['review','Диапазон значений'];
  if(!o.hp)return ['review','Уточните мощность'];
  if(o.hp>hp)return ['skip','Выше на '+fmt(o.hp-hp)+' л.с.'];
  if(!o.price)return ['review','Уточните цену'];
  if(o.price>price)return ['skip','Дороже на '+fmt(o.price-price)+' ¥'];
  return ['match','В пределах лимитов'];
}
function readCSV(input){
  const rows=[],ids=new Set();
  let row=[],value='',quoted=false,closed=false;
  const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c!=='"')value+=c;
      else if(text[i+1]==='"'){value+='"';i++}
      else {quoted=false;closed=true}
    }else if(c===';'||c==='\n'){
      row.push(value.trim());value='';closed=false;
      if(c==='\n'){
        if(row.length>1||row[0])rows.push(row);
        row=[];
      }
    }else if(c==='"'&&!value&&!closed)quoted=true;
    else if(closed||c==='"')throw Error('Проверьте кавычки в CSV');
    else value+=c;
  }
  if(quoted)throw Error('Незакрытые кавычки в CSV');
  if(JSON.stringify(rows.shift())!==JSON.stringify(['id','published','text'])||!rows.length)throw Error('Нужны заголовок id;published;text и данные. Скачайте шаблон.');
  if(rows.length>5000)throw Error('Максимум 5 000 объявлений');
  rows.forEach(([id,date,body,...extra],i)=>{
    if(!id||ids.has(id)||!body||extra.length||body.length>4000||id.length>100||date.length>40)
      throw Error('Проверьте поля и уникальность ID в записи № '+(i+1));
    ids.add(id);
  });
  return rows;
}

if(typeof module!=='undefined') module.exports={parse,decide,startDate,readCSV};
