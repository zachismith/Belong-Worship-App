/* Sign-in and team sync, with Firebase (Google sign-in or an emailed sign-in link, and Firestore).
   Signed out, the app works as before from this device's own copy. Signed in with an approved email address,
   songs, people and service plans are shared through Firestore and stay up to date live on every device.
   Firestore keeps its own offline copy, so changes made offline are sent when the connection is back.
   Who may sign in, and whether they can edit, is kept in Firestore's users collection, one document per
   email address (Google or emailed link, whichever the person uses). Admins manage it on the Users page (#users). firestore.rules enforces the same on the server. */
(()=>{
const CONFIG={
  apiKey:'AIzaSyAfpMv9RrYfCx86pHddTH_b6gzE7i6Y7m0',
  authDomain:'belong-worship.firebaseapp.com',
  projectId:'belong-worship',
  storageBucket:'belong-worship.firebasestorage.app',
  messagingSenderId:'141136352675',
  appId:'1:141136352675:web:122d4cf600dc09e7e63616'
};
const App=window.BelongApp,F=window.FB,desk=window.belongDesktop||null;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!App||!F||!/^(https?|belong):$/.test(location.protocol))return;

/* The shared records, and the fields of each that are synced (prefs and personal transposes stay on the device) */
const st=()=>App.store;
const KINDS={
  songs:{all:()=>st().songs,id:r=>r.id,pick:r=>({src:String(r.src||''),tags:Array.isArray(r.tags)?r.tags:[],updated:+r.updated||0}),
    put(id,d){const L=st().songs,i=L.findIndex(s=>s.id===id),r={id,...d};if(i<0)L.push(r);else L[i]=r},
    del(id){st().songs=st().songs.filter(s=>s.id!==id)}},
  people:{all:()=>st().people,id:r=>r.id,pick:r=>({name:String(r.name||''),updated:+r.updated||0}),
    put(id,d){const L=st().people,i=L.findIndex(s=>s.id===id),r={id,...d};if(i<0)L.push(r);else L[i]=r},
    del(id){st().people=st().people.filter(s=>s.id!==id)}},
  // Sundays are keyed by their date; added services by date plus a suffix, and they carry their own date.
  // title and date are only sent when they say something, so Sunday records look the same as before.
  // A song's capo for the service (1 to 11) is only sent when one is set.
  services:{all:()=>Object.entries(st().services).map(([id,r])=>({...r,_id:id})),id:r=>r._id,
    pick:r=>({team:(r.team||[]).map(t=>({name:String(t.name||''),role:String(t.role||'')})),songs:(r.songs||[]).map(e=>({id:String(e.id),key:e.key||null,...(+e.capo>=1&&+e.capo<=11?{capo:+e.capo}:{})})),notes:String(r.notes||''),updated:+r.updated||0,
      ...(r.title?{title:String(r.title)}:{}),...(r.removed?{removed:true}:{}),...(r.date&&r.date!==r._id?{date:String(r.date)}:{})}),
    put(id,d){st().services[id]={date:id,...d}},
    del(id){delete st().services[id]}}
};
const NAMES=Object.keys(KINDS);
/* Same data, same text: keys in a fixed order so records can be compared as strings */
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);

/* The last version of each record this device saw in Firestore. Comparing with it tells a change made here
   (to send) from a change made elsewhere (to take), including deletes. */
const SK='belong.sync.v1';
let base;try{base=JSON.parse(localStorage.getItem(SK)||'null')}catch(e){}
const saveBase=()=>{try{localStorage.setItem(SK,JSON.stringify(base))}catch(e){}};

let auth,db;
const emu=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).has('emulator');
try{
  const app=F.initializeApp(CONFIG),web=/^https?:$/.test(location.protocol);
  auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],...(web?{popupRedirectResolver:F.browserPopupRedirectResolver}:{})});
  // For local testing against the Firebase emulators: http://localhost:<port>/?emulator
  if(emu){
    db=F.initializeFirestore(app,{localCache:F.memoryLocalCache()});
    F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(db,'127.0.0.1',8080)}
  else try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}
  catch(e){db=F.initializeFirestore(app,{localCache:F.memoryLocalCache()})}
}catch(e){console.warn('Sync is unavailable',e);return}

const provider=new F.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});

/* state */
let user=null,role='out',admin=false,note='',busy=false,
  mail='',mailTo='',mailStep='',mailLink='',mailBusy=false,unsubs=[],remote={},fresh={},pending={},merged=false,timer=0,dirty=false;

/* ---------- the account button and panel ---------- */
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/></svg>';
const btn=document.createElement('button');btn.className='theme acct';btn.id='acct';btn.type='button';btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-expanded','false');
const pop=document.createElement('div');pop.className='acctpop';pop.id='acctpop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Account and sync');pop.hidden=true;
$('theme').after(btn);document.body.appendChild(pop);
const offline=()=>!navigator.onLine;
const anyPending=()=>NAMES.some(k=>pending[k]);
function status(){
  if(role==='view'||role==='edit'){
    if(!merged)return offline()?['off','Offline. The team library loads when you are back online.']:['busy','Loading the team library…'];
    if(offline())return['off',anyPending()?'Offline. Your changes are saved here and will sync when you are back online.':'Offline. Showing the team library saved on this device.'];
    return anyPending()||dirty?['busy','Syncing…']:['ok','Up to date with the team'];}
  if(role==='wait')return['busy','Checking team access…'];
  if(role==='none')return['warn','Not on the team list'];
  return['','Not signed in'];}
function draw(){
  const[s,txt]=status();
  btn.innerHTML=(user&&user.photoURL?`<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">`:ICON)+(s?`<i class="dot ${s}"></i>`:'');
  btn.title=user?`${user.email}: ${txt}`:'Sign in to sync with the team';btn.setAttribute('aria-label',btn.title);
  let h;
  if(!user)h=`<h3>Team sync</h3>${busy?`<p class="muted">${desk?'Finish signing in in the browser window that opened, then come back here.':'Finish signing in in the Google window.'}</p><button class="b" type="button" data-act="cancel">Cancel</button>`
    :mailStep==='sent'?`<p>We sent a sign-in link to <b>${esc(mailTo)}</b>. Open the email ${desk?'on this computer and click the link. Keep Belong open until it signs you in.':'on this device and tap the link to finish signing in.'}</p>
      <p class="muted">No email after a few minutes? Check spam or junk.</p>
      <form class="mailf" data-form="paste"><input class="inp" name="link" type="url" placeholder="Or paste the link from the email" aria-label="Sign-in link from the email" required><button class="b" type="submit" ${mailBusy?'disabled':''}>Sign in</button></form>
      <button class="b" type="button" data-act="mailback">Use a different email</button>`
    :mailStep==='confirm'?`<p>To finish signing in, type the email address the sign-in link was sent to.</p>
      <form class="mailf" data-form="confirm"><input class="inp" name="email" type="email" autocomplete="email" placeholder="Email address" aria-label="Email address" value="${esc(mail)}" required><button class="b primary" type="submit" ${mailBusy?'disabled':''}>Sign in</button></form>
      <button class="b" type="button" data-act="mailback">Cancel</button>`
    :`<p>Sign in to share songs, tags and service plans with the worship team and keep them the same on every device.</p>
      <button class="b primary" type="button" data-act="in">Sign in with Google</button>
      <p class="or"><span>or</span></p>
      <form class="mailf" data-form="send"><input class="inp" name="email" type="email" autocomplete="email" placeholder="Email address" aria-label="Email address" value="${esc(mail)}" required><button class="b" type="submit" ${mailBusy?'disabled':''}>${mailBusy?'Sending…':'Email me a link'}</button></form>`}`;
  else{
    const who=`<p class="who">${user.photoURL?`<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<span><b>${esc(user.displayName||user.email)}</b>${user.displayName?`<small>${esc(user.email)}</small>`:""}</span></p>`;
    if(role==='none')h=`<h3>Team sync</h3>${who}<p>This account isn't on the Belong team list yet. Ask whoever runs the app to add <b>${esc(user.email)}</b>. Until then, songs and plans stay on this device only.</p><button class="b" type="button" data-act="out">Sign out</button>`;
    else h=`<h3>Team sync</h3>${who}<p><span class="pill">${role==='edit'?'Can edit':role==='view'?'View only':'…'}</span>${admin?' <span class="pill">Admin</span>':''}</p><p class="sync"><i class="dot ${s}"></i>${esc(txt)}</p>${role==='view'?'<p class="muted">You can read every song and service plan. Only editors can change them.</p>':''}<div class="acts">${admin?'<a class="b" href="#users" data-act="users">Manage users</a>':''}<button class="b" type="button" data-act="out">Sign out</button></div>`;}
  pop.innerHTML=h+(note?`<p class="err">${esc(note)}</p>`:'')}
const open=on=>{pop.hidden=!on;btn.setAttribute('aria-expanded',on);if(on){note=note||'';draw();(pop.querySelector('[data-form=confirm] input')||pop.querySelector('button'))?.focus()}};
btn.onclick=()=>open(pop.hidden);
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!btn.contains(e.target))open(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);btn.focus()}});
pop.onclick=e=>{const a=e.target.closest('[data-act]')?.dataset.act;if(a==='in')signIn();if(a==='out')signOutNow();if(a==='cancel'){desk?.cancel?.();busy=false;draw()}if(a==='users')open(false);
  if(a==='mailback'){if(desk&&mailStep==='sent')desk.cancel?.();mailStep='';mailLink='';note='';draw();pop.querySelector('[data-form] input')?.focus()}};
pop.oninput=e=>{if(e.target.name==='email')mail=e.target.value};
pop.onsubmit=e=>{e.preventDefault();const f=e.target.dataset.form,v=(e.target.elements[0].value||'').trim();
  if(f==='send')sendLink(v);if(f==='confirm')finishLink(v,mailLink);
  if(f==='paste'){if(F.isSignInWithEmailLink(auth,v))finishLink(mailTo,v);else{note='That isn\'t the sign-in link from the email. Copy the whole link and try again.';draw()}}};
addEventListener('online',draw);addEventListener('offline',draw);

/* ---------- signing in ---------- */
const why=e=>{const c=e&&e.code||'';
  if(/popup-closed|cancelled-popup|user-cancelled|cancel/.test(c+(e&&e.message||'')))return'';
  if(c==='auth/popup-blocked')return'The sign-in window was blocked. Allow pop-ups for this site and try again.';
  if(c==='auth/unauthorized-domain')return'This web address isn\'t allowed to sign in yet. Add it under Authorized domains in Firebase Authentication settings.';
  if(c==='auth/network-request-failed'||offline())return'No connection. Connect to the internet to sign in.';
  if(c==='auth/invalid-email'||c==='auth/missing-email')return'That email address doesn\'t look right, or isn\'t the one the link was sent to.';
  if(c==='auth/invalid-action-code'||c==='auth/expired-action-code')return'This sign-in link has expired or was already used. Send yourself a new one.';
  if(c==='auth/operation-not-allowed')return'Email link sign-in isn\'t turned on yet. Ask whoever runs the app to enable it in Firebase.';
  if(c==='auth/quota-exceeded')return'Too many sign-in emails were sent today. Try again tomorrow, or sign in with Google.';
  if(c==='auth/too-many-requests')return'Too many tries. Wait a few minutes and try again.';
  return'Sign-in didn\'t work'+(c?` (${c.replace('auth/','')})`:'')+'. Try again.'};
async function signIn(){
  note='';busy=true;draw();
  try{
    if(desk){const t=await desk.signIn();if(!t)throw{code:'cancel'};await F.signInWithCredential(auth,F.GoogleAuthProvider.credential(t.idToken||null,t.accessToken||null))}
    else await F.signInWithPopup(auth,provider);
  }catch(e){note=why(e);if(note)console.warn(e)}
  busy=false;draw()}

/* Sign-in by emailed link (Firebase email link, no password). The link brings the person back to this page,
   which signs them in. The address is remembered on this device, so the link doesn't have to ask for it again.
   On the desktop app, the link opens the Belong website in the browser, which hands it back to the app through
   the same one-time address on this computer that Google sign-in uses (see the end of this file). */
const EK='belong.signin.email';
async function sendLink(email){
  email=email.toLowerCase();mail=email;
  if(!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)){note='Enter your full email address.';draw();return}
  note='';mailBusy=true;draw();
  let wait=null;
  try{
    let url=location.origin+location.pathname+(emu?'?emulator':'');
    if(desk){if(!desk.linkStart)throw{code:'desktop-old'};const s=await desk.linkStart();url=s.url;wait=desk.linkWait()}
    await F.sendSignInLinkToEmail(auth,email,{url,handleCodeInApp:true});
    try{localStorage.setItem(EK,email)}catch(e){}
    mailTo=email;mailStep='sent';
  }catch(e){if(wait){desk.cancel?.();wait=null}note=e.code==='desktop-old'?'This version of the app can only sign in with Google.':why(e)||'Couldn\'t send the email. Try again.';console.warn(e)}
  mailBusy=false;draw();
  // Desktop: wait for the browser to hand the link over. Pasting the link in the panel works too.
  if(wait){const r=await wait.catch(()=>null);if(r&&r.link&&!user&&mailStep==='sent'){open(true);finishLink(email,r.link)}}}
async function finishLink(email,link){
  email=(email||'').trim().toLowerCase();mail=email;
  if(!email){note='Enter your email address.';draw();return}
  note='';mailBusy=true;draw();
  try{await F.signInWithEmailLink(auth,email,link);try{localStorage.removeItem(EK)}catch(e){}mailStep='';mailLink='';mailTo='';mail=''}
  catch(e){note=why(e);console.warn(e);if(/action-code/.test(e.code||'')){mailStep='';mailLink=''}}
  mailBusy=false;draw()}
async function signOutNow(){note='';try{await F.signOut(auth)}catch(e){}open(false)}

/* ---------- listening to Firestore ---------- */
const stop=()=>{for(const u of unsubs)u();unsubs=[];remote={};fresh={};pending={};merged=false};
function listen(){
  stop();
  const first=!base||base.uid!==user.uid;
  if(first)base={uid:user.uid,songs:{},people:{},services:{}};
  for(const k of NAMES)unsubs.push(F.onSnapshot(F.collection(db,k),{includeMetadataChanges:true},snap=>{
    remote[k]=new Map(snap.docs.map(d=>[d.id,canon(KINDS[k].pick(d.data()))]));
    pending[k]=snap.metadata.hasPendingWrites;
    // The first time this account syncs on this device, wait for the server's copy before merging,
    // so an empty offline cache isn't mistaken for an empty team library.
    if(!snap.metadata.fromCache||!first)fresh[k]=true;
    if(NAMES.every(n=>fresh[n]))merge();else draw()},
    e=>{console.warn('Sync stopped for',k,e);if(e.code==='permission-denied'){role='none';stop();App.readOnly(false)}draw()}))}

/* Bring this device and Firestore together, record by record */
function merge(){
  if(role!=='view'&&role!=='edit'||!NAMES.every(n=>fresh[n]))return;
  clearTimeout(timer);dirty=false;
  const firstMerge=!merged,writes=[];let took=0;
  for(const k of NAMES){
    const K=KINDS[k],R=remote[k],B=base[k],L=new Map();
    for(const r of K.all())L.set(String(K.id(r)),canon(K.pick(r)));
    const ids=new Set([...L.keys(),...R.keys(),...Object.keys(B)]);
    for(const id of ids){
      const l=L.get(id),r=R.get(id),b=B[id];
      if(l===r){if(r===undefined)delete B[id];else B[id]=r;continue}
      let mine=l!==b,theirs=r!==b;
      // The sample hymns, never edited, only seed an empty team library
      if(mine&&b===undefined&&l&&JSON.parse(l).updated===0&&R.size)mine=false;
      if(role!=='edit')mine=false;
      const useMine=!mine?false:!theirs?true:l===undefined?false:r===undefined?true:JSON.parse(l).updated>=JSON.parse(r).updated;
      if(useMine){writes.push([k,id,l]);if(l===undefined)delete B[id];else B[id]=l}
      else{if(r===undefined){K.del(id);delete B[id]}else{K.put(id,JSON.parse(r));B[id]=r}took++}}}
  merged=true;saveBase();
  if(took){App.saveLocal();App.refresh()}
  if(writes.length)send(writes,firstMerge);
  draw()}
async function send(writes,firstMerge){
  for(let i=0;i<writes.length;i+=400){
    const b=F.writeBatch(db);
    for(const[k,id,l]of writes.slice(i,i+400)){const ref=F.doc(db,k,id);if(l===undefined)b.delete(ref);else b.set(ref,JSON.parse(l))}
    b.commit().catch(e=>{console.warn('Sync write failed',e);
      App.toast(e.code==='permission-denied'?'Not saved to the team library: this account can only view.':'Couldn\'t save to the team library. Try again.')})}
  if(firstMerge){const n=k=>writes.filter(w=>w[0]===k&&w[2]!==undefined).length,s=n('songs'),p=n('services');
    if(s||p)App.toast(`Shared ${[s&&s+(s===1?' song':' songs'),p&&p+(p===1?' service plan':' service plans')].filter(Boolean).join(' and ')} from this device with the team`)}}

/* Called by the app after every local change; typing is batched */
window.BelongSync={changed(){if(role!=='edit'||!merged)return;dirty=true;clearTimeout(timer);timer=setTimeout(merge,700);draw()}};
addEventListener('pagehide',()=>{if(dirty)merge()});

/* ---------- who may do what: users/<email> says view or edit, and whether they are an admin ---------- */
let meUnsub=null;
F.onAuthStateChanged(auth,u=>{
  meUnsub?.();meUnsub=null;stop();stopUsers();user=u;admin=false;
  if(!u){role='out';App.readOnly(false);App.admin(false);draw();return}
  role='wait';draw();
  meUnsub=F.onSnapshot(F.doc(db,'users',(u.email||'').toLowerCase()),snap=>{
    const d=snap.exists()?snap.data():null,was=role;
    admin=!!d?.admin;role=!d?'none':admin||d.role==='edit'?'edit':'view';
    App.readOnly(role==='view');App.admin(admin);if(!admin)stopUsers();
    if(role==='none')stop();else if(was!=='edit'&&was!=='view')listen();else if(role!==was)merge();
    draw()},
  e=>{console.warn('Access check failed',e);if(e.code==='permission-denied'){role='none';stop();App.readOnly(false)}else note='Couldn\'t check team access. '+(offline()?'You are offline.':'Try again later.');draw()})});

/* ---------- the Users page, for admins ---------- */
let users=null,usersUnsub=null,usersEl=null,uerr='';
function stopUsers(){usersUnsub?.();usersUnsub=null;users=null}
function drawUsers(el){
  usersEl=el;
  if(!admin){el.innerHTML=`<div class="wrap"><div class="ph"><div><h1>Users</h1><p>${user?'Only admins can manage users.':'Sign in with an admin account to manage users.'}</p></div></div></div>`;return}
  if(!usersUnsub)usersUnsub=F.onSnapshot(F.collection(db,'users'),snap=>{users=snap.docs.map(d=>({id:d.id,...d.data()}));if(usersEl&&document.body.classList.contains('pg-users'))paintUsers()},
    e=>{uerr='Couldn\'t load users ('+(e.code||'error')+').';paintUsers()});
  el.innerHTML=`<div class="wrap">
    <div class="ph"><div><h1>Users</h1><p>Who can sign in to Belong, and what they can do.</p></div></div>
    <form class="card ucard uadd" id="uadd" autocomplete="off">
      <h3>Add a person</h3>
      <div class="uform"><input class="inp" id="uemail" type="email" placeholder="Email address" aria-label="Email address" required>
      <input class="inp" id="uname" placeholder="Name (optional)" aria-label="Name">
      <label class="sw"><input type="checkbox" id="uedit"><span></span>Can edit</label>
      <button class="b primary" type="submit">Add</button></div>
      <p class="muted">They sign in with Google (if it's a Google account) or with a link emailed to this address. People who can't edit can read every song and service plan.</p>
    </form>
    <div class="card ucard"><h3>People <small class="muted" id="ucount"></small></h3><div id="ulist"><p class="muted">Loading…</p></div></div></div>`;
  $('uadd').onsubmit=e=>{e.preventDefault();const em=$('uemail').value.trim().toLowerCase();
    if(!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(em)){App.toast('Enter a full email address');return}
    if(users?.some(x=>x.id===em)){App.toast('That person is already on the list');return}
    const rec={email:em,name:$('uname').value.trim(),role:$('uedit').checked?'edit':'view',admin:false};
    $('uemail').value='';$('uname').value='';$('uedit').checked=false;$('uemail').focus();save(em,rec)};
  $('ulist').onchange=e=>{const t=e.target,id=t.closest('[data-u]')?.dataset.u,x=users?.find(u=>u.id===id);if(!x)return;
    if(t.dataset.f==='edit')save(id,{...x,role:t.checked?'edit':'view'});
    if(t.dataset.f==='admin')save(id,{...x,admin:t.checked})};
  $('ulist').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;const id=b.dataset.rm;
    if(b.dataset.armed){F.deleteDoc(F.doc(db,'users',id)).then(()=>App.toast('Removed '+id)).catch(err=>App.toast(fail(err)));return}
    b.dataset.armed=1;b.textContent='Tap again to remove';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent='Remove'}},3000)};
  paintUsers()}
const fail=e=>e&&e.code==='permission-denied'?'Not allowed: only admins can change users.':'Couldn\'t save. '+(offline()?'You are offline.':'Try again.');
async function save(id,d){
  const rec={email:id,name:String(d.name||''),role:d.role==='edit'?'edit':'view',admin:!!d.admin,updated:Date.now(),by:(user.email||'').toLowerCase()};
  App.toast(offline()?'Saved. It reaches Firebase when you are back online.':'Saved');
  try{await F.setDoc(F.doc(db,'users',id),rec)}catch(e){App.toast(fail(e));paintUsers()}}
function paintUsers(){
  const L=$('ulist');if(!L)return;
  if(uerr&&!users){L.innerHTML=`<p class="err">${esc(uerr)}</p>`;return}
  if(!users)return;
  const me=(user?.email||'').toLowerCase(),rows=[...users].sort((a,b)=>(b.admin-a.admin)||(a.name||a.id).localeCompare(b.name||b.id));
  $('ucount').textContent=rows.length+(rows.length===1?' person':' people');
  L.innerHTML=rows.map(u=>{const self=u.id===me,ed=u.admin||u.role==='edit';return`<div class="urow" data-u="${esc(u.id)}">
    <div class="uwho"><b>${esc(u.name||u.id)}${self?' <small class="muted">(you)</small>':''}</b>${u.name?`<small>${esc(u.id)}</small>`:''}</div>
    <label class="sw" title="${u.admin?'Admins can always edit':''}"><input type="checkbox" data-f="edit" ${ed?'checked':''} ${u.admin?'disabled':''}><span></span>Can edit</label>
    <label class="sw" title="${self?'You can\'t remove your own admin rights':''}"><input type="checkbox" data-f="admin" ${u.admin?'checked':''} ${self?'disabled':''}><span></span>Admin</label>
    <button class="b" type="button" data-rm="${esc(u.id)}" ${self?'disabled title="You can\'t remove yourself"':''}>Remove</button></div>`}).join('')||'<p class="muted">No one yet.</p>'}
window.BelongSync.drawUsers=drawUsers;
draw();

/* ---------- the website's half of desktop sign-in ----------
   The desktop app (Windows or Mac) opens this site in the normal browser with ?desktop-signin=<port>&state=<random>.
   After Google sign-in here, the browser is sent to the app's own one-time address on this computer
   (127.0.0.1), which hands the Google tokens to the app. They go nowhere else. */
const qs=new URLSearchParams(location.search),port=qs.get('desktop-signin'),stt=qs.get('state');
const fromLink=/^https?:$/.test(location.protocol)&&F.isSignInWithEmailLink(auth,location.href);
const deskOK=port&&/^\d{2,5}$/.test(port)&&stt&&/^[a-f0-9]{32,64}$/.test(stt)&&/^https:$/.test(location.protocol);
if(deskOK&&fromLink){
  // A sign-in link the desktop app asked for: hand it to the app on this computer, which signs in with it.
  const box=document.createElement('div');box.className='deskin';
  box.innerHTML=`<div class="card"><img src="icons/icon-192.png" alt="" width="64" height="64"><h2>Signing in to the Belong app…</h2><p>If nothing happens, make sure Belong is still open on this computer and is waiting for the link. Opened this email on another device? Copy the link and paste it into Belong instead.</p></div>`;
  document.body.appendChild(box);
  const u=new URL(`http://127.0.0.1:${port}/callback`);u.searchParams.set('state',stt);u.searchParams.set('link',location.href);
  location.replace(u.toString())}
else if(fromLink){
  // Back from the emailed link: sign in here, using the address saved when the link was sent.
  mailLink=location.href;history.replaceState(null,'',location.pathname+(emu?'?emulator':'')+location.hash);
  let em='';try{em=localStorage.getItem(EK)||''}catch(e){}
  if(em)finishLink(em,mailLink).then(()=>{if(note)open(true)});
  else{mailStep='confirm';open(true)}}
else if(deskOK){
  const box=document.createElement('div');box.className='deskin';
  box.innerHTML=`<div class="card"><img src="icons/icon-192.png" alt="" width="64" height="64"><h2>Sign in to the Belong app</h2><p>Choose the Google account to use in the Belong app on this computer.</p><button class="b primary" type="button" id="deskgo">Continue with Google</button><p class="err" id="deskerr"></p></div>`;
  document.body.appendChild(box);
  $('deskgo').onclick=async()=>{$('deskerr').textContent='';
    try{const res=await F.signInWithPopup(auth,provider),c=F.GoogleAuthProvider.credentialFromResult(res);
      if(!c||!(c.idToken||c.accessToken))throw new Error('Google did not return a sign-in token.');
      const u=new URL(`http://127.0.0.1:${port}/callback`);u.searchParams.set('state',stt);
      if(c.idToken)u.searchParams.set('id_token',c.idToken);if(c.accessToken)u.searchParams.set('access_token',c.accessToken);
      location.replace(u.toString())}
    catch(e){$('deskerr').textContent=why(e)||''}}}
})();
