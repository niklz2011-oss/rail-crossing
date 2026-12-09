const MIN=60000, DAY=1440;
export const F=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function localTime(date=new Date()){
 const x=Object.fromEntries(new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(o=>[o.type,o.value]));
 return x.year+'-'+x.month+'-'+x.day+'T'+x.hour+':'+x.minute;
}
export const stamp=(s)=>Date.parse(s+':00+03:00')/MIN;
export function windowFor(train,eta,{before=2,after=2,dwell=2}={}){
 const day=localTime(new Date(eta*MIN)).slice(0,10);
 const time=(x)=>x?stamp(day+'T'+x):null;
 let ar=time(train.arr),dp=time(train.dep);
 if(ar==null&&dp==null)return null;
 if([ar,dp].some(x=>x!==null&&!Number.isFinite(x)))throw Error('Проверь формат времени поездов.');
 if(train.pass){if(ar!=null&&dp!=null&&ar!==dp)throw Error('Для поезда без остановки введи одно время прохода.');ar=dp=ar??dp;}
 else {
  if(ar==null)ar=dp-dwell;else if(dp==null)dp=ar+dwell;
  if(dp<ar)dp+=DAY;
  if(dp-ar>20)throw Error('Проверь прибытие и отправление: стоянка получилась больше 20 минут.');
 }
 const middle=(ar+dp)/2;
 const offset=([0,-DAY,DAY].sort((a,b)=>Math.abs(eta-middle-a)-Math.abs(eta-middle-b)))[0];
 return {start:ar+offset-before,end:dp+offset+after,direction:train.direction,pass:train.pass};
}
export function merge(xs){
 const out=[];
 for(const x of [...xs].sort((a,b)=>a.start-b.start)){
  const b=out.at(-1);
  if(b&&x.start<=b.end){b.end=Math.max(b.end,x.end);b.trains.push(x)}
  else out.push({start:x.start,end:x.end,trains:[x]});
 }return out;
}
