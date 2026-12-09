import{F,localTime,stamp,windowFor,merge}from'./model.mjs';
const $=id=>document.getElementById(id),rows=$('rows'),eta=$('eta'),result=$('result');
let example=false,n=0;
const auto=(m=0)=>{eta.value=localTime(new Date(Date.now()+m*60000));};
auto();
$('crossing').onchange=()=>{
 const custom=$('crossing').value==='other';
 $('crossingNote').hidden=!custom;
 $('crossingHelp').textContent=custom?'Подходит для Ленобласти, Псковской области и других мест c UTC+3. Адрес — только подпись: страница не определяет станцию автоматически.':'Удельная · время по Петербургу (UTC+3).';
 const link=$('scheduleLink');
 link.href=custom?'https://rasp.yandex.ru/':'https://rasp.yandex.ru/station/9603463/suburban/?direction=all';
 for(const sel of rows.querySelectorAll('select'))Array.from(sel.options).forEach((o,i)=>{o.textContent=labels()[i];o.value=String(i);});
 link.textContent=custom?'Яндекс Расписания и найди нужную станцию':'расписание Удельной';
 if(custom)$('settings').open=true;
};
const labels=()=>$('crossing').value==='other'?['Направление 1','Направление 2']:['К Финляндскому вокзалу','К Выборгу / Зеленогорску'];
function label(tag,text){const x=document.createElement(tag);x.textContent=text;return x;}
function add(a={},focus=false){
 if(rows.children.length>=12)return;
 const row=document.createElement('div');row.className='row';const id=++n;
 const direction=label('label','Направление');const select=document.createElement('select');select.name='direction';
 labels().forEach((name,i)=>{const o=label('option',name);o.value=String(i);select.append(o)});
 select.selectedIndex=a.dir??(rows.children.length%2);direction.append(select);row.append(direction);
 for(const [name,title] of [['arr','Прибытие'],['dep','Отправление']]){const l=label('label',title);const i=document.createElement('input');i.type='time';i.name=name;i.value=a[name]??'';l.append(i);row.append(l);}
 const del=label('button','×');del.type='button';del.setAttribute('aria-label','Удалить поезд '+id);del.onclick=()=>{row.remove();dirty();if(!rows.children.length)add();};row.append(del);
 const pass=label('label','Без остановки, время прохода');pass.className='pass';const check=document.createElement('input');check.type='checkbox';check.name='pass';pass.prepend(check);row.append(pass);
 rows.append(row);if(focus)row.querySelector('input[type=time]')?.focus();
}
function output(head,paragraph,alert=false){result.replaceChildren(label('h2',head),label('p',paragraph));result.dataset.alert=String(alert);}
function dirty(){example=false;output('Что по маршруту','Данные изменились. Нажми «Оценить задержку».');}
add();add();
$('plan').addEventListener('input',dirty);
$('now').onclick=()=>{auto();dirty()};
$('ten').onclick=()=>{auto(10);dirty()};
$('add').onclick=()=>{add({},true);dirty()};
$('sample').onclick=()=>{
 const day=localTime().slice(0,10);eta.value=day+'T13:54';rows.replaceChildren();
 $('before').value=2;$('after').value=2;$('dwell').value=2;add({dir:0,arr:'13:53',dep:'13:54'});add({dir:1,arr:'13:56',dep:'13:57'});example=true;calc();
};
const when=x=>F.format(new Date(x*60000));
function calc(){
 try{
  const t=stamp(eta.value);if(!Number.isFinite(t))throw Error('Введи дату и время подъезда.');
  const trains=Array.from(rows.children,r=>({arr:r.querySelector('[name=arr]').value,dep:r.querySelector('[name=dep]').value,direction:r.querySelector('select').value,pass:r.querySelector('[name=pass]').checked}));
  const params={before:Number($('before').value),after:Number($('after').value),dwell:Number($('dwell').value)};
  if(Object.entries(params).some(([k,v])=>!Number.isInteger(v)||v<0||v>(k==='dwell'?20:30)))throw Error('Проверь запас времени и стоянку.');
  const xs=trains.map(x=>windowFor(x,t,params)).filter(Boolean);
  if(!xs.length){output('Недостаточно данных','Добавь ближайшие поезда. Пустое расписание не означает, что переезд открыт.');return;}
  const all=merge(xs),at=all.find(x=>x.start<=t&&x.end>=t),next=all.find(x=>x.start>t);
  const title=at?'Заложи задержку':next&&next.start-t<=5?'Возможна задержка вскоре':'Расчётного совпадения нет';
  const msg=at?'Подъезд попадает в окно '+when(at.start)+' — '+when(at.end)+'. Если важна предсказуемость, сравни с объездом.':(next?'Ближайшее окно по введённым поездам: '+when(next.start)+' — '+when(next.end)+'.':'Введённые окна раньше времени подъезда. Это не значит, что переезд открыт.');
  output((example?'Учебный пример · ':'')+title,msg,!!at||!!(next&&next.start-t<=5));
  const loc=$('crossing').value==='other'?$('location').value.trim():'Удельная';
  if(loc)result.append(label('p','Переезд: '+loc+'.'));
  const p=label('p','Учтено поездов: '+xs.length+'. Фактический статус переезда неизвестен.');
  p.className='muted';result.append(p);
  if(xs.length<2||new Set(xs.map(x=>x.direction)).size<2)result.append(label('p','Данных по одному из направлений нет.'));
  const list=document.createElement('ul');
  for(const w of all)list.append(label('li',when(w.start)+' — '+when(w.end)+(w.trains.length>1?' · окна '+w.trains.length+' поездов объединены':'')));
  result.append(list);
 }catch(e){output('Проверь данные',e.message,true);}
 result.focus({preventScroll:true});result.scrollIntoView({block:'nearest'});
}
$('plan').onsubmit=e=>{e.preventDefault();calc();};
