{
// ===== Einstellungen =====
const START='2027-01-01',FEE=10;
const MIN_PRO_ZIG=20; // Lebenszeit pro Zigarette in Minuten (Studie UCL, Durchschnitt)
// Sprüche nach einem Eintrag. {ich} und {andere} werden durch eure Namen ersetzt.
const SPRUECHE={
  woche:['Scheisse, nicht gut!','Looser!','{andere} sagt danke für den Zehner.','Ernsthaft, {ich}? Unter der Woche?','Teuerste Zigarette der Schweiz: 10 Franken das Stück.','Das war jetzt dumm. Und teuer.','{andere} geht heute auf deine Kosten was trinken.','Deine Lunge hat gekündigt.','Bravo. Nicht.','Hat sie wenigstens geschmeckt?'],
  vape:['Schon wieder im Bett am Nuckeln?','Looser! Vape zählt auch.','{andere} dankt für den Zehner aus der Dampfwolke.','Schlaf gut, {ich}. Ist ja nur 10 Franken teurer.','Mango-Eis im Bett, 10 Franken weg.'],
  wochenende:['Erlaubt. Stolz ist trotzdem niemand.','Okay, ist Wochenende. Am Montag ist fertig!','Geht durch. Diesmal.','Kostet nichts. Ausser Lunge.'],
  joker:['Joker gezogen. Glück gehabt!','{andere} schaut in die Röhre. Kein Zehner.','Gerettet. Aber der Joker ist jetzt weg.'],
  vorher:['Zählt noch nicht. Ab Neujahr wirds teuer!','Geniess sie, bald kostet sie 10 Franken.']
};
// ===== Ab hier Logik =====
const $=i=>document.getElementById(i),SL=['a','b'];
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),hm=d=>p2(d.getHours())+':'+p2(d.getMinutes());
const day=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d,12)};
const wk=s=>{const n=day(s).getDay();return n>0&&n<6},costs=s=>s>=START&&wk(s);
const chf=n=>n+'.–',fmt=(s,o)=>day(s).toLocaleDateString('de-CH',o);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
let db,uid=null,players={},entries=[],konto=[],spar=false,me=null,ready=false,ro=false,ren=false,shown=15,busy=false,last=null,jok=null,timer;
const n0=new Date();let ym=new Date(n0.getFullYear(),n0.getMonth(),1);
try{me=localStorage.getItem('rf-slot')}catch{}
const setMe=s=>{me=s;try{s?localStorage.setItem('rf-slot',s):localStorage.removeItem('rf-slot')}catch{}};
const name=s=>players[s]?.name||'Noch frei',other=s=>s==='a'?'b':'a';
const live=()=>entries.filter(e=>!e.deleted);
const teuer=e=>costs(e.date)&&!e.joker&&!e.deleted;
// Guthaben: alles Verdiente minus das schon Abgerechnete
const verdient=s=>entries.filter(e=>e.who===other(s)&&teuer(e)).length*FEE;
const offen=s=>verdient(s)-konto.reduce((n,k)=>n+(Number(k[s])||0),0);
// TWINT: Android zeigt alle TWINT-Apps von selbst. Beim iPhone hat jede Bank eine eigene Nummer (1 bis 39), die einmal gesucht wird.
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent),ANDROID=/Android/.test(navigator.userAgent),MAXAPP=39;
let tw=false,app=0,probe=1,getippt=null;
try{app=+localStorage.getItem('rf-twint')||0;probe=app||1}catch{}
const appLink=n=>`twint-issuer${n}://`;
const twintLink=()=>ANDROID?'intent://payment#Intent;action=ch.twint.action.TWINT_PAYMENT;scheme=twint;S.startingOrigin=EXTERNAL_WEB_BROWSER;end':IOS&&app?appLink(app):'';
const credit=s=>Math.max(0,offen(s))+Math.max(0,-offen(other(s)));
// Joker: in den ersten drei Monaten einer pro Monat, danach einer pro Quartal
const zeitraum=d=>{const t=day(d),s=day(START),m=(t.getFullYear()-s.getFullYear())*12+t.getMonth()-s.getMonth();return m<3?'m'+m:'q'+Math.floor(m/3)};
const jokerFrei=(s,d)=>costs(d)&&!live().some(e=>e.who===s&&e.joker&&zeitraum(e.date)===zeitraum(d));
const jokerEnde=d=>{const t=day(d),z=zeitraum(d);let n=new Date(t.getFullYear(),t.getMonth(),1,12);while(zeitraum(iso(n))===z)n=new Date(n.getFullYear(),n.getMonth()+1,1,12);n.setDate(0);return iso(n)};
// Serie: volle Wochen (Mo bis Fr) ohne Regelbruch
const serie=s=>{const heute=iso(new Date()),w=day(START);while(w.getDay()!==1)w.setDate(w.getDate()+1);let jetzt=0,best=0;
  for(;iso(w)<=heute;w.setDate(w.getDate()+7)){const f=new Date(w);f.setDate(f.getDate()+4);const von=iso(w),bis=iso(f);
    if(entries.some(e=>e.who===s&&teuer(e)&&e.date>=von&&e.date<=bis))jetzt=0;else if(heute>bis)jetzt++;
    best=Math.max(best,jetzt)}
  return{jetzt,best}};
// Nicht gerauchte Zigaretten seit dem Start
const gespart=s=>{const p=players[s],tage=Math.max(0,(Date.now()-new Date(START+'T00:00'))/864e5);const n=Math.max(0,tage*p.cig-live().filter(e=>e.who===s&&e.date>=START&&e.art!=='vape').length);
  return{geld:n*p.preis/20,min:Math.round(n*MIN_PRO_ZIG),zig:Math.floor(n)}};
const dauer=m=>{const t=Math.floor(m/1440),h=Math.floor(m%1440/60),x=[];if(t)x.push(t+(t===1?' Tag':' Tage'));if(h)x.push(h+(h===1?' Stunde':' Stunden'));if(!t&&m%60)x.push(m%60+' Minuten');return x.slice(0,2).join(' und ')||'0 Minuten'};
const spruch=k=>{const l=SPRUECHE[k];return l[Math.floor(Math.random()*l.length)].replaceAll('{ich}',name(me)).replaceAll('{andere}',players[other(me)]?name(other(me)):'Die andere Person')};
const wochen=n=>n+(n===1?' Woche':' Wochen');
const tag=s=>{const a=name(s),b=name(other(s));return a[0].toUpperCase()===b[0].toUpperCase()&&players[other(s)]?a.slice(0,2)+(a.slice(0,2)===b.slice(0,2)?(s==='a'?1:2):''):a[0].toUpperCase()};
const say=(t,u,j)=>{$('msg').textContent=t;last=u||null;jok=j||null;$('undo').hidden=!u;$('jok').hidden=!j;clearTimeout(timer);if(u)timer=setTimeout(()=>say(''),12000)};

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
    if(pl){const mine=live().filter(e=>e.who===s),l=mine[0],bad=mine.find(teuer);
      d.append(el('small',l?'Zuletzt geraucht: '+fmt(l.date,{weekday:'short',day:'numeric',month:'short'})+', '+l.time:'Noch nichts eingetragen'));
      if(today>=START){const k=Math.round((day(today)-day(bad?bad.date:START))/864e5);d.append(el('small',bad?(k?`Seit ${k} ${k===1?'Tag':'Tagen'} an die Regel gehalten`:'Heute die Regel gebrochen'):'Regel noch nie gebrochen'));
        const se=serie(s),so=players[other(s)]?serie(other(s)).jetzt:0;d.append(el('small',`Serie: ${wochen(se.jetzt)}, Rekord: ${se.best}`+(se.jetzt>so?' (liegt vorne)':'')))}
      const jd=today<START?START:today,used=live().some(e=>e.who===s&&e.joker&&zeitraum(e.date)===zeitraum(jd)),bis=fmt(jokerEnde(jd),{day:'numeric',month:'long'});
      d.append(el('small',today<START?'Joker: ab Neujahr':used?'Joker weg bis '+bis:'1 Joker, gültig bis '+bis,used?'':'jk'))}
    return d}));
  if(ready){
    $('join').hidden=!!me&&!ren;$('log').hidden=!me||ren;
    $('nameform').hidden=!ren&&!!players.a&&!!players.b;
    $('iam').replaceChildren(...(ren?[]:SL.filter(s=>players[s]).map(s=>{const b=el('button','Ich bin '+name(s));b.type='button';b.onclick=()=>{setMe(s);render()};return b})));
    const left=Math.round((day(START)-day(today))/864e5);
    $('status').textContent=ren?'Wie sollst du heissen?':!me?(players.a?'Wer bist du?':'Trag deinen Namen ein, dann kann es losgehen.'):left>0?`Noch ${left} ${left===1?'Tag':'Tage'} bis zum Start. Einträge bis dahin kosten nichts.`:wk(today)?`Heute ist ${fmt(today,{weekday:'long'})}. Rauchen und Vapen kosten dich 10 Franken.`:`Heute ist ${fmt(today,{weekday:'long'})}. Rauchen und Vapen sind erlaubt.`;
    $('now').disabled=$('vape').disabled=busy||ro;
    $('runde').hidden=!!me||ren||!!players.a||!!rf.lokal;
    const net=offen('a')-offen('b'),g=net>0?'a':'b',sch=other(g),beide=players.a&&players.b;
    $('abr').hidden=!beide;
    $('schuld').textContent=net?`${name(sch)} schuldet ${name(g)} ${chf(Math.abs(net))}`:credit('a')?'Unentschieden: Ihr schuldet euch gleich viel.':'Ihr seid quitt.';
    $('zahl').hidden=!me||ro||(net?me!==g:!credit('a'));$('zahl').disabled=busy;$('zahl').textContent=net?'Geld erhalten':'Auf null setzen';
    $('wart').hidden=!(net&&me===sch);$('wart').textContent=`Sobald du bezahlt hast, bestätigt ${name(g)} das hier.`;
    $('pay').hidden=!(net&&me===sch)||ren;
    if(net&&me===sch){const b=chf(Math.abs(net)),l=twintLink(),nr=players[g].tel;
      $('payt').textContent=`Noch nicht bezahlt: ${b} an ${name(g)}`;
      $('twint').textContent=`Jetzt ${b} twinten`;if(l)$('twint').href=l;else $('twint').removeAttribute('href');
      $('payi').textContent=nr?`Die Nummer ${nr} wird dabei kopiert. In TWINT auf «Senden», Nummer einfügen, ${b} eingeben, bestätigen.`:`${name(g)} hat noch keine Nummer eingetragen. Das geht unter «TWINT einrichten».`}
    $('twf').hidden=!me||!tw;$('ios').hidden=!IOS;$('probe').href=appLink(probe);
    $('probe').textContent=app?'Gefundene App testen':`App ${probe} von ${MAXAPP} probieren`;$('weiter').hidden=!app;
    $('sparen').replaceChildren(...SL.filter(s=>players[s]).map(s=>{const d=el('div'),p=players[s];d.append(el('h3',name(s)));
      if(!(p.cig>0&&p.preis>0)){d.append(el('p',s===me?'Gib an, wie viel du früher geraucht hast.':'Noch keine Angaben.'))}
      else{const x=gespart(s);d.append(el('div','CHF '+x.geld.toFixed(2),'geld'),el('p',today<START?'Ab Neujahr wird gezählt.':`${x.zig} Zigaretten nicht geraucht`),el('p',today<START?'':`Du lebst rund ${dauer(x.min)} länger!`.replace('Du lebst',s===me?'Du lebst':name(s)+' lebt'),'leben'))}
      return d}));
    $('sparb').hidden=!me||spar||ro;$('sparf').hidden=!me||!spar;
    stat();
  }
  $('mon').textContent=ym.toLocaleDateString('de-CH',{month:'long',year:'numeric'});
  $('prev').disabled=ym<=new Date(2026,11,1);
  const cal=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>el('b',x)),y=ym.getFullYear(),m=ym.getMonth();
  for(let i=(ym.getDay()+6)%7;i--;)cal.push(el('span'));
  for(let i=1,z=new Date(y,m+1,0).getDate();i<=z;i++){const ds=iso(new Date(y,m,i)),c=el('div',i,(wk(ds)?'':'we')+(ds===today?' today':''));
    const br=el('br');c.append(br);
    for(const s of SL)for(const v of[false,true]){const tl=live().filter(e=>e.who===s&&e.date===ds&&(e.art==='vape')===v),k=tl.length;if(k){const h=el('span',tag(s)+(v?' V':'')+(k>1?' ×'+k:''),'chip'+(tl.some(teuer)?' hot':''));h.title=name(s)+': '+k+(v?' Vape':' geraucht');c.append(h)}}
    cal.push(c)}
  $('cal').replaceChildren(...cal);
  const li=entries.slice(0,shown).map(e=>{const r=el('li',null,e.deleted?'del':''),t=el('div');t.append(el('strong',name(e.who)));
    t.append(el('small',fmt(e.date,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+', '+e.time+(e.art==='vape'?', Vape':', Zigarette')));
    const c=costs(e.date);t.append(e.deleted?el('small','Zurückgenommen'):e.joker&&c?el('small','Joker eingesetzt, kostet nichts'):c?el('em',`10.– an ${players[other(e.who)]?name(other(e.who)):'die andere Person'}`):el('small',e.date<START?'Vor dem Start':'Wochenende, erlaubt'));r.append(t);
    if(e.who===me&&!e.deleted&&!ro){const b=e.date<START?el('button','Zurücknehmen'):'';if(b)b.onclick=()=>write(()=>db.doc('entries/'+e.id).update({deleted:true}),'Zurückgenommen. Der Eintrag bleibt für euch beide sichtbar.');const w=el('div',null,'btns');if(teuer(e)&&jokerFrei(me,e.date)){const q=el('button','Joker einsetzen');q.onclick=()=>joker(db.doc('entries/'+e.id));w.append(q)}w.append(b);r.append(w)}
    return r});
  $('list').replaceChildren(...(li.length?li:[el('li',ready?'Noch keine Einträge.':'Wird geladen …')]));
  $('more').hidden=entries.length<=shown;
}
function stat(){
  const l=live(),ps=SL.filter(s=>players[s]);
  const bau=(id,namen,wo)=>{const z=ps.map(s=>namen.map((_,i)=>l.filter(e=>e.who===s&&wo(e)===i).length)),max=Math.max(1,...z.flat());
    $(id).replaceChildren(...namen.map((n,i)=>{const r=el('div',null,'st'),b=el('div');r.append(el('span',n),b);ps.forEach((s,k)=>{const x=el('div',null,'bar '+s),f=el('i');f.style.width=z[k][i]/max*85+'%';x.append(f,el('span',z[k][i]));x.title=name(s)+': '+z[k][i];b.append(x)});return r}))};
  $('wer').replaceChildren(...ps.map(s=>el('span',`${name(s)}: ${l.filter(e=>e.who===s&&e.art!=='vape').length}× Zigarette, ${l.filter(e=>e.who===s&&e.art==='vape').length}× Vape`,'wer '+s)));
  bau('stag',['Mo','Di','Mi','Do','Fr','Sa','So'],e=>(day(e.date).getDay()+6)%7);
  bau('szeit',['Nacht (0–6)','Morgen (6–12)','Mittag (12–18)','Abend (18–24)'],e=>Math.floor(parseInt(e.time)/6));
  $('kontobox').hidden=!konto.length;
  $('konto').replaceChildren(...konto.map(k=>el('li',fmt(k.date,{day:'numeric',month:'short',year:'numeric'})+': '+(k.betrag?`${name(k.von)} hat ${name(k.an)} ${chf(k.betrag)} bezahlt`:'Unentschieden, auf null gesetzt'))));
}
async function write(f,ok,undo,j){
  if(busy)return false;busy=true;render();
  try{await f();say(ok,undo,j);return true}
  catch(e){say('Das hat nicht geklappt. Prüf deine Verbindung und versuch es nochmals.');return false}
  finally{busy=false;render()}
}
const joker=r=>write(()=>r.update({joker:true}),spruch('joker'));
const add=(date,time,art)=>{const v=art==='vape';
  if(v&&live().some(e=>e.who===me&&e.date===date&&e.art==='vape')){say('Vape ist für diesen Tag schon eingetragen. Es zählt nur einmal pro Tag.');return true}
  const r=db.collection('entries').doc(),c=costs(date);
  return write(()=>r.set({who:me,date,time,art:v?'vape':'zig',at:Date.now()}),spruch(date<START?'vorher':c?(v?'vape':'woche'):'wochenende')+(c?' (−10.–)':''),()=>write(()=>r.delete(),'Rückgängig gemacht.'),c&&jokerFrei(me,date)?()=>joker(r):null)};
$('jok').onclick=()=>jok?.();
$('zahl').onclick=()=>{const x=offen('a'),y=offen('b'),net=x-y,an=net>0?'a':'b',r=db.doc('abrechnungen/s'+konto.length);
  write(()=>r.set({a:x,b:y,von:other(an),an,betrag:Math.abs(net),date:iso(new Date()),at:Date.now()}),net?`${chf(Math.abs(net))} erhalten. Ihr seid wieder bei null.`:'Auf null gesetzt.',()=>write(()=>r.delete(),'Rückgängig gemacht.'))};
$('twint').onclick=()=>{const l=twintLink(),nr=players[other(me)]?.tel;
  if(nr)navigator.clipboard?.writeText(nr).catch(()=>{});
  if(l)return;
  if(IOS){tw=true;render();say('Such zuerst einmal deine TWINT-App.')}else say(nr?'Nummer kopiert. Öffne TWINT auf deinem Handy.':'Öffne TWINT auf deinem Handy.')};
$('twb').onclick=()=>{tw=!tw;$('tel').value=players[me].tel||'';render()};
$('twf').onsubmit=async e=>{e.preventDefault();const t=$('tel').value.replace(/[^\d+]/g,'');if(!/^(\+41|0041|0)7\d{8}$/.test(t))return say('Das ist keine Schweizer Handynummer.');
  if(await write(()=>db.doc('players/'+me).update({tel:t}),'Nummer gespeichert.')&&!(IOS&&!app)){tw=false;render()}};
const merken=n=>{app=n;try{n?localStorage.setItem('rf-twint',n):localStorage.removeItem('rf-twint')}catch{}};
$('probe').onclick=()=>{if(app)return;const n=probe;getippt={n,t:Date.now()};setTimeout(()=>{if(!app){probe=n%MAXAPP+1;render()}},1500)};
$('weiter').onclick=()=>{probe=app%MAXAPP+1;merken(0);render()};
// Verlässt man die Seite kurz nach dem Probieren, hat sich die App geöffnet
addEventListener('visibilitychange',()=>{if(document.hidden&&getippt&&Date.now()-getippt.t<15000){merken(getippt.n);probe=getippt.n;getippt=null;say('TWINT-App gefunden und gespeichert.');render()}},true);
$('sparb').onclick=()=>{spar=true;$('cig').value=players[me].cig||'';$('preis').value=players[me].preis||'';render();$('cig').focus()};
$('sparf').onsubmit=async e=>{e.preventDefault();const cig=+$('cig').value,preis=+$('preis').value;if(await write(()=>db.doc('players/'+me).update({cig,preis}),'Gespeichert.')){spar=false;render()}};
$('runde').onsubmit=e=>{e.preventDefault();const m=$('rl').value.trim().match(/(?:^|#)([a-z0-9]{20,40})$/);if(m)location.hash=m[1];else say('Das ist kein ganzer Link. Er endet mit # und einem langen Code.')};
$('now').onclick=()=>{const d=new Date();add(iso(d),hm(d),'zig')};
$('vape').onclick=()=>{const d=new Date();add(iso(d),hm(d),'vape')};
$('undo').onclick=()=>last?.();
$('lateb').onclick=()=>{const f=$('late');f.hidden=!f.hidden;$('lateb').setAttribute('aria-expanded',!f.hidden);if(!f.hidden){const d=new Date();$('ld').value=$('ld').max=iso(d);$('lt').value=hm(d)}};
$('late').onsubmit=async e=>{e.preventDefault();const d=$('ld').value,t=$('lt').value,n=new Date();
  if(d+t>iso(n)+hm(n))return say('Der Zeitpunkt liegt in der Zukunft.');
  if(await add(d,t,$('la').value)){$('late').reset();$('late').hidden=true;$('lateb').setAttribute('aria-expanded','false')}};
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
  else if(rf.neu)say('Neue Runde gestartet. Habt ihr schon eine? Dann füg unten euren Link ein.');
  const err=()=>{clearTimeout(slow);ro=true;off('Die Einträge konnten nicht geladen werden. Lade die Seite neu.');if(ready)say('Verbindung verloren. Lade die Seite neu.');render()};
  let gotE=false,gotP=false;const go=()=>{if(gotE&&gotP&&!ready){ready=true;clearTimeout(slow);if(ro)say('Du kannst hier nur lesen.')}render()};
  db.collection('players').onSnapshot(q=>{players={};q.docs.forEach(d=>{if(SL.includes(d.id))players[d.id]={...d.data(),name:String(d.data().name||'?')}});if(!q.metadata.fromCache)gotP=true;go()},err);
  db.collection('abrechnungen').onSnapshot(q=>{konto=q.docs.map(d=>d.data()).sort((x,y)=>y.at-x.at);render()},err);
  db.collection('entries').onSnapshot(q=>{entries=q.docs.map(d=>({...d.data(),id:d.id})).filter(e=>SL.includes(e.who)&&/^\d{4}-\d\d-\d\d$/.test(e.date)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||b.at-a.at);if(!q.metadata.fromCache)gotE=true;go()},err);
})();
}