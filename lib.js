// Dátumy, typy smien a pravidlá, ktoré nepotrebujú obrazovku ani databázu.
const p2=n=>String(n).padStart(2,'0');
export const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
export const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
export const today=()=>iso(new Date());
export const monday=s=>add(s,-((D(s).getDay()+6)%7));
export const dn=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
export const DS=['Ne','Po','Ut','St','Št','Pi','So'];
export const DL=['nedeľa','pondelok','utorok','streda','štvrtok','piatok','sobota'];
export const DV=['V nedeľu','V pondelok','V utorok','V stredu','Vo štvrtok','V piatok','V sobotu'];
const MG=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];
export const dm=s=>{const d=D(s);return d.getDate()+'. '+(d.getMonth()+1)+'.'};
export const dl=s=>{const d=D(s);return d.getDate()+'. '+MG[d.getMonth()]};
export const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
export const hm=t=>t.replace(/^0(?=\d)/,'');
export const hs=t=>hm(t).replace(':00','');
export const cap=s=>s[0].toUpperCase()+s.slice(1);
export const hh=n=>String(Math.round(n*10)/10).replace('.',',')+' h';
export const times=(v,end)=>{let h='';for(let i=end?30:0;i<=(end?1440:1410);i+=30){const t=p2(i/60|0)+':'+p2(i%60);h+=`<option value="${t}"${t===v?' selected':''}>${hm(t)}</option>`}return h};
export const wlab=n=>n===0?'Tento týždeň':n===1?'Budúci týždeň':n===-1?'Minulý týždeň':n>0?`O ${n} ${n<5?'týždne':'týždňov'}`:`Pred ${-n} týždňami`;

export const T={
 D:{n:'Denná',ac:'dennú',po:'po dennej',pred:'pred dennou',from:'06:00',to:'18:00'},
 V:{n:'Večerná',ac:'večernú',po:'po večernej',pred:'pred večernou',from:'18:00',to:'24:00'},
 N:{n:'Nočná',ac:'nočnú',po:'po nočnej',pred:'pred nočnou',from:'18:00',to:'06:00'},
 X:{n:'Iné hodiny',ac:'smenu',po:'po inej smene',pred:'pred inou smenou'}};
export const MAX=5;
export const nm=s=>T[s.t].n;
export const ac=s=>T[s.t].ac;
export const iv=s=>{if(s._iv)return s._iv;const o=dn(s.date)*1440,a=o+mins(s.from);let b=o+mins(s.to);if(b<=a)b+=1440;return[a,b]};

/* Kto nejde celú smenu, má v s.h zapísané „od-do“. forP vráti smenu tak, ako ju robí on, part je popis k menu, tidy zahodí časy ľudí, ktorí už na smene nie sú. */
export const forP=(s,id)=>{const h=s.h?.[id];if(!h)return s;
 const[from,to]=h.split('-'),o=dn(s.date)*1440,late=mins(s.to)<=mins(s.from)&&mins(from)<mins(s.to);
 const a=o+mins(from)+(late?1440:0);let b=o+mins(to);while(b<=a)b+=1440;
 return{...s,from,to,_iv:[a,b]}};
export const part=(s,id)=>{const h=s.h?.[id];if(!h)return'';const[a,b]=h.split('-');return b===s.to?'od '+hs(a):a===s.from?'do '+hs(b):hs(a)+' – '+hs(b)};
export const tidy=s=>{const v={...s};if(v.h){v.h=Object.fromEntries(Object.entries(v.h).filter(([k])=>v.who.includes(k)));if(!Object.keys(v.h).length)delete v.h}return v};

/* práva: sef a zas menia všetko, práva rozdáva len sef; vid je šofér, ktorý navyše vidí, kto kedy môže; sof vidí rozpis a hlási svoje dni */
export const ROLE={sef:'Šéf',zas:'Zástupca',vid:'Prehľad',sof:'Šofér'};
const rank=p=>p.r==='sef'?0:p.r==='zas'?1:2;
export const order=(a,b)=>rank(a)-rank(b)||a.n.split(' ').pop().localeCompare(b.n.split(' ').pop(),'sk')||a.n.localeCompare(b.n,'sk');

/* záznam o dni: kind = dov (dovolenka), nem (nemôže), moz (môže) */
export const day1=(who,kind,d)=>({id:who+'_'+d,who,kind,from:d,to:d,all:true,h1:'06:00',h2:'12:00',note:''});
export const kind=a=>a.kind==='dov'?'dovolenka':'nemôže';
export const range=a=>(a.from===a.to?DS[D(a.from).getDay()].toLowerCase()+' '+dm(a.from):dm(a.from)+' – '+dm(a.to))+(a.all?'':', '+hm(a.h1)+' – '+hm(a.h2));
/* jednodenný záznam bez poznámky sa dá preklikať, dovolenka a časť dňa nie */
export const free=a=>!a||a.all&&a.from===a.to&&a.kind!=='dov'&&!a.note;
export const absHit=(a,s)=>{
 if(a.all)return s.date>=a.from&&s.date<=a.to;
 const[x,y]=iv(s);
 for(let d=dn(a.from);d<=dn(a.to);d++)if(d*1440+mins(a.h1)<y&&x<d*1440+mins(a.h2))return true;
 return false};
export const blocked=(abs,id,s)=>abs.find(a=>a.who===id&&a.kind!=='moz'&&absHit(a,forP(s,id)));
export const can=(abs,id,s)=>abs.some(a=>a.who===id&&a.kind==='moz'&&a.from===s.date);
export const dayOf=(abs,id,d)=>{const l=abs.filter(a=>a.who===id&&d>=a.from&&d<=a.to);return l.find(a=>a.kind==='dov')||l.find(a=>a.kind==='nem')||l[0]};
/* upozornenie, keď sa smeny prekrývajú alebo je medzi nimi menej ako 10 hodín */
export function hint(shifts,id,s){
 const[x,y]=iv(forP(s,id));
 for(const q of shifts){
  if(q.id===s.id||!q.who.includes(id))continue;
  const o=forP(q,id);
  const[a,b]=iv(o);
  if(a<y&&x<b)return'už má '+ac(o)+' '+hs(o.from)+' – '+hs(o.to);
  for(const[g,w]of[[x-b,T[o.t].po],[a-y,T[o.t].pred]])if(g>=0&&g<600)return g?hh(g/60)+' '+w:'hneď '+w;
 }return''}
/* súčet za obdobie od–do: dni (nočná patrí ku dňu, keď začala) a hodiny */
export const sum=l=>({n:new Set(l.map(s=>s.date)).size,h:l.reduce((n,s)=>{const[a,b]=iv(s);return n+(b-a)/60},0)});
export const dni=n=>n+(n===1?' deň':n>1&&n<5?' dni':' dní');
export const MN=['Január','Február','Marec','Apríl','Máj','Jún','Júl','August','September','Október','November','December'];
export const hours=(shifts,id,m)=>shifts.filter(s=>s.who.includes(id)&&s.date>=m&&s.date<=add(m,6)).reduce((n,s)=>{const[a,b]=iv(forP(s,id));return n+(b-a)/60},0);

/* telefónne číslo ako heslo: 0905 123 456, 0905/123456 aj +421905123456 je to isté; iné heslá ostanú, ako sú */
export const pwNorm=p=>/^[+\d\s/-]{9,}$/.test(p.trim())?p.replace(/[^\d+]/g,'').replace(/^(\+|00)421/,'0'):p;
/* „Jana Skúšobná 0905 123 456“ → meno a telefón (telefón môže chýbať) */
export const person=l=>{const m=l.trim().match(/^(.*?)[\s,;:–-]*((?:\+|00)?\d[\d\s/-]{7,})?$/);return{n:m[1].replace(/\s+/g,' ').trim().slice(0,40),tel:m[2]?pwNorm(m[2]):''}};

/* meno na prihlásenie bez diakritiky: „Jana Skúšobná 2“ → jana.skusobna.2 */
export const slug=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
