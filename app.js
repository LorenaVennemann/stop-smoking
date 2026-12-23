{
const START='2027-01-01',FEE=10,$=i=>document.getElementById(i),SL=['a','b'];
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),hm=d=>p2(d.getHours())+':'+p2(d.getMinutes());
const day=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d,12)};
const wk=s=>{const n=day(s).getDay();return n>0&&n<6},costs=s=>s>=START&&wk(s);
const chf=n=>n+'.–',fmt=(s,o)=>day(s).toLocaleDateString('de-CH',o);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
let db,uid=null,players={},entries=[],me=null,ready=false,ro=false,ren=false,shown=15,busy=false,last=null,timer;
const n0=new Date();let ym=new Date(n0.getFullYear(),n0.getMonth(),1);
try{me=localStorage.getItem('rf-slot')}catch{}
const setMe=s=>{me=s;try{s?localStorage.setItem('rf-slot',s):localStorage.removeItem('rf-slot')}catch{}};
const name=s=>players[s]?.name||'Noch frei',other=s=>s==='a'?'b':'a';
const live=()=>entries.filter(e=>!e.deleted);
const credit=s=>live().filter(e=>e.who===other(s)&&costs(e.date)).length*FEE;
const tag=s=>{const a=name(s),b=name(other(s));return a[0].toUpperCase()===b[0].toUpperCase()&&players[other(s)]?a.slice(0,2)+(a.slice(0,2)===b.slice(0,2)?(s==='a'?1:2):''):a[0].toUpperCase()};
const say=(t,u)=>{$('msg').textContent=t;last=u||null;$('undo').hidden=!u;clearTimeout(timer);if(u)timer=setTimeout(()=>say(''),12000)};

function render(){
  const today=iso(new Date());
  if(ready&&me&&!players[me])me=null;
  if(ready&&!me&&uid){const m=SL.find(s=>players[s]?.uid===uid);if(m)me=m}
  $('duo').replaceChildren(...SL.map(s=>{
    const d=el('div'),pl=players[s];d.append(el('h2',ready?name(s)+(s===me?' (du)':''):'…'));
    const c=credit(s),st=el('div',null,'stack10');
    d.append(el('div',chf(c),'sum'),el('small','Franken Guthaben'));
    const n=Math.min(c/FEE,9);
    if(!n)st.append(el('div',ready&&!pl?'Wartet auf die zweite Person':'Noch keine Zehnernote','none'));
    for(let i=0;i<n;i++){const x=el('i','10');x.style.top=i*7+'px';x.style.left=i*3+'px';x.style.transform=`rotate(${[-2,1.5,-1,2.5,0][i%5]}deg)`;x.setAttribute('aria-hidden','true');st.append(x)}
    d.append(st);
    if(pl){const mine=live().filter(e=>e.who===s),l=mine[0],bad=mine.find(e=>costs(e.date));
      d.append(el('small',l?'Zuletzt geraucht: '+fmt(l.date,{weekday:'short',day:'numeric',month:'short'})+', '+l.time:'Noch nichts eingetragen'));
      if(today>=START){const k=Math.round((day(today)-day(bad?bad.date:START))/864e5);d.append(el('small',bad?(k?`Seit ${k} ${k===1?'Tag':'Tagen'} an die Regel gehalten`:'Heute die Regel gebrochen'):'Regel noch nie gebrochen'))}}
    return d}));
  if(ready){
    $('join').hidden=!!me&&!ren;$('log').hidden=!me||ren;
    $('nameform').hidden=!ren&&!!players.a&&!!players.b;
    $('iam').replaceChildren(...(ren?[]:SL.filter(s=>players[s]).map(s=>{const b=el('button','Ich bin '+name(s));b.type='button';b.onclick=()=>{setMe(s);render()};return b})));
    const left=Math.round((day(START)-day(today))/864e5);
    $('status').textContent=ren?'Wie sollst du heissen?':!me?(players.a?'Wer bist du?':'Trag deinen Namen ein, dann kann es losgehen.'):left>0?`Noch ${left} ${left===1?'Tag':'Tage'} bis zum Start. Einträge bis dahin kosten nichts.`:wk(today)?`Heute ist ${fmt(today,{weekday:'long'})}. Rauchen kostet dich 10 Franken.`:`Heute ist ${fmt(today,{weekday:'long'})}. Rauchen ist erlaubt.`;
    $('now').disabled=busy||ro;
  }
  $('mon').textContent=ym.toLocaleDateString('de-CH',{month:'long',year:'numeric'});
  $('prev').disabled=ym<=new Date(2026,11,1);
  const cal=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>el('b',x)),y=ym.getFullYear(),m=ym.getMonth();
  for(let i=(ym.getDay()+6)%7;i--;)cal.push(el('span'));
  for(let i=1,z=new Date(y,m+1,0).getDate();i<=z;i++){const ds=iso(new Date(y,m,i)),c=el('div',i,(wk(ds)?'':'we')+(ds===today?' today':''));
    const br=el('br');c.append(br);
    for(const s of SL){const k=live().filter(e=>e.who===s&&e.date===ds).length;if(k){const h=el('span',tag(s)+(k>1?' ×'+k:''),'chip'+(costs(ds)?' hot':''));h.title=name(s)+': '+k;c.append(h)}}
    cal.push(c)}
  $('cal').replaceChildren(...cal);
  const li=entries.slice(0,shown).map(e=>{const r=el('li',null,e.deleted?'del':''),t=el('div');t.append(el('strong',name(e.who)));
    t.append(el('small',fmt(e.date,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+', '+e.time));
    const c=costs(e.date);t.append(e.deleted?el('small','Zurückgenommen'):c?el('em',`10.– an ${players[other(e.who)]?name(other(e.who)):'die andere Person'}`):el('small',e.date<START?'Vor dem Start':'Wochenende, erlaubt'));r.append(t);
    if(e.who===me&&!e.deleted&&!ro){const b=el('button','Zurücknehmen');b.onclick=()=>write(()=>db.doc('entries/'+e.id).update({deleted:true}),'Zurückgenommen. Der Eintrag bleibt für euch beide sichtbar.');r.append(b)}
    return r});
  $('list').replaceChildren(...(li.length?li:[el('li',ready?'Noch keine Einträge.':'Wird geladen …')]));
  $('more').hidden=entries.length<=shown;
}
async function write(f,ok,undo){
  if(busy)return false;busy=true;render();
  try{await f();say(ok,undo);return true}
  catch(e){say('Das hat nicht geklappt. Prüf deine Verbindung und versuch es nochmals.');return false}
  finally{busy=false;render()}
}
const add=(date,time)=>{const r=db.collection('entries').doc();
  return write(()=>r.set({who:me,date,time,at:Date.now()}),costs(date)?`Eingetragen. 10 Franken gehen an ${players[other(me)]?name(other(me)):'die andere Person'}.`:'Eingetragen. Kostet nichts.',()=>write(()=>r.delete(),'Rückgängig gemacht.'))};
$('now').onclick=()=>{const d=new Date();add(iso(d),hm(d))};
$('undo').onclick=()=>last?.();
$('lateb').onclick=()=>{const f=$('late');f.hidden=!f.hidden;$('lateb').setAttribute('aria-expanded',!f.hidden);if(!f.hidden){const d=new Date();$('ld').value=$('ld').max=iso(d);$('lt').value=hm(d)}};
$('late').onsubmit=async e=>{e.preventDefault();const d=$('ld').value,t=$('lt').value,n=new Date();
  if(d+t>iso(n)+hm(n))return say('Der Zeitpunkt liegt in der Zukunft.');
  if(await add(d,t)){$('late').reset();$('late').hidden=true;$('lateb').setAttribute('aria-expanded','false')}};
$('ren').onclick=()=>{ren=true;$('nick').value=name(me);render();$('nick').focus()};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);say('Link kopiert. Schick ihn nur deinem Kollegen: Wer ihn hat, kann mitlesen und eintragen.')}catch{say('Kopier den Link bitte oben aus der Adresszeile.')}};
$('sw').onclick=()=>{setMe(null);uid=null;render()};
$('nameform').onsubmit=async e=>{e.preventDefault();const v=$('nick').value.trim();if(!v)return;
  const was=ren;let s=me;
  if(await write(async()=>{
    if(was)return db.doc('players/'+me).update({name:v});
    s=null;for(const x of SL)if(!(await db.doc('players/'+x).get()).exists){s=x;break}
    if(!s)throw{code:'full'};
    await db.doc('players/'+s).set(uid?{name:v,uid}:{name:v})
  },was?'Name geändert.':'Du bist dabei.')){players={...players,[s]:{...players[s],name:v}};setMe(s);ren=false;$('nameform').reset();render()}};
$('prev').onclick=()=>{ym=new Date(ym.getFullYear(),ym.getMonth()-1,1);render()};
$('next').onclick=()=>{ym=new Date(ym.getFullYear(),ym.getMonth()+1,1);render()};
$('more').onclick=()=>{shown+=30;render()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
render();
(async()=>{
  const off=t=>{if(!ready)$('status').textContent=t};
  const slow=setTimeout(()=>off('Die Einträge sind nicht erreichbar. Prüf die Adresse in db.js, die Firebase-Regeln und deine Verbindung.'),10000);
  db=window.rf?.db;
  if(!db){clearTimeout(slow);return off('Die Datei db.js fehlt oder hat einen Fehler.')}
  if(rf.lokal)say('Testmodus: Einträge bleiben nur in diesem Browser.');
  else if(rf.neu)say('Neue Runde gestartet. Habt ihr schon eine? Dann öffne euren ganzen Link mit dem Code am Schluss.');
  const err=()=>{clearTimeout(slow);ro=true;off('Die Einträge konnten nicht geladen werden. Lade die Seite neu.');if(ready)say('Verbindung verloren. Lade die Seite neu.');render()};
  let gotE=false,gotP=false;const go=()=>{if(gotE&&gotP&&!ready){ready=true;clearTimeout(slow);if(ro)say('Du kannst hier nur lesen.')}render()};
  db.collection('players').onSnapshot(q=>{players={};q.docs.forEach(d=>{if(SL.includes(d.id))players[d.id]={...d.data(),name:String(d.data().name||'?')}});if(!q.metadata.fromCache)gotP=true;go()},err);
  db.collection('entries').onSnapshot(q=>{entries=q.docs.map(d=>({...d.data(),id:d.id})).filter(e=>SL.includes(e.who)&&/^\d{4}-\d\d-\d\d$/.test(e.date)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||b.at-a.at);if(!q.metadata.fromCache)gotE=true;go()},err);
})();
}
