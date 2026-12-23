if(!window.claude&&(location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))){
const K='rf-lokal',L=[];let S={};try{S=JSON.parse(localStorage.getItem(K))||{}}catch{}
const snap=p=>({id:p.split('/')[1],exists:p in S,data:()=>S[p],metadata:{fromCache:false}});
const all=c=>({docs:Object.keys(S).filter(k=>k.startsWith(c+'/')).map(snap),metadata:{fromCache:false}});
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}L.forEach(([c,f])=>f(all(c)))};
const doc=p=>({get:async()=>snap(p),set:async d=>{S[p]=d;save()},update:async d=>{S[p]={...S[p],...d};save()},delete:async()=>{delete S[p];save()}});
const db={doc,collection:c=>({doc:()=>doc(c+'/'+Date.now()+Math.random().toString(36).slice(2,7)),onSnapshot:f=>{L.push([c,f]);setTimeout(()=>f(all(c)))}})};
window.claude={use:async k=>k==='db'?db:null};
}