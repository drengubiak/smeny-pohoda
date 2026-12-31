import {firebaseConfig} from './config.js';
import {demo} from './demo.js';
import {add,monday,today,D,dn,dm,dl,DS,DL,DV,hm,hs,hh,mins,cap,times,wlab,T,MAX,nm,ac,iv,ROLE,day1,kind,range,free,absHit,blocked,can,dayOf,hint,hours,person,sum,dni,MN,iso,forP,part,tidy} from './lib.js';

/* musí byť rovnaká ako vo verzia.txt; podľa nej appka zistí, že je vonku nová */
const VER='2026-12-31 16:22';

const {live,say}=firebaseConfig?await import('./live.js'):{say:e=>e?.message||'Niečo sa nepodarilo.'};
const store=firebaseConfig?live(firebaseConfig):demo(window.SMENY?.people);
const NOTE=store.live?'':window.SMENY?.note||'Ukážka s vymyslenými menami. Zmeny sa po zatvorení neuložia.';

const $=i=>document.getElementById(i), E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const blank=()=>({who:S.user,kind:'dov',from:add(today(),1),to:add(today(),1),all:true,h1:'06:00',h2:'12:00',note:''});

/* ---------- stav ---------- */
const S={d:{people:[],shifts:[],abs:[],noc:[]},user:null,first:false,ready:false,setup:false,tab:'r',off:0,mo:1,my:false,per:'w',po:0,more:false,nt:'',na:true,day:'',form:{},err:'',names:'',dlg:null,busy:false,last:''};
let undo=null,tt=0,dirty=false;
const who=id=>S.d.people.find(p=>p.id===id);
const me=()=>who(S.user);
const isSef=()=>me()?.r==='sef';
const boss=()=>['sef','zas'].includes(me()?.r);
const sees=()=>me()&&me().r!=='sof';
const manages=p=>p.id!==S.user&&(isSef()||boss()&&['vid','sof'].includes(p.r));
/* nočná partia: šoféri, ktorí si medzi sebou sami píšu nočné */
const isNoc=()=>!boss()&&S.d.noc.includes(S.user);
const mayEdit=t=>boss()||t==='N'&&isNoc();
/* flow: rozpis na telefóne; na počítači je celý týždeň vedľa seba */
const wide=matchMedia('(min-width:1000px)');
const flow=()=>S.tab==='r'&&!wide.matches;
/* hodiny jedného človeka v smene: šéfovia každému, nočná partia len medzi sebou */
const mayH=(t,p)=>boss()||t==='N'&&isNoc()&&S.d.noc.includes(p);
const mon=()=>add(monday(today()),S.off*7);
const nowM=()=>{const n=new Date();return dn(today())*1440+n.getHours()*60+n.getMinutes()};

/* Zapíše zmeny a zapamätá si opačné, aby sa dali vrátiť. ops: {c: kolekcia, id, v: hodnota alebo null} */
function save(ops,msg){
 undo=ops.map(({c,id})=>({c,id,v:S.d[c].find(x=>x.id===id)||null}));
 const p=put(ops);if(msg)toast(msg,true);
 return p.catch(e=>toast('Neuložilo sa. '+say(e)))}

/* ---------- záznam činnosti ----------
   Ku každej zmene sa v tom istom zápise uloží, kto ju urobil, kedy a čo presne. + pridané, - odobraté, ~ zmenené. Čítajú ho len šéfovia. */
function lines(ops){
 const out=[],N=id=>who(id)?.n||'bývalý kolega',cut=t=>t.replace(/\s+/g,' ').slice(0,110);
 for(const{c,id,v}of ops){
  const o=S.d[c]?.find(x=>x.id===id);
  if(c==='shifts'){
   const s=v||o;if(!s)continue;
   const L=s=>(s.t==='X'?'iné hodiny '+hs(s.from)+' – '+hs(s.to):nm(s).toLowerCase())+', '+DS[D(s.date).getDay()].toLowerCase()+' '+dm(s.date),a=o?.who||[],b=v?.who||[];
   for(const p of b)if(!a.includes(p))out.push(`+ ${N(p)} → ${L(s)}${part(v,p)?', '+part(v,p):''}`);else if((o.h?.[p]||'')!==(v.h?.[p]||''))out.push(`~ ${N(p)}, ${L(s)}: ${part(v,p)||'celá smena'}`);
   for(const p of a)if(!b.includes(p))out.push(`- ${N(p)} ← ${L(s)}`);
   if(o&&v&&(o.from!==v.from||o.to!==v.to))out.push(`~ ${L(o)} → ${hs(v.from)} – ${hs(v.to)}`)}
  if(c==='abs'){const t=a=>(a.kind==='moz'?'môže':a.kind==='nem'?'nemôže':'dovolenka')+' '+range(a)+(a.note?', „'+a.note+'“':'');if(v)out.push(`${o?'~':'+'} ${N(v.who)}: ${t(v)}`);else if(o)out.push(`- ${N(o.who)}: ${t(o)}`)}
  if(c==='notes'){if(v)out.push(`+ poznámka${v.all?'':' pre šéfov'}: ${cut(v.text)}`);else if(o)out.push(`- poznámka: ${cut(o.text)}`)}}
 return out.length>9?[...out.slice(0,8),`… a ďalšie zmeny: ${out.length-8}`]:out}
const logOp=l=>({c:'log',id:'l'+rid(),v:{at:Date.now(),by:S.user,l:l.map(x=>x.slice(0,200))}});
/* keby databáza záznam odmietla, zmena sa uloží aj bez neho */
const put=ops=>{const l=lines(ops);return l.length?store.write([...ops,logOp(l)]).catch(e=>{if(/permission/.test(e?.code||e?.message||''))return store.write(ops);throw e}):store.write(ops)};
const jot=(...l)=>store.write([logOp(l.slice(0,9))]).catch(()=>{});
let offLog=null;
function openLog(days){offLog?.();S.dlg={k:'log',days,rows:S.dlg?.rows,seen:S.dlg?.seen};dialog();offLog=store.log(days,x=>{if(S.dlg?.k==='log'){S.dlg.rows=x;dialog()}})}

/* ---------- vzhľad ---------- */
const IC={cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',ok:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.4-3.6 2.8-5.5 6-5.5 1.3 0 2.4.3 3.4.9M14.5 17.5l2.3 2.3 4.2-4.6"/>',clk:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',ppl:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2 .7 3.2 2.4 3.5 5.1"/>',l:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',r:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>',d:'<path d="M5.5 9.5L12 16l6.5-6.5"/>',plus:'<path d="M12 6v12M6 12h12"/>',x:'<path d="M7 7l10 10M17 7L7 17"/>',note:'<path d="M6 3.8h12a2.2 2.2 0 0 1 2.2 2.2v8.2L14.2 20.2H6A2.2 2.2 0 0 1 3.8 18V6A2.2 2.2 0 0 1 6 3.8z"/><path d="M20 14.2h-3.8a2 2 0 0 0-2 2V20M8 8.6h8M8 12.4h4.5"/>',set:'<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="8.8" cy="17" r="2.3"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
/* logo so „smeny“: vedľa seba na telefóne a na prihlásení, pod sebou v bočnom menu na počítači.
   Nápis je obyčajná krivka bez vlastného výrezu, lebo iPhone naklonený výrez odstrihne. Vedľa loga stojí na úrovni spodku písmena A. */
const smeny=(x,y,k)=>`<use href="#smeny" transform="translate(${x} ${y}) rotate(-4) scale(${k}) translate(26 728)"/>`;
const mark=(c,w,h,t)=>`<svg class="logo ${c}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Pohoda smeny"><use href="#logo" width="1950" height="662"/>${t}</svg>`;
const logo=mark('lr',3150,712,smeny(1975,446,.243)),tall=mark('ls',1950,990,smeny(885,735,.2045));
/* '' = podľa telefónu, inak light alebo dark; pamätá sa v tomto prehliadači */
let mode='';try{mode=localStorage.getItem('smeny-vzhlad')||''}catch{}
const setMode=v=>{mode=v;if(v)document.documentElement.dataset.mode=v;else delete document.documentElement.dataset.mode;try{localStorage.setItem('smeny-vzhlad',v)}catch{}};
setMode(mode);
const seg=(label,items,on,act,pre)=>`<div class="seg" role="group" aria-label="${label}"><i class="th" data-g="${pre+act}" data-k="${items.findIndex(x=>x[0]===on)}" style="--n:${items.length};--k:${items.findIndex(x=>x[0]===on)}"></i>${items.map(([v,n])=>`<button type="button" id="${pre}${v}" data-a="${act}" data-v="${v}" aria-pressed="${on===v}">${n}</button>`).join('')}</div>`;
const modes=pre=>seg('Vzhľad',[['','Auto'],['light','Svetlý'],['dark','Tmavý']],mode,'mode',pre);
const err=()=>S.err?`<p class="err" role="alert">${E(S.err)}</p>`:'';
const errbox=()=>`<div class="errbox">${err()}</div>`;
/* iPhone má v appke na ploche vlastné prihlásenie, oddelené od Safari, preto treba najprv pridať na plochu */
const inSafari=/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone;
const btn=(t,b=t,c='main')=>`<button class="${c}" data-idle="${t}" data-busy="${b}"${S.busy?' disabled':''}>${S.busy?b:t}</button>`;
/* Formulár s heslom sa počas odosielania nesmie prekresliť, inak si telefón do kľúčenky uloží nesprávne heslo. Mení sa len tlačidlo a chyba. */
function upd(el){
 el.querySelectorAll('.errbox').forEach(x=>x.innerHTML=err());
 el.querySelectorAll('[data-busy]').forEach(b=>{b.disabled=S.busy;b.textContent=S.busy?b.dataset.busy:b.dataset.idle});
 el.querySelectorAll('[data-a=mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===mode));
 el.querySelectorAll('.th').forEach(t=>{const k=[...t.parentNode.querySelectorAll('button')].findIndex(b=>b.getAttribute('aria-pressed')==='true');t.dataset.k=k;t.style.setProperty('--k',k)});feel()}

/* ---------- prihlásenie ---------- */
const pass=(id,at)=>`<span class="pw"><input id="${id}" type="password" ${at} required><button type="button" data-a="eye" data-v="${id}">Ukázať</button></span>`;
function login(){
 const top=`<div class="cover">${logo}</div>`;
 if(!store.live)return top+`<form class="login panel" data-f="login"><h1>Rozpis smien</h1>
<label>Meno<select id="lname">${S.d.people.map(p=>`<option value="${p.id}"${p.id===S.last?' selected':''}>${E(p.n)}${p.r==='sof'?'':' ('+ROLE[p.r].toLowerCase()+')'}</option>`).join('')}</select></label>
<label>Heslo<input id="lpw" type="text" value="••••••••" readonly></label>
${btn('Prihlásiť sa')}${modes('lm')}<p class="small mute">Ukážka, heslo je už vyplnené. Vyskúšaj si ju za šéfa, za zástupcu aj za niektorého šoféra.</p></form>`;
 if(S.setup)return top+`<form class="login panel" data-f="setup"><h1>Prvé nastavenie</h1><p>Vytvor účet šéfa. Ostatných potom pridá on v časti Šoféri.</p>
<label>Meno a priezvisko šéfa<input id="lname" type="text" autocomplete="username" maxlength="40" required></label>
<label>Heslo (aspoň 8 znakov)${pass('lpw','autocomplete="new-password" minlength="8"')}</label><p class="small mute">Ulož si ho alebo zapíš. Zabudnuté heslo ti vie zmeniť len ďalší šéf.</p>
<label>Kód na prvé nastavenie<input id="lcode" type="text" autocapitalize="none" autocomplete="off" value="${E(location.hash.slice(1))}" required></label>${errbox()}
${btn('Vytvoriť účet','Vytváram…')}</form>`;
 return top+`<form class="login panel" data-f="login"><h1>Rozpis smien</h1>${inSafari?'<p class="tip"><b>Najprv si ju pridaj na plochu.</b> Ťukni na Zdieľať, potom Pridať na plochu, a prihlás sa až v appke z plochy. Inak sa budeš prihlasovať dvakrát.</p>':''}
<label>Meno a priezvisko<input id="lname" type="text" autocomplete="username" autocapitalize="words" value="${E(S.last)}" required></label>
<label>Heslo${pass('lpw','autocomplete="current-password"')}</label>${errbox()}
${btn('Prihlásiť sa','Prihlasujem…')}${modes('lm')}<p class="small mute">Meno aj heslo ti dá šéf. Prihlásiť sa stačí raz, telefón si ťa zapamätá.</p></form>`}

const pwForm=cls=>`<form class="f" data-f="pw"><input class="hid" type="text" autocomplete="username" value="${E(me().n)}" readonly tabindex="-1" aria-hidden="true"><label class="v">Terajšie heslo${S.first?' (tvoje telefónne číslo alebo to, čo ti prišlo)':''}${pass('pw0','autocomplete="current-password"')}</label><label class="v">Nové heslo (aspoň 8 znakov)${pass('pw1','autocomplete="new-password" minlength="8"')}</label><p class="small mute">Tlačidlom Ukázať si over, čo je v poli napísané.</p>${errbox()}${btn('Zmeniť heslo','Mením…',cls)}</form>`;
const firstPw=()=>`<div class="cover">${logo}</div><div class="login panel"><h1>Zvoľ si vlastné heslo</h1><p>Prvé heslo môžu poznať aj iní, preto si ho teraz zmeň. Potom sa ti otvorí rozpis.</p>${pwForm('main')}<button class="line" data-a="out">Odhlásiť</button></div>`;

/* ---------- animácie ----------
   Obrazovka sa kreslí celá nanovo, preto si pamätáme, kedy sa čo rozbehlo, a po prekreslení to pokračuje, nezačína odznova.
   t0: otvorenie appky, lístky priletia zospodu. fly: mená pridané do smien, priletia do lístka, až keď sa zavrie okno s výberom. */
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let t0=0,seen=null,intro=false;const fly=new Map(),IN=1700,FLY=1000;
function track(){
 const now=performance.now(),cur=new Map(S.d.shifts.map(s=>[s.id,s.who]));
 if(!t0&&!intro&&S.tab==='r')t0=now;
 if(seen&&t0&&now-t0>IN)for(const[id,w]of cur)for(const p of w)if(!seen.get(id)?.includes(p))fly.set(id+'|'+p,0);
 /* odobraté meno: lístok len krátko zapruží */
 if(seen&&t0&&now-t0>IN)for(const[id,w]of seen)if(w.some(p=>!cur.get(id)?.includes(p)))fly.set(id+'|',0);
 seen=cur;let n=0;
 for(const[k,t]of fly){const[id,p]=k.split('|');if(p&&!cur.get(id)?.includes(p)||t&&now-t>FLY)fly.delete(k);else if(!t&&!S.dlg)fly.set(k,now+70*n++)}}
const el=t=>`--el:${Math.round(t-performance.now())}ms`;
/* mv: kam sa obsah práve posúva (n ďalej, p späť, f zospodu); zmena týždňa hýbe dňami, zmena záložky celou stránkou */
const MV=620,mv={k:'',at:-1e4,page:false};
const move=(k,page=false)=>{mv.k=k;mv.at=performance.now();mv.page=page};
const moving=()=>performance.now()-mv.at<MV&&!(t0&&performance.now()-t0<IN)?` mv${mv.k}${mv.page?' pg':' mv'}" style="${el(mv.at)}`:'';
/* odozva na ťuknutie: prvok pruží, aj keď sa medzitým nakreslí nanovo */
const PO=360,tap={at:-1e4,find:null};let segs={};
function feel(){
 if(calm.matches)return;
 const now=performance.now(),e=now-tap.at<PO&&tap.find?.();
 if(e&&e.pop!==tap.at&&!e.closest('nav')){e.pop=tap.at;const s=e.matches('.b')?.965:e.matches('.mr,.row1,.p')?.98:e.matches('li')?.94:.9;
  e.animate([{transform:`scale(${s})`,filter:'brightness(1.2)'},{transform:`scale(${1+(1-s)*.4})`,filter:'brightness(1.07)',offset:.5},{transform:'none',filter:'none'}],{duration:PO,easing:'cubic-bezier(.25,.8,.3,1)'}).currentTime=now-tap.at}
 for(const t of document.querySelectorAll('.th')){
  const g=t.dataset.g,k=+t.dataset.k,m=segs[g]||(segs[g]={k,at:-1e4});
  if(m.k!==k){m.from=m.k;m.k=k;m.at=now}
  if(now-m.at<460&&m.from>=0&&t.sl!==m.at)t.sl=m.at,t.animate([{transform:`translateX(${m.from*100}%)`},{transform:`translateX(${k*100}%)`}],{duration:460,easing:'cubic-bezier(.3,1.35,.45,1)'}).currentTime=now-m.at}}
const touch=b=>{const q=b.id?()=>$(b.id):()=>b.isConnected?b:document.querySelector(`[data-a="${b.dataset.a}"][data-v="${CSS.escape(b.dataset.v||'')}"]`);tap.at=performance.now();tap.find=q};
const lands=(s,p)=>!S.dlg&&fly.get(s.id+'|'+p)||0;

/* ---------- rozpis ---------- */
const mates=s=>s.who.filter(x=>x!==S.user&&who(x)).map(x=>E(who(x).n)).join(', ');
const mineS=()=>S.d.shifts.filter(s=>s.who.includes(S.user)).map(s=>forP(s,S.user));
const next=()=>mineS().filter(s=>iv(s)[1]>nowM()).sort((a,b)=>iv(a)[0]-iv(b)[0])[0];
const left=s=>{const[a,b]=iv(s),n=nowM(),m=(a<=n?b:a)-n,d=m/1440|0,h=(m%1440)/60|0;return d?`${d} d ${h} h`:h?`${h} h ${m%60} min`:`${m} min`};
function mine(){
 const s=next(),wk=`<div><dt>Tento týždeň</dt><dd>${hh(hours(S.d.shifts,S.user,monday(today())))}</dd></div>`;
 if(!s)return`<section class="next panel c0"><dl class="figs"><div><dt>Najbližšia smena</dt><dd>Zatiaľ nič</dd></div>${wk}</dl><p>Keď ti niekto zapíše smenu, uvidíš ju tu.</p></section>`;
 const[w,on]=when(s),o=mates(s);
 return`<section class="next panel c${s.t}"><dl class="figs"><div><dt>${w}</dt><dd>${cap(ac(s))}</dd></div><div><dt>${on?'Do konca':'Do začiatku'}</dt><dd id="cd">${left(s)}</dd></div>${wk}</dl><p>${hm(s.from)} – ${hm(s.to)}${o?', spolu s tebou: '+o:''}</p></section>`}
/* to isté na telefóne v jednom riadku, ktorý sa dá rozbaliť; bez smeny sa neukáže nič */
const when=s=>{const g=dn(s.date)-dn(today()),on=iv(s)[0]<=nowM();return[on?'Práve máš':g===0?'Dnes máš':g===1?'Zajtra máš':DV[D(s.date).getDay()]+(g>6?' '+dm(s.date):'')+' máš',on]};
function stat(){
 const s=next();if(!s)return'';
 const[w,on]=when(s),o=mates(s);
 return`<div class="wrap"><section class="stat glass c${s.t}"><button type="button" data-a="more" id="more" aria-expanded="${S.more}"><u></u><b>${w} ${ac(s)}</b><span>${on?'ešte':'za'} <span id="cd">${left(s)}</span></span>${ic('d')}</button>${S.more?`<div><p>${hm(s.from)} – ${hm(s.to)}${o?', spolu s tebou: '+o:', nikto ďalší na smene nie je'}</p><p class="mute">Tento týždeň máš ${hh(hours(S.d.shifts,S.user,monday(today())))}.</p>${boss()&&!S.my?'<button class="line" data-a="mysh">Ukázať len moje smeny</button>':''}</div>`:''}</section></div>`}
/* kto má v zobrazenom týždni nahlásené, že nemôže */
const offs=(m=mon())=>{const l=S.d.abs.filter(a=>a.kind!=='moz'&&a.from<=add(m,6)&&a.to>=m).sort((a,b)=>a.from<b.from?-1:1);return S.d.people.map(p=>[p,l.filter(a=>a.who===p.id)]).filter(x=>x[1].length)};

/* pohľad Moje: jeden riadok na deň */
function myday(d){
 const L=mineS().filter(s=>s.date===d).sort((a,b)=>iv(a)[0]-iv(b)[0]);
 const ab=S.d.abs.filter(a=>a.who===S.user&&a.kind!=='moz'&&d>=a.from&&d<=a.to);
 return L.map(s=>{const o=mates(s);return`<div class="b own c${s.t}"><small><b>${nm(s)}</b><span>${hm(s.from)} – ${hm(s.to)}</span></small>${o?`<ul><li class="mute">Spolu s tebou</li>${o.split(', ').map(n=>`<li>${n}</li>`).join('')}</ul>`:'<span>Nikto ďalší na smene nie je.</span>'}</div>`}).join('')
 +ab.map(a=>`<div class="b e s"><span>${a.kind==='dov'?'Dovolenka':'Nahlásené, že nemôžeš'}${a.all?'':', '+hm(a.h1)+' – '+hm(a.h2)}</span></div>`).join('')}

function block(date,t,s){
 const x=s||{id:'',date,t,from:T[t].from,to:T[t].to,who:[]},l=x.who.filter(who),b=mayEdit(t),tg=b?'button':'div';
 if(!l.length&&!b&&t!=='D'&&t!=='N')return'';
 const at=b?` type="button" data-a="open" data-v="${date}|${t}|${x.id}"`:'';
 return`<${tg} class="b c${t}${l.length?'':' e'}${l.includes(S.user)?' own':''}${l.some(i=>lands(x,i))?' get':fly.get((x.id||date+'_'+t)+'|')&&!S.dlg?' chg':''}${!l.length&&t==='V'?' s':''}"${at}><small><span>${!l.length&&b?'+ ':''}${nm(x)}</span>${t==='X'?`<span>${hs(x.from)} – ${hs(x.to)}</span>`:''}</small>${l.length?`<ul>${l.map(i=>{const f=lands(x,i);return`<li class="${i===S.user?'me':''}${sees()&&blocked(S.d.abs,i,x)?' no':''}${f?' fly':''}"${f?` style="${el(f)}"`:''}${mayH(t,i)?` data-a="hrs" data-v="${x.id}|${i}"`:''}>${E(who(i).n)}${part(x,i)?` <small class="pt">${part(x,i)}</small>`:''}</li>`}).join('')}</ul>`:b?'':'<span class="small">zatiaľ nikto</span>'}</${tg}>`}

/* pás dní: šéf a zástupca vidia, ktoré smeny sú obsadené (denná, večerná, nočná), ostatní svoje smeny */
function strip(m,my){
 return`<div class="strip">${[0,1,2,3,4,5,6].map(i=>{
  const d=add(m,i),L=S.d.shifts.filter(s=>s.date===d),mi=L.filter(s=>s.who.includes(S.user));
  const all=boss()&&!my,bar=all?['D','V','N'].map(t=>L.some(s=>s.t===t)?`<u class="c${t}"></u>`:'<u></u>').join(''):mi.map(s=>`<u class="c${s.t}"></u>`).join('')||'<u></u>';
  return`<button data-a="go" data-v="${d}"${d===today()?' class="now"':d<today()?' class="past"':''} aria-label="${DL[D(d).getDay()]} ${dl(d)}"><i>${bar}</i>${DS[D(d).getDay()]}<b>${D(d).getDate()}</b>${all||!mi.length?'':`<span>${hs(mi[0].from)}–${hs(mi[0].to)}</span>`}</button>`}).join('')}</div>`}
/* jeden deň: vľavo denná, vpravo večerná a nočná; na telefóne je namiesto „+ Iné hodiny“ len malé plus */
function day(d,i,my){
 const L=S.d.shifts.filter(s=>s.date===d),g=t=>L.find(s=>s.t===t),X=L.filter(s=>s.t==='X').sort((a,b)=>a.from<b.from?-1:1);
 const xs=e=>X.filter(s=>(mins(s.from)>=1080)===e).map(s=>block(d,'X',s)).join(''),md=my?myday(d):'',is=d===today(),n=DL[D(d).getDay()];
 return`<article id="d${d}" class="day panel${is?' now':''}${i>4?' we':''}${my&&!md?' nil':''}" style="--i:${flow()&&!S.off?Math.max(0,dn(d)-dn(today())):i}" aria-label="${n} ${dl(d)}"><div class="dh"><b>${D(d).getDate()}</b><span>${cap(n)}</span>${is?'<em class="tag cG">Dnes</em>':''}${my&&!md?'<span class="mute" style="text-align:right">bez smeny</span>':''}${boss()&&!my?`<button class="line${flow()?' pl':''}" data-a="open" data-v="${d}|X|" aria-label="Pridať iné hodiny, ${n}">${flow()?ic('plus'):'+ Iné hodiny'}</button>`:''}</div>
${my?(md?`<div class="col">${md}</div>`:''):`<div class="col">${block(d,'D',g('D'))}${xs(false)}</div><div class="col">${block(d,'V',g('V'))}${xs(true)}${block(d,'N',g('N'))}</div>`}</article>`}
const ALL=[0,1,2,3,4,5,6],sunday=()=>D(today()).getDay()===0;
const list=(m,my)=>`<div class="week${my?' my':''}">${ALL.map(i=>day(add(m,i),i,my)).join('')}</div>`;
/* telefón: navrchu stojí logo, vlastná smena a týždeň, posúvajú sa len dni od pondelka do nedele; po otvorení je navrchu dnešok */
function top(){
 const n=S.off,m=add(monday(today()),n*7);
 return`${stat()}<div class="wrap"><div class="wh glass"><div class="wt"><h2>${wlab(n)}<span>${dm(m)} – ${dm(add(m,6))}</span></h2>${boss()&&!S.my?'':`<button class="line mo" data-a="my" data-v="${S.my?'':1}" id="mo" aria-pressed="${S.my}">Moje</button>`}<button class="line sq" data-a="jump" data-v="${n-1}" id="jl" aria-label="Predošlý týždeň"${n<=-8?' disabled':''}>${ic('l')}</button><button class="line sq" data-a="jump" data-v="${n+1}" id="jr" aria-label="Ďalší týždeň">${ic('r')}</button></div>${strip(m,S.my)}</div></div>`}
/* v nedeľu ide hneď za dneškom aj budúci týždeň, aby sa dal skladať */
function weeks(){
 const s=!S.off&&sunday()?[0,1]:[S.off];
 return`<div class="wrap flow">${s.map((n,x)=>{
  const m=add(monday(today()),n*7),k=sees()&&!S.my?offs(m).length:0;
  const t=(k?`<button class="line" data-a="offs" data-v="${n}" id="vo${n}">Voľno<i class="num">${k}</i></button>`:'');
  return(x?`<h2 class="was">${wlab(n)}<span>${dm(m)} – ${dm(add(m,6))}</span></h2>`:'')+(t?`<div class="tools">${t}</div>`:'')+list(m,S.my)}).join('')}</div>`}
/* šéf na počítači: hore je kalendár na 4 týždne, neobsadené smeny, voľná a jeho smena */
function deck(){
 const n=S.off,b=n<0?n:Math.max(0,n-3),w0=monday(today()),m=mon(),has=(d,t)=>S.d.shifts.some(s=>s.date===d&&s.t===t&&s.who.length);
 const cal=[0,1,2,3].map(i=>{const k=b+i,a=add(w0,k*7);
  return`<button type="button" class="mr${k===n?' on':''}" data-a="jump" data-v="${k}" id="mr${k}" aria-label="${wlab(k)}, ${dl(a)} – ${dl(add(a,6))}">${ALL.map(j=>{const d=add(a,j);return`<span class="${d===today()?'t':d<today()?'o':j>4?'w':''}"><b>${D(d).getDate()}</b><i>${['D','V','N'].map(t=>`<u${has(d,t)?' class="f"':''}></u>`).join('')}</i></span>`}).join('')}</button>`}).join('');
 const left7=ALL.map(j=>add(m,j)).filter(d=>d>=today());
 const miss=['D','V','N'].map(t=>[t,left7.filter(d=>!has(d,t))]);
 const by=offs(),s=next();
 return`<div class="wrap deck"><section class="panel"><h3>Kalendár</h3><div class="mh">${ALL.map(j=>`<span>${DS[(j+1)%7]}</span>`).join('')}</div>${cal}</section>
<section class="panel"><h3>Ešte neobsadené</h3>${!left7.length?'<p class="mute">Tento týždeň už prešiel.</p>':miss.map(([t,l])=>`<div class="ms c${t}"><b>${T[t].n}</b><span>${l.length?l.map(d=>`<button type="button" data-a="open" data-v="${d}|${t}|" aria-label="Obsadiť ${T[t].ac}, ${DL[D(d).getDay()]}">${DS[D(d).getDay()]}</button>`).join(''):'<em>všetko obsadené</em>'}</span></div>`).join('')}</section>
<section class="panel"><h3>Kto nemôže</h3>${by.length?`<ul>${by.slice(0,4).map(([p,x])=>`<li><b>${E(p.n)}</b><span>${x.map(a=>range(a)).join(', ')}</span></li>`).join('')}</ul>${by.length>4?`<button type="button" class="lk" data-a="offs" data-v="">Ukázať všetkých ${by.length}</button>`:''}`:'<p class="mute">Na tento týždeň nikto nič nenahlásil.</p>'}</section>
<section class="panel mys${s?' c'+s.t:''}"><h3>${s?when(s)[0]:'Tvoja smena'}</h3>${s?`<p class="big">${cap(ac(s))}</p><p>${hm(s.from)} – ${hm(s.to)}</p><p class="mute">${when(s)[1]?'ešte':'za'} <span id="cd">${left(s)}</span></p>`:'<p class="mute">Zatiaľ nemáš zapísanú žiadnu.</p>'}</section></div>`}
function week(){
 const m=mon(),n=S.off,my=S.my;
 let h=`<div class="wrap"><div class="bar"><button class="line sq" data-a="wk" data-v="-1" id="wp" aria-label="Predošlý týždeň">${ic('l')}</button>${n?'<button class="line" data-a="wk" data-v="0" id="w0">Dnes</button>':''}<button class="line sq" data-a="wk" data-v="1" id="wn" aria-label="Ďalší týždeň">${ic('r')}</button><h2>${wlab(n)}<span>${dl(m)} – ${dl(add(m,6))}</span></h2></div>
${strip(m,my)}<div class="tools">${seg('Čo zobraziť',[['','Všetci'],['1','Moje']],my?'1':'','my','v')}${sees()&&!(boss()&&!my)?`<button class="line" data-a="offs" data-v="" id="vo">Voľno${offs().length?`<i class="num">${offs().length}</i>`:''}</button>`:''}</div>`;
 return h+list(m,my)+'</div>'}

/* ---------- kto kedy môže ---------- */
const absList=(l,names)=>l.length?`<ul class="list">${l.map(a=>`<li><div><b>${names?E(who(a.who).n):cap(range(a))}</b><span class="tag ${a.kind==='dov'?'cX':'cV'}">${a.kind==='dov'?'Dovolenka':names?'Nemôže':'Nemôžem'}</span> ${names?range(a):''}${a.note?` <span class="mute">${E(a.note)}</span>`:''}</div>${names&&!boss()?'':`<button class="line" data-a="delabs" data-v="${a.id}">Zrušiť</button>`}</li>`).join('')}</ul>`:`<p class="mute">${names?'Zatiaľ nikto nič nenahlásil.':'Nemáš nič nahlásené.'}</p>`;
const upcoming=()=>S.d.abs.filter(a=>a.kind!=='moz'&&a.to>=today()&&who(a.who)).sort((a,b)=>a.from<b.from?-1:1);
const mbar=pre=>{const m=add(monday(today()),S.mo*7);return`<div class="bar"><button class="line sq" type="button" data-a="mw" data-v="-1" id="${pre}p" aria-label="Predošlý týždeň"${S.mo?'':' disabled'}>${ic('l')}</button><button class="line sq" type="button" data-a="mw" data-v="1" id="${pre}n" aria-label="Ďalší týždeň">${ic('r')}</button><h2>${wlab(S.mo)}<span>${dl(m)} – ${dl(add(m,6))}</span></h2>`};
/* týždeň jedného človeka s tlačidlami; pid je buď prihlásený, alebo ten, za koho to šéf vypĺňa */
function days(pid,pre){
 const own=pid===S.user,m=add(monday(today()),S.mo*7);
 return`${mbar(pre)}<button class="line" type="button" data-a="allcan" data-v="${pid}" id="${pre}a">${own?'Môžem':'Môže'} celý týždeň</button></div><ul class="days">${[0,1,2,3,4,5,6].map(i=>{
  const d=add(m,i),a=dayOf(S.d.abs,pid,d),sh=S.d.shifts.filter(s=>s.date===d&&s.who.includes(pid)).map(nm).join(', ').toLowerCase();
  return`<li><div><b>${cap(DL[D(d).getDay()])}</b><span class="mute small">${dm(d)}${sh?', '+sh:''}</span></div>${d<today()?'<span class="mute">už bolo</span>':!free(a)?`<span class="tag ${a.kind==='dov'?'cX':'cV'}">${a.kind==='dov'?'Dovolenka':own?'Nemôžem':'Nemôže'}${a.all?'':' '+hs(a.h1)+' – '+hs(a.h2)}</span>`:`<div class="seg yn" role="group" aria-label="${DL[D(d).getDay()]}"><button type="button" id="${pre}y${i}" class="y" data-a="set" data-v="${pid}|${d}|moz" aria-pressed="${a?.kind==='moz'}">${own?'Môžem':'Môže'}</button><button type="button" id="${pre}n${i}" class="n" data-a="set" data-v="${pid}|${d}|nem" aria-pressed="${a?.kind==='nem'}">${own?'Nemôžem':'Nemôže'}</button></div>`}</li>`}).join('')}</ul>`}
function matrix(){
 const m=add(monday(today()),S.mo*7),ds=[0,1,2,3,4,5,6].map(i=>add(m,i)),b=boss();
 return`<div class="wrap"><section class="box panel"><h1>Kto kedy môže</h1>${mbar('m')}</div>${b?'<p class="small mute" style="margin:-4px 0 10px">Volal ti šofér? Ťukni na jeho meno a vyplň to zaňho.</p>':''}<table class="mx"><thead><tr><th scope="col"><span class="small mute">Šofér</span></th>${ds.map(d=>`<th scope="col">${DS[D(d).getDay()]}<b>${D(d).getDate()}</b></th>`).join('')}</tr></thead><tbody>${S.d.people.map(p=>`<tr><th scope="row">${b?`<button type="button" data-a="days" data-v="${p.id}">${E(p.n)}</button>`:E(p.n)}</th>${ds.map(d=>{
  const a=dayOf(S.d.abs,p.id,d),k=!a?'':a.kind==='nem'&&!a.all?'cas':a.kind,w={'':'nevyjadrené',moz:'môže',nem:'nemôže',dov:'dovolenka',cas:'nemôže časť dňa'}[k];
  const tx={'':'',moz:'✓',nem:'✕',dov:'D',cas:'½'}[k],at=`class="m-${k||'0'}" aria-label="${E(p.n)} ${dm(d)}: ${w}" title="${w}"`;
  return`<td>${b?`<button type="button" id="m${p.id}${d}" data-a="cell" data-v="${p.id}|${d}" ${at}>${tx}</button>`:`<span role="img" ${at}>${tx}</span>`}</td>`}).join('')}</tr>`).join('')}</tbody></table>
<ul class="key small">${[['moz','✓','môže'],['nem','✕','nemôže'],['cas','½','nemôže časť dňa'],['dov','D','dovolenka'],['0','','zatiaľ nič']].map(([k,c,t])=>`<li><i class="m-${k}">${c}</i>${t}</li>`).join('')}</ul></section></div>`}
function absForm(){
 const f=S.form,b=boss(),seen=S.d.people.filter(p=>p.r!=='sof'&&p.id!==S.user).map(p=>E(p.n)).join(', ');
 return`<form class="f box panel" data-f="abs"><h2>Dovolenka alebo dlhšie voľno</h2>
${b?`<label class="v">Pre koho<select id="fw" data-k="who">${S.d.people.map(p=>`<option value="${p.id}"${p.id===f.who?' selected':''}>${E(p.n)}</option>`).join('')}</select></label>`:''}
${seg('Dôvod',[['dov','Dovolenka'],['nem',b?'Nemôže':'Nemôžem']],f.kind,'kind','k')}
<div class="row"><label>Od dňa<input type="date" id="from" data-k="from" value="${f.from}" min="${today()}" required></label><label>Do dňa<input type="date" id="to" data-k="to" value="${f.to}" min="${f.from}" required></label></div>
<label class="chk"><input type="checkbox" id="all" data-k="all"${f.all?' checked':''}>Celý deň</label>
${f.all?'':`<div class="row"><label>Od hodiny<select id="h1" data-k="h1">${times(f.h1)}</select></label><label>Do hodiny<select id="h2" data-k="h2">${times(f.h2,true)}</select></label></div>`}
<label class="v">Poznámka (nemusíš)<input type="text" id="note" data-k="note" maxlength="60" value="${E(f.note)}"></label>${err()}
<button class="main">Nahlásiť</button><p class="small mute">Okrem teba to uvidia: ${seen}. Ostatní šoféri nie.</p></form>`}
function cant(){
 const list=boss()?`<section class="box panel"><h2>Kto má nahlásené voľno</h2>${absList(upcoming(),true)}</section>`:`<section class="box panel"><h2>Tvoje nahlásené</h2>${absList(upcoming().filter(a=>a.who===S.user))}</section>`;
 return boss()?matrix()+`<div class="wrap two">${absForm()}${list}</div>`:`<div class="wrap two"><section class="box panel"><h1>Kedy môžeš robiť?</h1>${days(S.user,'o')}<p class="small mute" style="margin-top:12px">Ukladá sa to hneď. Druhým ťuknutím označenie zrušíš.</p></section><div class="stackd">${absForm()}${list}</div></div>`}

/* ---------- šoféri ---------- */
/* obdobie v Šoféroch: týždeň alebo mesiac; databáza posiela posledných 65 dní, ďalej dozadu sa preto nedá */
const BACK={w:-8,m:-1};
function period(){
 if(S.per==='w'){const a=add(monday(today()),S.po*7);return{a,b:add(a,6),t:wlab(S.po),p:dl(a)+' – '+dl(add(a,6))}}
 const d=new Date(),x=new Date(d.getFullYear(),d.getMonth()+S.po,1),y=new Date(d.getFullYear(),d.getMonth()+S.po+1,0);
 return{a:iso(x),b:iso(y),t:MN[x.getMonth()],p:String(x.getFullYear())}}
/* za menom počet smien v období, pod ním aké to boli a koľko dní a hodín */
const FORM={D:['denná','denné','denných'],V:['večerná','večerné','večerných'],N:['nočná','nočné','nočných'],X:['iná','iné','iných']};
const pl=(n,f)=>n+' '+f[n===1?0:n>1&&n<5?1:2];
function worked(p,{a,b}){
 const l=S.d.shifts.filter(s=>s.who.includes(p.id)&&s.date>=a&&s.date<=b).map(s=>forP(s,p.id)),n=nowM(),old=sum(l.filter(s=>iv(s)[1]<=n)),more=sum(l.filter(s=>iv(s)[1]>n));
 const f=x=>dni(x.n)+', '+hh(x.h),k={};for(const s of l)k[s.t]=(k[s.t]||0)+1;
 return`<b>${E(p.n)}<i class="cnt${l.length?'':' z'}" aria-label="${pl(l.length,['smena','smeny','smien'])}">${l.length}</i></b>`
 +(l.length?`<span class="kinds">${Object.keys(FORM).filter(t=>k[t]).map(t=>pl(k[t],FORM[t])).join(', ')}</span>${old.n?`<span class="mute">Odpracované ${f(old)}</span>`:''}${more.n?`<span class="mute">Naplánované ${f(more)}</span>`:''}`:'<span class="mute">Bez smeny</span>')}
function staff(){
 const q=period();
 return`<div class="wrap two"><section class="box panel"><h1 style="margin-bottom:6px">Šoféri (${S.d.people.length})</h1><div class="bar"><button class="line sq" type="button" data-a="po" data-v="-1" id="pp" aria-label="Predošlé obdobie"${S.po<=BACK[S.per]?' disabled':''}>${ic('l')}</button><button class="line sq" type="button" data-a="po" data-v="1" id="pn" aria-label="Ďalšie obdobie">${ic('r')}</button><h2>${q.t}<span>${q.p}</span></h2></div>${seg('Obdobie',[['w','Týždeň'],['m','Mesiac']],S.per,'per','e')}<p class="small mute" style="margin-top:10px">Číslo za menom je počet smien za zvolené obdobie, aj s naplánovanými.</p><ul class="list ppl">${S.d.people.map(p=>`<li><button class="row1" data-a="person" data-v="${p.id}"><span>${worked(p,q)}</span>${S.d.noc.includes(p.id)?'<span class="tag cN">Nočné</span>':''}${p.r==='sof'?'':`<span class="tag cG">${ROLE[p.r]}</span>`}${ic('r')}</button></li>`).join('')}</ul></section>
<form class="f box panel" data-f="addp"><h2>Pridať šoférov</h2><label class="v">Meno, priezvisko a telefón, každý na nový riadok<textarea id="names" placeholder="Jana Skúšobná 0905 123 456">${E(S.names)}</textarea></label>${err()}${btn('Pridať','Pridávam…')}<p class="small mute">${store.live?'Telefónne číslo bude jeho prvé heslo a po prihlásení si ho zmení. Číslo sa nikde neukladá. Ak ho nenapíšeš, appka vymyslí heslo sama.':'V hotovej appke každému vznikne aj heslo.'}</p></form></div>`}

/* ---------- poznámky ----------
   Pridať ju môže každý, šéfovia aj takú, ktorú vidia len oni. Mazať môže šéf všetky, ostatní len svoje. V telefóne majú vlastné tlačidlo, na počítači sú stále vľavo pod menu. */
let seenN=0;try{seenN=+localStorage.getItem('smeny-videne')||0}catch{}
let markN=seenN;
const hasN=()=>Array.isArray(S.d.notes);
const myN=()=>hasN()?S.d.notes.filter(n=>n.all||boss()):[];
const unread=()=>myN().filter(n=>n.at>seenN&&n.by!==S.user).length;
const sawN=()=>{const m=Date.now();try{localStorage.setItem('smeny-videne',m)}catch{}return m};
const ago=t=>{const x=new Date(t),d=iso(x),h=x.getHours()+':'+String(x.getMinutes()).padStart(2,'0');return d===today()?'dnes '+h:d===add(today(),-1)?'včera '+h:dm(d)+' '+h};
function noteBox(){
 const l=myN().sort((a,b)=>b.at-a.at);
 return`<form class="nf" data-f="note"><textarea id="nt" maxlength="500" rows="3" aria-label="Nová poznámka" placeholder="${!boss()||S.na?'Napíš poznámku pre všetkých':'Napíš poznámku len pre šéfov'}">${E(S.nt)}</textarea>${boss()?seg('Kto ju uvidí',[['1','Všetci'],['','Len šéfovia']],S.na?'1':'','na','nv'):''}<button class="main">Pridať</button></form>`
 +(l.length?`<ul class="nl">${l.map(n=>`<li class="${n.at>markN&&n.by!==S.user?'nw':''}${Date.now()-n.at<1500?' just" style="--el:'+(n.at-Date.now())+'ms':''}"><p>${E(n.text)}</p><span>${E(who(n.by)?.n||'Bývalý kolega')}, ${ago(n.at)}${n.all?'':', len pre šéfov'}</span>${boss()||n.by===S.user?`<button type="button" data-a="delnote" data-v="${n.id}" aria-label="Zmazať poznámku">${ic('x')}</button>`:''}</li>`).join('')}</ul>`:`<p class="mute nn">Zatiaľ tu nič nie je.</p>`)}

/* ---------- nastavenia ---------- */
const settings=()=>`<div class="wrap two"><section class="box panel set"><h1>Nastavenia</h1><p><b>${E(me().n)}</b><br><span class="mute">${ROLE[me().r]}</span></p>
<h2>Vzhľad</h2>${modes('sm')}
<h2>Appka</h2><button class="line" data-a="refresh" id="rf">Obnoviť appku</button><p class="small mute">Načíta najnovšiu verziu a čerstvý rozpis. Teraz máš verziu ${dm(VER.slice(0,10))} ${VER.slice(0,4)} o ${VER.slice(11)}.</p>
${boss()?'<h2>Záznam činnosti</h2><button class="line" data-a="log">Otvoriť záznam</button><p class="small mute">Kto, čo a kedy zmenil, s presným časom. Vidia ho len šéfovia.</p>':''}
<h2>Účet</h2>${store.live?'<button class="line" data-a="pass">Zmeniť heslo</button>':''}<button class="line" data-a="out">Odhlásiť sa</button></section></div>`;

/* ---------- okná ---------- */
const head=(c,t,p)=>`<div class="sh c${c}"><h2 id="dlgT">${t}</h2>${p?`<p>${p}</p>`:''}</div>`;
const done='<button class="main" type="button" data-a="close" id="done">Hotovo</button>';
const DLG={
 shift({s:o}){
  const m=monday(o.date),full=o.who.length>=MAX,A=S.d.abs,nc=!boss(),pool=nc?S.d.people.filter(p=>S.d.noc.includes(p.id)):S.d.people,rest=nc?o.who.filter(i=>!S.d.noc.includes(i)&&who(i)):[];
  const row=p=>{const on=o.who.includes(p.id),b=blocked(A,p.id,o),h=b?kind(b)+' '+range(b)+(b.note?', '+b.note:''):hint(S.d.shifts,p.id,o);
   return`<label class="p${b?' x':''}"><input type="checkbox" id="c-${p.id}" data-p="${p.id}"${on?' checked':''}${!on&&full?' disabled':''}><span>${E(p.n)}${h?`<em>${E(h)}</em>`:''}</span><span class="h mute small">${hh(hours(S.d.shifts,p.id,m))}</span>${on&&mayH(o.t,p.id)?`<button type="button" class="line hb" data-a="hrs" data-v="${o.id}|${p.id}" aria-label="${E(p.n)}, odkedy dokedy robí">${part(o,p.id)||'celá'}</button>`:''}</label>`};
  const no=pool.filter(p=>blocked(A,p.id,o)),ok=pool.filter(p=>!no.includes(p)),yes=ok.filter(p=>can(A,p.id,o)),un=ok.filter(p=>!yes.includes(p));
  const grp=(t,l,c='')=>l.length?`<h3${c}>${t}</h3>${l.map(row).join('')}`:'';
  return head(o.t,`${nm(o)}, ${DL[D(o.date).getDay()]} ${dl(o.date)}`,`${hm(o.from)} – ${hm(o.to)}${mins(o.to)<=mins(o.from)?' ďalšieho dňa':''}, vybraní ${o.who.length} z ${MAX}`)
  +`<div class="sb">${o.t==='X'?`<div class="row" style="margin-bottom:12px"><label>Od<select id="xf" data-x="from">${times(o.from)}</select></label><label>Do<select id="xt" data-x="to">${times(o.to,true)}</select></label></div>`:''}<p class="small mute">Vpravo sú hodiny v tomto týždni.</p>${nc?grp('Nočné si píšete medzi sebou',ok,' class="g"')+(rest.length?`<p class="small mute" style="margin-top:12px">Na smene je aj ${rest.map(i=>E(who(i).n)).join(', ')}. To môže zmeniť len šéf alebo zástupca.</p>`:''):grp('Napísali, že môžu',yes,' class="g"')+grp('Ešte nenapísali',un)}${grp('Nahlásili, že nemôžu',no)}</div><div class="sf">${o.who.length&&!rest.length?'<button class="line" data-a="clear" id="clr">Vyprázdniť</button>':''}${done}</div>`},
 /* odkedy dokedy robí jeden šofér v danej smene */
 hrs({id,p,back}){const s=S.d.shifts.find(s=>s.id===id),q=who(p);if(!s||!q||!s.who.includes(p))return'';
  const f=forP(s,p),[a,b]=iv(f);
  return head(s.t,E(q.n),`${nm(s)}, ${DL[D(s.date).getDay()]} ${dl(s.date)}`)+`<div class="sb"><div class="row" style="margin-top:12px"><label>Príde o<select id="hf" data-h="0">${times(f.from)}</select></label><label>Skončí o<select id="ht" data-h="1">${times(f.to,true)}</select></label></div><p style="margin-top:14px">Ráta sa ${hh((b-a)/60)}.</p>${s.h?.[p]?`<button class="line" type="button" style="width:100%;margin-top:12px" data-a="hfull">Celá smena, ${hs(s.from)} – ${hs(s.to)}</button>`:''}</div><div class="sf">${back?'':`<button class="line" data-a="open" data-v="${s.date}|${s.t}|${s.id}">Vybrať šoférov</button>`}${done}</div>`},
 days({id}){const p=who(id);return p?head('G',E(p.n),'Kedy môže a nemôže robiť')+`<div class="sb">${days(id,'q')}<p class="small mute" style="margin-top:12px">Ukladá sa to hneď. Dovolenku alebo časť dňa zapíšeš vo formulári pod prehľadom.</p></div><div class="sf">${done}</div>`:''},
 person({id}){const p=who(id);if(!p)return'';const mg=manages(p);
  return head('G',E(p.n),ROLE[p.r])+`<div class="sb">${isSef()&&p.id!==S.user?`<h3>Práva</h3>${seg('Práva',[['sef','Šéf'],['zas','Zástupca'],['vid','Prehľad'],['sof','Šofér']],p.r,'role','r-')}<p class="small mute" style="margin-top:10px">Šéf môže všetko a rozdáva práva. Zástupca vidí a mení všetko okrem práv. Prehľad je šofér, ktorý navyše vidí, kto kedy môže. Šofér vidí rozpis a hlási svoje dni.</p>${boss()&&['vid','sof'].includes(p.r)?`<label class="p" style="margin-top:12px"><input type="checkbox" id="noc" data-noc="${id}"${S.d.noc.includes(id)?' checked':''}><span>Píše si nočné<em>Nočné smeny si môže meniť sám s ostatnými, čo to majú zapnuté. Iné smeny nie.</em></span></label>`:''}`:''}
<div class="acts"><button class="line" data-a="days" data-v="${id}">Vyplniť, kedy môže</button>${mg?`<button class="line warn" data-a="askdel" data-v="${id}">Odobrať zo zoznamu</button>`:''}</div>${mg&&store.live?`<form class="f" data-f="newpw"><h3 style="margin-bottom:0">Zabudol heslo?</h3><label class="v">Telefónne číslo ako nové prvé heslo<input type="tel" id="tel" placeholder="Prázdne = appka vymyslí heslo"></label><button class="line"${S.busy?' disabled':''}>${S.busy?'Vytváram…':'Nastaviť nové heslo'}</button></form>`:''}${err()}</div><div class="sf">${done}</div>`},
 offs(){const m=mon(),by=offs();return head('V',by.length?'Kto nemôže':'Nikto nehlási voľno',dl(m)+' – '+dl(add(m,6)))+`<div class="sb">${by.length?`<ul class="offs">${by.map(([p,x])=>`<li><b>${E(p.n)}</b><span>${x.map(a=>(a.kind==='dov'?'dovolenka ':'')+range(a)+(a.note?', '+E(a.note):'')).join(', ')}</span></li>`).join('')}</ul>`:''}</div><div class="sf"><button class="line" data-a="allabs">Celý prehľad</button>${done}</div>`},
 ask({t,p,yes,a,v}){return head('V',t,p)+`<div class="sf" style="border:0"><button class="line" data-a="close">Nechať tak</button><button class="main" data-a="${a}" data-v="${v}" id="done">${yes}</button></div>`},
 creds({l}){return head('G',l.length>1?'Prihlasovacie údaje':'Heslo pre: '+E(l[0].n),'Heslá sa ukážu len teraz. Skopíruj ich a pošli každému len to jeho. Po prihlásení si ho zmení.')+`<ul class="sb creds">${l.map(x=>`<li><span class="mute small">Meno</span><code>${E(x.n)}</code><span class="mute small">Prvé heslo</span><code>${E(x.pw)}</code></li>`).join('')}</ul><div class="sf"><button class="line" data-a="copypw">Kopírovať všetko</button>${done}</div>`},
 /* okno ako terminál, najnovšie je dole */
 log({days,rows}){
  const l=rows&&[...rows].sort((a,b)=>a.at-b.at);let day='';
  const body=l===undefined?'<p class="tq">načítavam…</p>':l===null?'<p class="tq">Záznam sa nepodarilo načítať.</p>':!l.length?'<p class="tq">Zatiaľ žiadna zmena.</p>':l.map(x=>{const t=new Date(x.at),d=iso(t),h=d!==day?`<p class="td">${DL[t.getDay()]} ${dl(d)}</p>`:'';day=d;
   return h+`<div class="tr"><time>${t.toTimeString().slice(0,8)}</time><div><b>${E(who(x.by)?.n||'bývalý kolega')}</b>${x.l.map(q=>`<p class="${q[0]==='+'?'ta':q[0]==='-'?'tx':'tc'}">${E(q)}</p>`).join('')}</div></div>`}).join('');
  return`<div class="tm"><div class="th0"><i></i><i></i><i></i><h2 id="dlgT">záznam činnosti</h2><button type="button" data-a="close" id="done" aria-label="Zavrieť">${ic('x')}</button></div><div class="tb"><p class="tp">pohoda@smeny ~ % <b>zaznam --dni ${days}</b></p>${days<90?`<button type="button" class="to" data-a="logmore">[ ukázať ${days<30?30:90} dní ]</button>`:''}${body}<p class="tp">pohoda@smeny ~ % <i class="cur"></i></p></div></div>`},
 pass(){return head('G','Zmeniť heslo','')+`<div class="sb" style="padding-top:12px">${pwForm('main')}</div><div class="sf"><button class="line" type="button" data-a="close" style="flex:1">Zavrieť</button></div>`}
};
function dialog(){
 const el=$('dlg'),h=S.dlg&&DLG[S.dlg.k](S.dlg);
 if(!h){if(el.open)el.close();return}
 const a=document.activeElement?.id,top=el.dataset.k===S.dlg.k?el.scrollTop:0,isL=S.dlg.k==='log',low=isL&&el.open?el.scrollHeight-el.scrollTop:0;
 if(S.dlg.k==='pass'&&el.dataset.k==='pass'&&el.open)return upd(el);
 const tel=$('tel')?.value;el.innerHTML=h;el.dataset.k=S.dlg.k;if(tel&&$('tel'))$('tel').value=tel;if(!el.open)el.showModal();el.scrollTop=top;
 /* záznam drží miesto odspodu; kto je na konci, vidí nové riadky hneď */
 if(isL){el.scrollTop=!S.dlg.seen||low-el.clientHeight<90?el.scrollHeight:el.scrollHeight-low;if(S.dlg.rows)S.dlg.seen=true}
 (a&&el.querySelector('#'+CSS.escape(a)+':not(select)')||$('done'))?.focus({preventScroll:true});feel()}
/* okno sa zasunie a až potom zavrie */
function shutDlg(){
 const el=$('dlg');if(!el.open||el.classList.contains('bye'))return;
 if(calm.matches)return el.close();
 el.classList.add('bye');
 el.animate(wide.matches?[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px) scale(.97)'}]:[{transform:'none'},{transform:'translateY(100%)'}],{duration:210,easing:'cubic-bezier(.45,0,.85,.5)',fill:'forwards'}).onfinish=e=>{el.close();el.classList.remove('bye');e.target.cancel()}}
const openD=x=>{S.err='';S.dlg=x;dialog()};

/* ---------- kreslenie ---------- */
/* Obrazovka s heslom: tá istá sa len doplní, iná sa nakreslí. */
function auth(app,kind,html){if(app.dataset.auth===kind)upd(app);else{app.innerHTML=html();app.dataset.auth=kind}}
function draw(){
 dirty=false;
 const a=document.activeElement?.id,app=$('app');
 if(!S.ready){app.innerHTML=`<div class="wait">${logo}</div>`;return}
 const u=me();
 if(!u){auth(app,S.setup?'setup':'login',login);return}
 if(S.first){auth(app,'first',firstPw);return}
 delete app.dataset.auth;
 const tabs=[['r','Rozpis','cal'],...(boss()?[['n','Kto môže','ok'],['l','Šoféri','ppl']]:[['n','Kedy môžem','clk'],...(sees()?[['k','Kto môže','ok']]:[])]),...(hasN()&&!wide.matches?[['p','Poznámky','note']]:[]),['s','Nastavenia','set']];
 if(!tabs.some(t=>t[0]===S.tab))S.tab='r';
 /* čo je práve pod pásom týždňa, tam aj ostane, aj keď sa zmenia dni nad tým */
 const edge=()=>app.scrollTop+(app.querySelector('.pin')?.offsetHeight||0),an=app.querySelector('.pin')&&[...app.querySelectorAll('.flow .day')].find(e=>e.offsetTop+e.offsetHeight>edge()+20),y=an?an.offsetTop-edge():0;
 track();
 const hd=`<header>${logo+tall}</header>`,nv=`<nav aria-label="Menu"${tabs.length>4?' class="n5"':''}><i class="lens" aria-hidden="true"></i>${tabs.map(([k,n,i])=>`<button data-a="tab" data-v="${k}" id="t${k}"${S.tab===k?' aria-current="page"':''}>${ic(i)}${n}${k==='p'&&unread()?`<em class="bd" aria-label="nové">${unread()}</em>`:''}</button>`).join('')}</nav>`;
 const side=hasN()&&wide.matches?`<section class="nside"><h2>Poznámky</h2>${noteBox()}</section>`:'';if(side&&unread())sawN();
 app.innerHTML=`<div class="app${moving()}">${flow()?`<div class="pin">${hd}${top()}</div>${nv}`:`<aside>${hd}${nv}${side}</aside>`}
<main${t0&&performance.now()-t0<IN?` class="in" style="${el(t0)}"`:''}>${S.tab==='r'?flow()?weeks():(boss()&&!S.my?deck():`<div class="wrap top">${mine()}</div>`)+week():S.tab==='n'?cant():S.tab==='k'?matrix()+`<div class="wrap two"><section class="box panel"><h2>Kto má nahlásené voľno</h2>${absList(upcoming(),true)}</section></div>`:S.tab==='s'?settings():S.tab==='p'?`<div class="wrap two"><section class="box panel notes"><h1>Poznámky</h1>${noteBox()}</section></div>`:staff()}${NOTE?`<p class="wrap foot small mute">${E(NOTE)}</p>`:''}</main></div>`;
 if(a&&!$(a)?.matches('select'))$(a)?.focus({preventScroll:true});
 settle();feel();
 if(flow()){const e=an&&$(an.id);if(fresh)place('d'+today());else if(e)app.scrollTo({top:app.scrollTop+e.offsetTop-edge()-y,behavior:'instant'})}}
/* posunie deň tesne pod pás týždňa; fresh: kým sa človek obrazovky nedotkol, drží sa tam dnešok, aj keď ešte prichádzajú údaje */
let fresh=true;
for(const t of['pointerdown','touchstart','wheel','keydown'])document.addEventListener(t,()=>fresh=false,{passive:true,capture:true});
/* offsetTop, lebo getBoundingClientRect by počas príletu vrátil posunuté miesto */
function place(id,behavior='instant'){const a=$('app'),e=$(id),p=a.querySelector('.pin')?.offsetHeight||0;if(e)a.scrollTo({top:Math.min(e.offsetTop-p-4,Math.max(0,p+a.querySelector('main').offsetHeight-a.clientHeight)),behavior})}
const typing=()=>document.activeElement?.matches?.('input:not([type=checkbox]):not([readonly]),textarea,select');
/* Zmena z databázy neprekreslí stránku pod rukami tomu, kto práve píše. */
const refresh=()=>{if(typing()||hold){dirty=true;return}draw();if(S.dlg)dialog()};
/* začiatok rozpisu: dnešok; na počítači má šéf v nedeľu rovno budúci týždeň */
const home=()=>{S.off=isSef()&&wide.matches&&sunday()?1:0;S.day=today();fresh=true};
const toTop=()=>$('app').scrollTo({top:0,behavior:'instant'});
document.addEventListener('focusout',()=>setTimeout(()=>{if(dirty&&!typing())refresh();if(!keys())shut()},50));
/* Klávesnica: kým sa píše, spodná lišta je skrytá; po zatvorení vráti okno na miesto, iPhone ho vie nechať posunuté. */
const keys=()=>document.activeElement?.matches?.('input:not([type=checkbox]):not([type=date]):not([readonly]),textarea');
const shut=()=>{document.body.classList.remove('kb');if(window.scrollY||window.visualViewport?.offsetTop)window.scrollTo(0,0)};
document.addEventListener('focusin',()=>{if(keys())document.body.classList.add('kb')});
window.visualViewport?.addEventListener('resize',()=>{if(!keys())shut()});

/* ---------- sklenená šošovka v spodnej lište ----------
   Drží sa na zapnutom tlačidle. Keď po lište ideš prstom, pláva za ním na pružine, naťahuje sa a tlačidlá pod ňou zväčšuje; po pustení otvorí to, na ktorom stojí. */
const L={x:null,from:null,at:-1e4},SET=560;
let hold=null,skip=-1e4;
const at=(x,a,b)=>`translateX(${x}px) scale(${a},${b})`;
function settle(){
 const nav=document.querySelector('nav'),b=nav?.querySelector('[aria-current]'),e=nav?.querySelector('.lens');if(!b||wide.matches)return;
 const x=b.offsetLeft,now=performance.now();e.style.width=b.offsetWidth+'px';e.style.transform=at(x,1,1);
 if(L.x!==null&&L.x!==x&&now-L.at>SET){L.from=at(L.x,1,1);L.at=now}
 L.x=x;
 if(!calm.matches&&now-L.at<SET)e.animate([{transform:L.from},{transform:at(x,1.07,.93),offset:.5},{transform:at(x,.98,1.02),offset:.75},{transform:at(x,1,1)}],{duration:SET,easing:'cubic-bezier(.3,.7,.3,1)'}).currentTime=now-L.at}
function swim(){
 const h=hold;if(!h)return;
 h.up+=(1-h.up)*.2;h.v=(h.v+(h.tx-h.x)*.19)*.68;h.x+=h.v;
 const st=Math.min(.32,Math.abs(h.v)*.02),near=h.bs.reduce((a,b)=>Math.abs(b.c-h.x)<Math.abs(a.c-h.x)?b:a);
 h.now=at(h.x-h.w/2,1+.1*h.up+st,1+.16*h.up-st*.4);h.e.style.transform=h.now;
 for(const b of h.bs){const k=Math.max(0,1-Math.abs(b.c-h.x)/(h.w*1.15))**1.5*h.up;b.e.style.transform=`translateY(${-3*k}px) scale(${1+.2*k})`;b.e.classList.toggle('on',b===near)}
 h.nav.style.transform=`translateX(${(h.tx-h.W/2)*.018*h.up}px) scale(${1+.012*h.up})`;
 requestAnimationFrame(swim)}
document.addEventListener('pointerdown',e=>{
 const nav=e.target.closest?.('nav');if(!nav||hold||wide.matches||calm.matches||e.button)return;
 const l=nav.querySelector('.lens'),box=nav.getBoundingClientRect(),w=l.offsetWidth,W=box.width;
 hold={nav,e:l,w,W,left:box.left,top:box.top,id:e.pointerId,x:(L.x||0)+w/2,v:0,up:0,bs:[...nav.querySelectorAll('button')].map(b=>({e:b,c:b.offsetLeft+b.offsetWidth/2})),far:false};
 hold.go=x=>hold.tx=Math.min(W-w/2-3,Math.max(w/2+3,x-hold.left));hold.go(e.clientX);l.getAnimations().forEach(a=>a.cancel());nav.classList.add('hold');swim()});
document.addEventListener('pointermove',e=>{if(hold?.id===e.pointerId){hold.go(e.clientX);hold.far=e.clientY<hold.top-90}});
function drop(e,ok){
 const h=hold;if(h?.id!==e.pointerId)return;
 hold=null;skip=performance.now();L.from=h.now||at(L.x,1,1);L.at=skip;L.x=null;
 const b=h.bs.reduce((a,b)=>Math.abs(b.c-h.tx)<Math.abs(a.c-h.tx)?b:a);
 h.nav.classList.remove('hold');h.nav.style.transform='';h.bs.forEach(b=>{b.e.style.transform='';b.e.classList.remove('on')});
 if(ok&&!h.far)A.tab(b.e.dataset.v);else draw()}
document.addEventListener('pointerup',e=>drop(e,true));document.addEventListener('pointercancel',e=>drop(e,false));
/* ťuknutie už vybavilo pustenie prsta, klik po ňom sa preskočí; klávesnica a VoiceOver idú cez klik */
document.addEventListener('click',e=>{if(e.detail&&performance.now()-skip<450&&e.target.closest?.('nav')){e.stopPropagation();e.preventDefault()}},true);

function toast(msg,canUndo){clearTimeout(tt);$('toast').innerHTML=`<span>${E(msg)}</span>${canUndo?'<button data-a="undo">Vrátiť</button>':''}`;tt=setTimeout(()=>$('toast').textContent='',7000);
 if(!calm.matches)$('toast').animate([{opacity:0,transform:'translateY(34px) scale(.94)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.2,1.3,.4,1)'})}

/* ---------- akcie ---------- */
const setDay=(id,d,k)=>{const a=dayOf(S.d.abs,id,d),n=k&&day1(id,k,d),ops=[];if(a&&a.id!==n?.id)ops.push({c:'abs',id:a.id,v:null});if(n)ops.push({c:'abs',id:n.id,v:n});return ops};
const saveShift=()=>{const s=S.dlg.s=tidy(S.dlg.s);save([{c:'shifts',id:s.id,v:s.who.length?{...s}:null}]);dialog()};
const saveH=(from,to)=>{const{id,p}=S.dlg,s=S.d.shifts.find(s=>s.id===id);if(!s)return;const h={...s.h};if(from===s.from&&to===s.to)delete h[p];else h[p]=from+'-'+to;save([{c:'shifts',id,v:tidy({...s,h})}])};
async function run(fn){S.busy=true;S.err='';draw();if(S.dlg)dialog();try{await fn()}catch(e){S.err=say(e)}S.busy=false;draw();if(S.dlg)dialog()}
const A={
 tab(v){const o='rnklps';if(v==='p'){markN=seenN;seenN=sawN()}if(v!==S.tab)move(o.indexOf(v)>o.indexOf(S.tab)?'n':'p',true);if(v==='r'){if(boss())S.my=false;home()}S.tab=v;S.err='';$('toast').textContent='';toTop();draw()},
 jump(v){if(+v!==S.off)move(+v>S.off?'n':'p');S.off=Math.max(-8,+v);if(!S.off)fresh=true;toTop();draw()},
 mysh(){S.dlg=null;dialog();S.tab='r';S.my=true;home();draw()},
 pass(){openD({k:'pass'})},
 log(){S.err='';S.dlg=null;openLog(7)},
 logmore(){openLog(S.dlg.days<30?30:90)},
 na(v){S.na=!!v;draw()},
 delnote(v){save([{c:'notes',id:v,v:null}],'Poznámka je zmazaná.')},
 refresh(v,b){b.disabled=true;b.textContent='Obnovujem…';renew(true)},
 eye(v,b){const i=$(v),on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Skryť':'Ukázať'},
 mode(v){setMode(v);draw();if(S.dlg)dialog()},
 out(){S.dlg=null;dialog();$('toast').textContent='';store.logout()},
 go(v){place('d'+v,'smooth');if(!calm.matches)$('d'+v)?.animate([{},{transform:'scale(1.018)',boxShadow:'0 0 0 2px var(--g),0 0 34px var(--glow)',offset:.45},{}],{duration:720,delay:220,easing:'ease-in-out'})},
 more(){const h=()=>document.querySelector('.stat')?.offsetHeight||0,a=h();S.more=!S.more;draw();if(!calm.matches)document.querySelector('.stat')?.animate([{height:a+'px'},{height:h()+'px'}],{duration:320,easing:'cubic-bezier(.2,1.1,.35,1)'})},
 wk(v){move(!+v?S.off>0?'p':'n':+v>0?'n':'p');S.off=+v?S.off+ +v:0;draw()},
 my(v){move('f');S.my=!!v;if(flow()&&!S.off)fresh=true;draw()},
 per(v){move('f');S.per=v;S.po=0;draw()},
 po(v){move(+v>0?'n':'p');S.po=Math.max(BACK[S.per],S.po+ +v);draw()},
 open(v){const[date,t,id]=v.split('|'),s=S.d.shifts.find(s=>s.id===id);
  openD({k:'shift',s:s?{...s,who:boss()?s.who.filter(who):[...s.who]}:{id:date+'_'+t+(t==='X'?'_'+rid():''),date,t,from:T[t].from||'06:00',to:T[t].to||'12:00',who:[]}})},
 clear(){S.dlg.s.who=[];saveShift()},
 close(){const b=S.dlg?.back;if(!b)return shutDlg();const s=S.d.shifts.find(x=>x.id===b.s.id);S.dlg=s?{k:'shift',s:{...s,who:[...s.who]}}:b;dialog()},
 hrs(v){const[id,p]=v.split('|');openD({k:'hrs',id,p,back:S.dlg?.k==='shift'?S.dlg:null})},
 hfull(){const s=S.d.shifts.find(s=>s.id===S.dlg.id);saveH(s.from,s.to);dialog()},
 offs(v){if(v)S.off=+v;openD({k:'offs'})},
 allabs(){S.dlg=null;dialog();A.tab(boss()?'n':'k')},
 kind(v){S.form.kind=v;draw()},
 mw(v){move(+v>0?'n':'p');S.mo=Math.max(0,S.mo+ +v);draw();if(S.dlg)dialog()},
 days(v){openD({k:'days',id:v})},
 set(v){const[id,d,k]=v.split('|'),on=dayOf(S.d.abs,id,d)?.kind===k;save(setDay(id,d,on?'':k));
  const sh=!on&&k==='nem'?S.d.shifts.filter(s=>s.date===d&&s.who.includes(id)):[];
  if(sh.length)toast(id===S.user?`Vtedy už máš zapísanú ${sh.map(ac).join(', ')}. Šéf to uvidí pri tvojom mene.`:`Vtedy už je v rozpise na ${sh.map(ac).join(', ')}, meno je tam prečiarknuté.`)},
 allcan(id){const m=add(monday(today()),S.mo*7),ops=[];for(let i=0;i<7;i++){const d=add(m,i);if(d>=today()&&!dayOf(S.d.abs,id,d))ops.push(...setDay(id,d,'moz'))}if(ops.length)save(ops)},
 cell(v){const[id,d]=v.split('|'),a=dayOf(S.d.abs,id,d);
  if(!free(a))return toast(`${who(id).n}: ${kind(a)} ${range(a)}, zrušíš to v zozname nižšie.`);
  if(d<today())return toast('Tento deň už bol.');
  save(setDay(id,d,!a?'moz':a.kind==='moz'?'nem':''))},
 delabs(v){save([{c:'abs',id:v,v:null}],'Zrušené.')},
 person(v){openD({k:'person',id:v})},
 role(v){const p=who(S.dlg.id);if(p.r!==v)run(async()=>{await store.setRole(p,v);jot(`~ ${p.n}: práva ${ROLE[v]}`)})},
 askdel(v){const p=who(v);openD({k:'ask',t:`Odobrať: ${E(p.n)}?`,p:'Zmizne zo zoznamu aj z budúcich smien a už sa neprihlási. Nedá sa to vrátiť.',yes:'Odobrať',a:'delp',v})},
 delp(v){const p=who(v);S.dlg=null;dialog();run(async()=>{await store.removePerson(p);jot(`- šofér ${p.n}`);toast('Odobraté: '+p.n+'.')})},
 copypw(){const t=S.dlg.l.map(x=>`Rozpis smien: ${location.origin+location.pathname}\nOtvor odkaz v Safari, daj Zdieľať a Pridať na plochu. Prihlás sa až v appke z plochy.\nMeno: ${x.n}\nPrvé heslo: ${x.pw}\nPotom si zvolíš vlastné heslo, to prvé prestane platiť.`).join('\n\n');navigator.clipboard.writeText(t).then(()=>toast('Skopírované.'),()=>toast('Nepodarilo sa skopírovať, označ text prstom.'))},
 undo(){if(undo){const u=undo;undo=null;$('toast').textContent='';put(u).catch(e=>toast(say(e)))}}
};
const F={
 note(){const text=S.nt.trim();if(!text){$('nt').focus();return}document.activeElement?.blur();S.nt='';const all=!boss()||S.na;save([{c:'notes',id:'n'+rid(),v:{text,by:S.user,at:Date.now(),all}}],all?'Poznámku vidia všetci.':'Poznámku vidia len šéfovia.')},
 login(){const n=$('lname').value,p=$('lpw').value;S.last=n;run(()=>store.login(n,p))},
 setup(){const n=$('lname').value.trim(),p=$('lpw').value,c=$('lcode').value.trim();run(async()=>{await store.setup(n,p,c);history.replaceState(null,'',location.pathname)})},
 pw(){const a=$('pw0').value,b=$('pw1').value;const fst=S.first;run(async()=>{await store.changePw(a,b);jot(fst?'+ prvé prihlásenie, vlastné heslo':'~ zmena vlastného hesla');S.dlg=null;dialog();toast('Heslo je zmenené.')})},
 newpw(){const p=who(S.dlg.id),t=$('tel').value.trim();if(t&&!person('x '+t).tel){S.err='Telefónne číslo má mať aspoň 9 číslic.';return dialog()}run(async()=>{S.dlg={k:'creds',l:[await store.resetPw(p,t)]};jot(`~ ${p.n}: nové prvé heslo`)})},
 abs(){
  const f=S.form;S.err=!f.from||!f.to?'Vyber dni.':f.to<f.from?'Deň „do“ je skôr ako deň „od“.':!f.all&&mins(f.h2)<=mins(f.h1)?'Hodina „do“ musí byť neskôr ako hodina „od“.':'';
  if(S.err)return draw();
  const a={...f,id:'a'+rid(),who:boss()&&who(f.who)?f.who:S.user,note:f.note.trim()};
  const hit=S.d.shifts.filter(s=>s.date>=today()&&s.who.includes(a.who)&&absHit(a,forP(s,a.who))).map(s=>ac(s)+' '+dm(s.date));
  S.form=blank();document.activeElement?.blur();
  save([{c:'abs',id:a.id,v:a},...(a.all?S.d.abs.filter(x=>x.who===a.who&&x.kind==='moz'&&x.from>=a.from&&x.from<=a.to).map(x=>({c:'abs',id:x.id,v:null})):[])],
   hit.length?boss()?`Zapísané. Vtedy už je v rozpise na ${hit.join(', ')}, meno je tam prečiarknuté.`:`Nahlásené. Vtedy už máš zapísanú ${hit.join(', ')} a šéf to uvidí pri tvojom mene.`:boss()?'Zapísané.':'Nahlásené, šéf to uvidí.')},
 addp(){
  const l=$('names').value.split('\n').map(person).filter(p=>p.n),dup=l.filter((x,i)=>[...S.d.people,...l.slice(0,i)].some(p=>p.n.toLowerCase()===x.n.toLowerCase())).map(x=>x.n);
  if(dup.length){S.err='Toto meno je tam dvakrát alebo už je v zozname: '+dup.join(', ')+'.';return draw()}
  if(l.length)run(async()=>{const c=await store.addPeople(l);S.names='';jot(...l.map(x=>`+ šofér ${x.n}`));if(store.live)S.dlg={k:'creds',l:c};else toast('Pridané: '+l.map(x=>x.n).join(', ')+'.')})}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){touch(b);A[b.dataset.a](b.dataset.v,b);feel()}else if(e.target===$('dlg'))shutDlg()});
document.addEventListener('submit',e=>{e.preventDefault();F[e.target.dataset.f]?.()});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset.k;
 if(k){S.form[k]=t.type==='checkbox'?t.checked:t.value;if(k==='from'&&S.form.to<t.value){S.form.to=t.value;$('to').value=t.value}if(k==='from')$('to').min=t.value;if(k==='all')draw()}
 if(t.dataset.noc){const id=t.dataset.noc;const on=t.checked;run(async()=>{await store.setNoc(on?[...S.d.noc,id]:S.d.noc.filter(x=>x!==id));jot(`~ ${who(id)?.n}: píše si nočné, ${on?'zapnuté':'vypnuté'}`)})}
 if(t.id==='names')S.names=t.value;
 if(t.id==='nt')S.nt=t.value;
 /* iPhone po výbere otvorí zoznam znova, ak sa naň vráti kurzor, preto ho políčko hneď pustí */
 if(t.dataset.x||t.dataset.h)t.blur();
 if(t.dataset.x){S.dlg.s[t.dataset.x]=t.value;if(S.dlg.s.who.length)saveShift();else dialog()}
 if(t.dataset.h)saveH($('hf').value,$('ht').value);
 if(t.dataset.p){const s=S.dlg.s,p=t.dataset.p;s.who=s.who.includes(p)?s.who.filter(x=>x!==p):[...s.who,p];tap.at=performance.now();tap.find=()=>$('c-'+p)?.closest('.p');saveShift()}});
$('dlg').addEventListener('close',()=>{offLog?.();offLog=null;S.dlg=null;if(me()){S.err='';draw()}});
setInterval(()=>{const c=$('cd'),s=c&&next();if(s)c.textContent=left(s)},30000);

/* ---------- nová verzia ----------
   GitHub dovolí telefónu držať staré súbory 10 minút, preto ich obnovenie stiahne nanovo a až potom načíta stránku. */
const mem=(k,v)=>{try{return v===undefined?sessionStorage.getItem(k):sessionStorage.setItem(k,v)}catch{return null}};
async function renew(told){
 const own=performance.getEntriesByType('resource').map(r=>r.name).filter(u=>u.startsWith(location.origin+'/'));
 await Promise.allSettled([location.pathname,...new Set(own)].map(u=>fetch(u,{cache:'reload'})));
 if(told)mem('smeny-hotovo','1');location.reload()}
/* pri otvorení a návrate: ak je vonku nová verzia a nikto nič nepíše, appka sa obnoví sama, pre každú verziu len raz */
async function check(){
 if(!store.live)return;
 try{
  const r=await fetch('verzia.txt',{cache:'no-store'}),v=r.ok?(await r.text()).trim():'';
  if(!/^\d{4}-/.test(v)||v===VER||mem('smeny-verzia')===v||S.dlg||S.busy||typing()||[...document.querySelectorAll('#app input:not([type=checkbox]):not([readonly]),textarea')].some(i=>i.value))return;
  mem('smeny-verzia',v);if(mem('smeny-verzia')===v)renew()
 }catch{}}

/* ---------- úvod ----------
   Pohyb loga je v style.css a beží už od prvého vykreslenia. Tu sa len počká, kým dohrá a kým je appka načítaná, a logo odletí na svoje miesto. */
const LEAD=1650;
function open1(){
 const o=$('intro');if(!o)return;
 if(calm.matches){o.hidden=true;return}
 o.hidden=false;o.classList.remove('go');intro=true;t0=0;document.body.classList.add('fly1');
 const born=performance.now(),run=()=>{const a=o.querySelector('.i2').getAnimations()[0];return a?.startTime!=null?document.timeline.currentTime-a.startTime:performance.now()-born};
 const wait=()=>{if(!intro)return;if(run()<LEAD||!S.ready&&performance.now()-born<6000)return setTimeout(wait,40);leave()};
 o.onclick=()=>S.ready&&leave();wait()}
function leave(){
 if(!intro)return;intro=false;
 const o=$('intro'),l=o.querySelector('.il');o.classList.add('go');draw();
 const to=document.querySelector('#app .logo.lr')?.getBoundingClientRect(),a=l.getBoundingClientRect(),ease='cubic-bezier(.6,0,.12,1)';
 const end=()=>{o.hidden=true;o.classList.remove('go');document.body.classList.remove('fly1')};
 o.querySelector('.ib').animate([{opacity:1},{opacity:0}],{duration:460,delay:60,fill:'both',easing:'ease-in-out'});
 const go=to?.width?l.animate([{transform:'none'},{transform:`translate(${to.left+to.width/2-a.left-a.width/2}px,${to.top+to.height/2-a.top-a.height/2}px) scale(${to.width/a.width})`}],{duration:640,easing:ease,fill:'both'}):l.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.12)'}],{duration:420,easing:ease,fill:'both'});
 go.onfinish=()=>{end();o.getAnimations({subtree:true}).forEach(x=>x.cancel())}}

/* otočenie tabletu a návrat do appky na druhý deň */
const again=f=>{if(S.ready&&me()&&!S.first&&!S.dlg&&!typing()){f?.();draw()}};
wide.addEventListener('change',()=>again());
let gone=0;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){gone=Date.now();return}
 check();
 const nd=S.day!==today();if(nd||gone&&Date.now()-gone>60000)again(()=>{if(S.tab==='r')t0=0;if(nd)home()});
 if(gone&&Date.now()-gone>900000&&!S.dlg&&!typing())open1()});

/* ---------- štart ---------- */
open1();
draw();
store.start(x=>{
 if(x.error){toast(say(x.error));return}
 if(x.gone)toast('Tento účet už nemá prístup. Ozvi sa šéfovi.');
 const was=S.user;Object.assign(S,x);
 if(S.user!==was){
  if(was&&!store.live)S.last=was;
  t0=0;seen=null;fly.clear();S.dlg=null;$('dlg').open&&$('dlg').close();S.tab='r';S.err='';S.my=false;S.mo=1;S.per='w';S.po=0;S.form=blank();
  home();dirty=false;toTop();draw()}
 else refresh()});
check();
if(mem('smeny-hotovo')){try{sessionStorage.removeItem('smeny-hotovo')}catch{}toast('Appka je obnovená.')}
