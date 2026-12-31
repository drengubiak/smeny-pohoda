// Ukážka bez databázy: vymyslení ľudia, všetko len v pamäti stránky.
import {add,monday,today,T,day1,order,tidy} from './lib.js';

const NAMES=['Peter Vzor','Marek Ukážka','Jana Skúšobná','Tomáš Príklad','Lukáš Testovací','Miro Novák','Jozef Kováč','Eva Horná','Stano Dolný','Dušan Malý'];
const ROLES={0:'sef',1:'zas',2:'vid'};

export function demo(names=NAMES){
 const people=names.map((n,i)=>({id:'p'+i,n,r:ROLES[i]||'sof'})).sort(order);
 // P jazdí dennú a večernú, p3 a p4 sú nočná partia
 const P=[1,2,5,6,7],W=[{D:[0,1],V:[2]},{D:[0,3]},{D:[1,3],V:[2]},{D:[4,1],V:[2]},{D:[4,3],V:[2,1]},{D:[3,4,0],V:[2,1]},{D:[3,4]}],NOC=[[4],[3],[4],[3],[3,4],[3,4],[4]];
 const m=monday(today()),shifts=[];
 for(const[off,rot,days]of[[-7,4,7],[0,0,7],[7,3,3]])for(let i=0;i<days;i++)for(const t in W[i]){
  const date=add(m,off+i);
  shifts.push({id:date+'_'+t,date,t,from:T[t].from||'06:00',to:T[t].to||'12:00',who:W[i][t].map(x=>'p'+P[(x+rot)%5])});
 }
 for(const off of[-7,0,7])for(let i=0;i<(off>0?3:7);i++){const date=add(m,off+i);shifts.push({id:date+'_N',date,t:'N',from:'18:00',to:'06:00',who:NOC[i].map(x=>'p'+x)})}
 shifts.find(s=>s.t==='D'&&s.date===add(m,2)).h={['p'+P[1]]:'10:00-18:00'};
 for(const s of shifts)if(s.t==='D'&&[add(m,2),add(m,6)].includes(s.date))s.who.unshift('p0');
 const abs=[{...day1('p5','dov',add(m,7)),id:'a0',to:add(m,13)},
  {...day1('p4','nem',add(m,10)),id:'a1',all:false,note:'ukážka poznámky'},
  {...day1('p6','nem',add(m,11))},{...day1('p2','nem',add(m,12)),id:'a3',to:add(m,13)}];
 const C={0:[0,1,2,3,4],1:[0,1,2,3,4],2:[1,2,3],3:[0,1,3,4,5],4:[0,1,2,4,5],6:[0,1,5],7:[0,2,3,4,6]};
 for(const i in C)for(const x of C[i])abs.push(day1('p'+i,'moz',add(m,7+x)));
 const now=Date.now(),notes=[{id:'o1',text:'V pondelok ráno nech každý skontroluje tlak v pneumatikách.',by:'p0',at:now-3e6,all:true},{id:'o2',text:'Zavolať do servisu kvôli druhému autu.',by:'p1',at:now-9e7,all:false}];
 const d={people,shifts,abs,noc:['p3','p4'],notes,log:[{id:'l1',at:now-9e7,by:'p3',l:['+ '+names[4]+' → nočná '+'(ukážka)']},{id:'l2',at:now-4e6,by:'p0',l:['+ poznámka: '+notes[0].text]},{id:'l3',at:now-3.1e6,by:'p1',l:['~ ukážka zmeny hodín: od 10']}]};let on,k=0,tail=null;
 const write=async ops=>{for(const{c,id,v}of ops){const i=d[c].findIndex(x=>x.id===id);if(v){const o={...v,id};if(i<0)d[c].push(o);else d[c][i]=o}else if(i>=0)d[c].splice(i,1)}d.people.sort(order);on({d});tail?.()};
 return{live:false,people,
  start(cb){on=cb;on({d,user:null,ready:true})},
  write,
  log(days,cb){tail=()=>cb(d.log.filter(x=>x.at>=Date.now()-days*864e5));setTimeout(()=>tail?.(),60);return()=>tail=null},
  async login(pid){on({user:pid})},
  async logout(){on({user:null})},
  async addPeople(l){await write(l.map(({n})=>({c:'people',id:'n'+k++,v:{n,r:'sof'}})));return l},
  async setNoc(who){d.noc=who;on({d})},
  async setRole(p,r){await write([{c:'people',id:p.id,v:{...p,r}}])},
  async removePerson(p){await write([{c:'people',id:p.id,v:null},...d.abs.filter(a=>a.who===p.id).map(a=>({c:'abs',id:a.id,v:null})),...d.shifts.filter(s=>s.who.includes(p.id)).map(s=>{const who=s.who.filter(x=>x!==p.id);return{c:'shifts',id:s.id,v:who.length?tidy({...s,who}):null}})])}
 }}
