// Skutočná prevádzka: prihlásenie a dáta vo Firebase. Čo kto smie, stráži firestore.rules.
import {initializeApp,deleteApp,getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,updatePassword,reauthenticateWithCredential,EmailAuthProvider,
 initializeFirestore,persistentLocalCache,doc,collection,query,where,getDocFromServer,onSnapshot,writeBatch} from './vendor/firebase.js';
import {add,today,order,slug,pwNorm,tidy} from './lib.js';

// Firebase chce e-mail, šoféri píšu len meno. Na túto adresu sa nič neposiela.
const mail=login=>slug(login)+'@smeny.taxipohoda.com';
const newPw=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789',u=crypto.getRandomValues(new Uint32Array(10));const s=[...u].map(x=>a[x%a.length]).join('');return s.slice(0,5)+'-'+s.slice(5)};

export function live(config){
 const app=initializeApp(config),auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache()});
 const d={people:[],shifts:[],abs:[],noc:[],notes:null};
 let on,offs=[],me=null,users=[],creating=false,trying=false;
 const stop=()=>{offs.forEach(f=>f());offs=[];me=null;users=[];d.people=[];d.shifts=[];d.abs=[];d.noc=[];d.notes=null};
 const fail=e=>on({error:e});
 const rows=q=>q.docs.map(x=>({...x.data(),id:x.id}));
 const ref=(c,id)=>doc(db,c,id);
 const strip=({id,...v})=>v;

 let roleOffs=[];
 function listen(uid){
  offs.push(onSnapshot(ref('users',uid),{includeMetadataChanges:true},s=>{
   // Pri prvom nastavení je zápis najprv len v telefóne; kým ho server nepotvrdí, čítanie by zamietol.
   if(!me&&s.metadata.hasPendingWrites)return;
   if(!s.exists()){if(!s.metadata.fromCache&&!creating){on({user:null,gone:true});signOut(auth)}return}
   const v=s.data(),changed=!me||me.r!==v.r||me.pid!==v.pid,first=!me||!!me.first!==!!v.first;me=v;if(first)on({first:!!v.first});
   if(!changed)return;
   roleOffs.forEach(f=>f());roleOffs=[];
   const got=new Set(),part=(k,q,done)=>roleOffs.push(onSnapshot(q,s=>{done(s);got.add(k);if(got.size>=4)on({d,user:me.pid,ready:true})},fail));
   part('people',collection(db,'people'),s=>d.people=rows(s).sort(order));
   part('shifts',query(collection(db,'shifts'),where('date','>=',add(today(),-65))),s=>d.shifts=rows(s));
   part('abs',me.r==='sof'?query(collection(db,'abs'),where('who','==',me.pid)):query(collection(db,'abs'),where('to','>=',add(today(),-14))),s=>d.abs=rows(s));
   part('noc',ref('meta','noc'),s=>d.noc=s.exists()?s.data().who:[]);
   // Poznámky: šéfovia vidia všetky, ostatní len tie pre všetkých. Kým ich pravidlá nepovolia, appka ich jednoducho neukáže.
   const boss=me.r==='sef'||me.r==='zas',nq=collection(db,'notes');
   roleOffs.push(onSnapshot(boss?nq:query(nq,where('all','==',true)),s=>{d.notes=rows(s);on({d})},()=>{d.notes=null;on({d})}));
   if(boss)roleOffs.push(onSnapshot(collection(db,'users'),s=>users=rows(s),fail));
  },fail));
  offs.push(()=>{roleOffs.forEach(f=>f());roleOffs=[]});
 }

 async function entered(u){
  stop();
  if(u){listen(u.uid);return}
  let setup=false;try{setup=!(await getDocFromServer(ref('meta','start'))).exists()}catch{}
  on({user:null,ready:true,setup,d})}

 const batch=async ops=>{const b=writeBatch(db);for(const{c,id,v}of ops)v?b.set(ref(c,id),strip(v)):b.delete(ref(c,id));await b.commit()};

 // Nový účet vzniká v druhej, dočasnej inštancii, aby šéfa neodhlásilo.
 async function account(login,tel,after){
  const a2=initializeApp(config,'novy'+Date.now()),au=getAuth(a2);
  try{
   for(let i=1;i<10;i++){
    const l=i>1?login+' '+i:login,pw=tel||newPw();
    let u;try{u=(await createUserWithEmailAndPassword(au,mail(l),pw)).user}catch(e){if(e.code==='auth/email-already-in-use')continue;throw e}
    try{await after(u.uid,l)}catch(e){await u.delete().catch(()=>{});throw e}
    return{login:l,pw}}
   throw new Error('Priveľa účtov s týmto menom.');
  }finally{await signOut(au).catch(()=>{});await deleteApp(a2).catch(()=>{})}}

 return{live:true,
  start(cb){on=cb;onAuthStateChanged(auth,u=>{if(!trying)entered(u)})},
  write:batch,
  // Záznam činnosti sa číta, len kým je otvorené jeho okno. Čo má viac ako 90 dní, sa pritom zmaže.
  log(days,cb){
   const c=collection(db,'log'),old=onSnapshot(query(c,where('at','<',Date.now()-91*864e5)),s=>{old();const l=rows(s).slice(0,300);if(l.length)batch(l.map(x=>({c:'log',id:x.id,v:null}))).catch(()=>{})},()=>{});
   return onSnapshot(query(c,where('at','>=',Date.now()-days*864e5)),s=>cb(rows(s)),()=>cb(null))},
  // Po obnovení hesla má človek nový účet „meno 2“. Píše stále len meno, appka si správny účet nájde sama.
  async login(name,pw){
   trying=true;let last;
   try{
    for(const n of ['',' 2',' 3',' 4']){
     try{
      const u=(await signInWithEmailAndPassword(auth,mail(name+n),pwNorm(pw))).user;
      if((await getDocFromServer(ref('users',u.uid))).exists()){entered(u);return}
      last={code:'auth/invalid-credential'};await signOut(auth)
     }catch(e){last=e;if(!['auth/invalid-credential','auth/user-not-found','auth/wrong-password'].includes(e.code))throw e}}
    throw last
   }finally{trying=false}},
  logout:()=>signOut(auth),
  async changePw(old,pw){
   if(pwNorm(old)===pwNorm(pw))throw new Error('Nové heslo musí byť iné ako terajšie.');
   const u=auth.currentUser;
   try{await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,pwNorm(old)))}catch(e){throw e.code==='auth/invalid-credential'||e.code==='auth/wrong-password'?new Error('Terajšie heslo nesedí.'):e}
   await updatePassword(u,pwNorm(pw));
   if(me?.first)await batch([{c:'users',id:u.uid,v:{...me,first:false}}])},
  // Úplne prvý účet: šéf. Pravidlá to dovolia len raz a len s jednorazovým kódom.
  async setup(name,pw,code){creating=true;try{
   const u=(await createUserWithEmailAndPassword(auth,mail(name),pwNorm(pw))).user,pid=u.uid;
   try{await batch([{c:'meta',id:'start',v:{at:today(),code}},{c:'users',id:u.uid,v:{pid,r:'sef',login:name,first:false}},{c:'people',id:pid,v:{n:name,r:'sef'}}])}
   catch(e){await u.delete().catch(()=>{});throw e.code==='permission-denied'?new Error('Kód na prvé nastavenie nesedí.'):e}}finally{creating=false}},
  // Prvé heslo je telefónne číslo (alebo náhodné); číslo sa nikam neukladá a po prihlásení si ho každý musí zmeniť.
  async addPeople(l){const out=[];
   for(const{n,tel}of l){const c=await account(n,tel,(uid,login)=>batch([{c:'people',id:uid,v:{n,r:'sof'}},{c:'users',id:uid,v:{pid:uid,r:'sof',login,first:true}}]));out.push({n,...c})}
   return out},
  async setRole(p,r){await batch([{c:'people',id:p.id,v:{n:p.n,r}},...users.filter(u=>u.pid===p.id).map(u=>({c:'users',id:u.id,v:{...u,r}}))])},
  setNoc:who=>batch([{c:'meta',id:'noc',v:{who}}]),
  async resetPw(p,tel){const old=users.filter(u=>u.pid===p.id);
   const c=await account(p.n,tel&&pwNorm(tel),(uid,login)=>batch([...old.map(u=>({c:'users',id:u.id,v:null})),{c:'users',id:uid,v:{pid:p.id,r:p.r,login,first:true}}]));
   return{n:p.n,...c}},
  async removePerson(p){
   const t=today(),ab=d.abs.filter(a=>a.who===p.id).map(a=>({c:'abs',id:a.id,v:null}));
   const sh=d.shifts.filter(s=>s.date>=t&&s.who.includes(p.id)).map(s=>{const who=s.who.filter(x=>x!==p.id);return{c:'shifts',id:s.id,v:who.length?tidy({...s,who}):null}});
   if(me.r==='sef'&&d.noc.includes(p.id))ab.push({c:'meta',id:'noc',v:{who:d.noc.filter(x=>x!==p.id)}});
   await batch([...ab,...sh,...users.filter(u=>u.pid===p.id).map(u=>({c:'users',id:u.id,v:null})),{c:'people',id:p.id,v:null}])}
 }}

const MSG={'auth/invalid-credential':'Meno alebo heslo nesedí.','auth/wrong-password':'Heslo nesedí.','auth/user-not-found':'Meno alebo heslo nesedí.','auth/invalid-email':'Napíš meno a priezvisko.','auth/too-many-requests':'Priveľa pokusov. Skús to o pár minút.','auth/network-request-failed':'Nie je internet. Skús to znova.','auth/weak-password':'Heslo je príliš krátke.','permission-denied':'Na toto nemáš práva.','unavailable':'Nie je internet. Skús to znova.'};
export const say=e=>MSG[e?.code]||e?.message||'Niečo sa nepodarilo.';
