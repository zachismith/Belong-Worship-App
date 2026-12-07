/* Belong chord charts: library, viewer, transpose, editor */
{
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const NI={C:0,'B#':0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,Fb:4,'E#':5,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
const DEG=['1','b2','2','b3','3','4','#4','5','b6','6','b7','7'];
const CRE=/^([A-G][#b]?)([^\/\s]*)(?:\/([A-G][#b]?))?$/;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const mod=n=>((n%12)+12)%12;
const keyInfo=k=>{const m=/^([A-Ga-g][#b]?)\s*(m(?!aj)|min)?/i.exec((k||'').trim().replace(/♯/g,'#').replace(/♭/g,'b'));if(!m)return null;const root=m[1][0].toUpperCase()+m[1].slice(1);return NI[root]!=null?{r:NI[root],minor:!!m[2]&&!/^M$/.test(m[2])}:null};
const flatsFor=(r,minor)=>[5,10,3,8,1,6].includes(minor?mod(r+3):r);
const nm=(i,fl)=>(fl?FL:SH)[mod(i)];
const keyName=(r,minor)=>nm(r,flatsFor(r,minor))+(minor?'m':'');
/* Guess a song's key from its chords: score every major key by how well the chords fit it,
   with extra weight on the first and last chord; then check whether the relative minor fits better. */
function guessKey(chords){
  const cs=chords.map(c=>CRE.exec(String(c).trim())).filter(m=>m&&NI[m[1]]!=null)
    .map(m=>({r:NI[m[1]],q:/^(dim|°|m7b5|ø)/.test(m[2])?'d':/^m(?!aj)|^min/.test(m[2])?'m':/^(sus|5$)/.test(m[2])?'?':'M',b:m[3]&&NI[m[3]]!=null?NI[m[3]]:null}));
  if(!cs.length)return null;
  const DIA={0:['M',3],2:['m',1.2],4:['m',1],5:['M',2],7:['M',2.5],9:['m',1.5],11:['d',.5]};
  let best=null;
  for(let t=0;t<12;t++){let sc=0;
    for(const c of cs){const d=DIA[mod(c.r-t)];
      if(d)sc+=c.q==='?'||c.q===d[0]?d[1]:.3;else sc+=mod(c.r-t)===10&&c.q==='M'?.2:-1;
      if(c.b!=null)sc+=DIA[mod(c.b-t)]?.2:-.3}
    const f=cs[0],l=cs[cs.length-1];
    if(f.r===t&&f.q!=='m')sc+=2;if(l.r===t&&l.q!=='m')sc+=3;
    if(!best||sc>best.sc)best={sc,t}}
  const rel=mod(best.t+9),f=cs[0],l=cs[cs.length-1],cnt=r=>cs.filter(c=>c.r===r).length;
  const minor=(l.r===rel&&l.q==='m'&&!(f.r===best.t&&f.q!=='m'))||(f.r===rel&&f.q==='m'&&cnt(rel)>cnt(best.t));
  return minor?{r:rel,minor:true}:{r:best.t,minor:false}}
const chordsOf=src=>[...String(src).matchAll(/\[([^\]]+)\]/g)].map(m=>m[1]);
/* The key to transpose and number from: the song's {key}, or else a guess from its chords */
const songKey=(meta,src)=>{const ki=keyInfo(meta.key);if(ki)return{...ki,guessed:false};const g=guessKey(chordsOf(src));return g?{...g,guessed:true}:null};
/* Rewrite a song's chords and {key} into another key */
function transposeSrc(src,by){
  const m0=parse(src).meta,ki=songKey(m0,src);if(!ki)return src;
  const to=mod(ki.r+by),fl=flatsFor(to,ki.minor),name=keyName(to,ki.minor);
  const tc=c=>{const m=CRE.exec(c.trim());if(!m||NI[m[1]]==null)return c;return nm(NI[m[1]]+by,fl)+m[2]+(m[3]?'/'+nm(NI[m[3]]+by,fl):'')};
  let out=String(src).replace(/\[([^\]]*)\]/g,(_,c)=>'['+tc(c)+']');
  if(/^\s*\{\s*key\s*:[^}]*\}\s*$/im.test(out))out=out.replace(/^(\s*)\{\s*key\s*:[^}]*\}/im,'$1{key: '+name+'}');
  else out=addKey(out,name);
  return out}
/* Put a {key: X} line after the other header lines */
const addKey=(src,name)=>{const L=String(src).split('\n');let i=0;while(i<L.length&&/^\s*\{(t|title|st|subtitle|artist|author|composer)\s*:/i.test(L[i]))i++;L.splice(i,0,'{key: '+name+'}');return L.join('\n')};

const SEED=[
`{title: Amazing Grace}
{author: John Newton, 1779 · last verse John P. Rees, 1859}
{key: G}
{tempo: 76}
{time: 3/4}

Intro
[G] [C] [G] [D]

Verse 1
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That [G]saved a [Em]wretch like [D]me
I [G]once was [G7]lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see

Verse 2
'Twas [G]grace that [G7]taught my [C]heart to [G]fear
And [G]grace my [Em]fears re[D]lieved
How [G]precious [G7]did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved

Verse 3
Through [G]many [G7]dangers, [C]toils and [G]snares
I [G]have al[Em]ready [D]come
'Tis [G]grace hath [G7]brought me [C]safe thus [G]far
And [Em]grace will [D]lead me [G]home

Verse 4
When [G]we've been [G7]there ten [C]thousand [G]years
Bright [G]shining [Em]as the [D]sun
We've [G]no less [G7]days to [C]sing God's [G]praise
Than [Em]when we'd [D]first be[G]gun

{copyright: Public domain}`,
`{title: Blessed Assurance}
{author: Fanny Crosby, 1873}
{key: D}
{tempo: 64}
{time: 9/8}

Verse 1
[D]Blessed as[G]surance, [D]Jesus is [A]mine
[D]O what a [G]foretaste of [D]glory di[A]vine
[D]Heir of sal[G]vation, [D]purchase of [A]God
[D]Born of His [G]Spirit, [D]washed in His [A]blood [D]

Chorus
[D]This is my [G]story, [D]this is my [A]song
[D]Praising my [G]Savior [D]all the day [A]long
[D]This is my [G]story, [D]this is my [Bm]song
[D/A]Praising my [A7]Savior all the day [D]long

Verse 2
[D]Perfect sub[G]mission, [D]perfect de[A]light
[D]Visions of [G]rapture now [D]burst on my [A]sight
[D]Angels de[G]scending bring [D]from a[A]bove
[D]Echoes of [G]mercy, [D]whispers of [A]love [D]

Verse 3
[D]Perfect sub[G]mission, [D]all is at [A]rest
[D]I in my [G]Savior am [D]happy and [A]blest
[D]Watching and [G]waiting, [D]looking a[A]bove
[D]Filled with His [G]goodness, [D]lost in His [A]love [D]

{copyright: Public domain}`,
`{title: Be Thou My Vision}
{author: Irish, tr. Mary Byrne, 1905 · versified Eleanor Hull, 1912}
{key: D}
{tempo: 92}
{time: 3/4}

Verse 1
Be [D]Thou my [G]Vision, O [D]Lord of my [A]heart
[Bm]Naught be all [G]else to me, [D]save that Thou [A]art
[D]Thou my best [G]thought, by [Bm]day or by [A]night
[G]Waking or [D]sleeping, Thy [G]pres[A]ence my [D]light

Verse 2
Be [D]Thou my [G]Wisdom, and [D]Thou my true [A]Word
[Bm]I ever [G]with Thee and [D]Thou with me, [A]Lord
[D]Thou my great [G]Father, [Bm]I Thy true [A]son
[G]Thou in me [D]dwelling, and [G]I with [A]Thee [D]one

Verse 3
[D]Riches I [G]heed not, nor [D]man's empty [A]praise
[Bm]Thou mine in[G]heritance, [D]now and al[A]ways
[D]Thou and Thou [G]only, [Bm]first in my [A]heart
[G]High King of [D]Heaven, my [G]Treas[A]ure Thou [D]art

Verse 4
[D]High King of [G]Heaven, my [D]victory [A]won
[Bm]May I reach [G]Heaven's joys, O [D]bright Heaven's [A]Sun
[D]Heart of my [G]own heart, what[Bm]ever be[A]fall
[G]Still be my [D]Vision, O [G]Rul[A]er of [D]all

Outro
[D] [G] [A] [D]

{copyright: Public domain}`];

function parse(src){
  const meta={},secs=[];let s=null;
  const sec=l=>{s={label:l,lines:[]};secs.push(s)};
  for(const raw of String(src).replace(/\r/g,'').split('\n')){
    const t=raw.trim(),d=/^\{([^:}]+)(?::\s*([^}]*))?\}$/.exec(t);
    if(d){
      const k=d[1].trim().toLowerCase(),v=(d[2]||'').trim();
      if(k==='t'||k==='title')meta.title=v;
      else if(['st','subtitle','artist','author','composer'].includes(k))meta.author=v;
      else if(['key','tempo','time','capo','copyright','ccli'].includes(k))meta[k]=v;
      else if(['c','comment','ci','cb'].includes(k))sec(v);
      else if(k==='sov'||k==='start_of_verse')sec(v||'Verse');
      else if(k==='soc'||k==='start_of_chorus')sec(v||'Chorus');
      else if(k==='sob'||k==='start_of_bridge')sec(v||'Bridge');
      continue}
    if(HDR.test(t)){sec(t.replace(/:\s*$/,''));continue}
    if(t.startsWith('#'))continue;
    if(!s){if(!t)continue;sec('')}
    if(!t){s.lines.push(null);continue}
    const p=raw.replace(/\s+$/,'').split(/\[([^\]]*)\]/),segs=[];
    if(p[0])segs.push({c:'',t:p[0]});
    for(let i=1;i<p.length;i+=2)segs.push({c:p[i],t:p[i+1]||''});
    s.lines.push(segs)}
  for(const x of secs)while(x.lines.length&&x.lines[x.lines.length-1]===null)x.lines.pop();
  return{meta,secs:secs.filter(x=>x.label||x.lines.length)}}

function chordFn(ki,off,num){
  const fl=ki?flatsFor(mod(ki.r+off),ki.minor):false;
  return c=>{const m=CRE.exec(c.trim());if(!m||NI[m[1]]==null)return c;
    if(num&&ki)return DEG[mod(NI[m[1]]-ki.r)]+m[2]+(m[3]?'/'+DEG[mod(NI[m[3]]-ki.r)]:'');
    return nm(NI[m[1]]+off,fl)+m[2]+(m[3]?'/'+nm(NI[m[3]]+off,fl):'')}}

function render(src,o){
  const {meta,secs}=parse(src),ki=songKey(meta,src),x=chordFn(ki,o.off,o.num),ly=o.mode==='ly';
  const line=g=>{
    if(g===null)return'<div class="gap"></div>';
    const text=g.map(z=>z.t).join('');
    if(ly&&g.some(z=>z.c)&&!text.replace(/\([^)]*\)/g,'').replace(/[|\s]/g,''))return'';
    if(ly||!g.some(z=>z.c))return text.trim()?`<div class="ln">${esc(text)}</div>`:'';
    if(!text.replace(/\([^)]*\)/g,'').replace(/[|\s]/g,'').trim())return`<div class="ln co">${g.map(z=>(z.c?`<b class="ch">${esc(x(z.c))}</b>`:'')+z.t.split(/(\([^)]*\)|\|)/).map(p=>p==='|'?'<span class="bar">|</span>':/^\(/.test(p)?`<i class="cue">${esc(p)}</i>`:'').join('')).join('')}</div>`;
    return`<div class="ln wc">${g.map(z=>`<span class="sg"><b class="ch">${z.c?esc(x(z.c)):''}</b><span class="ly">${esc(z.t)||' '}</span></span>`).join('')}</div>`};
  const body=secs.map(s=>{const l=s.lines.map(line).join('');
    if(ly&&!l.replace(/<div class="gap"><\/div>/g,''))return'';
    return`<section class="sec">${s.label?`<h3>${esc(s.label)}</h3>`:''}${l}</section>`}).join('');
  const chip=(k,v,c)=>v?`<div class="${c||''}"><small>${k}</small><b>${esc(v)}</b></div>`:'';
  const key=ki?keyName(mod(ki.r+o.off),ki.minor):meta.key,orig=ki?keyName(ki.r,ki.minor):meta.key;
  return`<article class="sheet ${o.cols?'cols':''} ${ly?'lyr':''}">
    <header class="head"><div><h1>${esc(meta.title||'Untitled song')}</h1>${meta.author?`<p>${esc(meta.author)}</p>`:''}</div>
    <div class="meta">${chip(ki&&ki.guessed?'Key (from chords)':'Key',key,'k')}${o.off&&ki?chip('Original',orig):''}${chip('Tempo',meta.tempo)}${chip('Time',meta.time)}${chip('Capo',o.capo||meta.capo)}</div></header>
    <div class="body">${body||'<p class="ln" style="color:var(--mute)">Nothing here yet. Add lyrics with chords in [brackets].</p>'}</div>
    ${meta.copyright||meta.ccli?`<p class="copy">${esc(meta.copyright||'')}${meta.ccli?' · CCLI '+esc(meta.ccli):''}</p>`:''}</article>`}


const songMeta=s=>parse(s.src).meta;
const keyCache=new Map();
const keyOfSong=s=>{let k=keyCache.get(s.src);if(k===undefined){k=songKey(parse(s.src).meta,s.src);keyCache.set(s.src,k)}return k};

const LS='belong.v1';
/* Everything lives in one local record. Songs and people carry an id; services are keyed by id (see Services below),
   and each carries an `updated` time. js/sync.js merges songs, people and services with Firestore record by record
   when someone is signed in; this local copy keeps the app working offline. */
let store={songs:[],prefs:{mode:'ch',num:false,fs:19,cols:false},off:{},services:{},people:[]};
try{const s=JSON.parse(localStorage.getItem(LS)||'null');if(s&&Array.isArray(s.songs))store=Object.assign(store,s)}catch(e){}
store.services=store.services||{};store.people=store.people||[];
if(!store.songs.length)store.songs=SEED.map((src,i)=>({id:['amazing-grace','blessed-assurance','be-thou-my-vision'][i],src}));
const SEEDTAGS={'amazing-grace':['Hymn','Grace'],'blessed-assurance':['Hymn','Joy'],'be-thou-my-vision':['Hymn','Devotion']};
for(const s of store.songs)if(!Array.isArray(s.tags))s.tags=SEEDTAGS[s.id]?[...SEEDTAGS[s.id]]:[];
const saveLocal=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
const persist=()=>{saveLocal();window.BelongSync?.changed()};
/* View-only team members (signed in, not an editor) can't change shared songs or plans */
const canEdit=()=>!document.body.classList.contains('ro');
const now=()=>Date.now();
let cur=null,editing=null,q='',ftags=[],page='home',rmArm=null,day=null,dayEdit=false,shown=5,pick='',adding=false,editNext=null;

/* dates: every Sunday, worked out in the device's own time zone */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fromIso=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const addDays=(s,n)=>{const d=fromIso(s);d.setDate(d.getDate()+n);return iso(d)};
const sundays=n=>{const d=today();d.setDate(d.getDate()+(7-d.getDay())%7);const f=iso(d);return Array.from({length:n},(_,i)=>addDays(f,7*i))};
const daysTo=s=>Math.round((fromIso(s)-today())/864e5);
const longDate=s=>{const d=fromIso(s);return d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',...(d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})};
const shortDate=s=>fromIso(s).toLocaleDateString(undefined,{month:'short',day:'numeric'});
const rel=s=>{const n=daysTo(s);if(n===0)return'Today';if(n===1)return'Tomorrow';if(n===-1)return'Yesterday';
  const w=Math.abs(n)%7===0&&Math.abs(n)>=7?Math.abs(n)/7:0,u=w?(w===1?'1 week':w+' weeks'):Math.abs(n)+' days';return n>0?'In '+u:u+' ago'};
const cal=(s,big)=>{const d=fromIso(s);return`<div class="cal${big?' big':''}" aria-hidden="true"><small>${d.toLocaleDateString(undefined,{month:'short'})}</small><b>${d.getDate()}</b></div>`};

/* songs, tags and search */
const songById=id=>store.songs.find(z=>z.id===id);
const norm=v=>((v%12)+18)%12-6;
const byTitle=(a,b)=>(songMeta(a).title||'').localeCompare(songMeta(b).title||'');
const allTags=()=>{const m=new Map();for(const s of store.songs)for(const t of s.tags||[])if(!m.has(t.toLowerCase()))m.set(t.toLowerCase(),t);return[...m.values()].sort((a,b)=>a.localeCompare(b))};
const hasTag=(s,t)=>(s.tags||[]).some(x=>x.toLowerCase()===t.toLowerCase());
const matches=s=>{if(ftags.some(t=>!hasTag(s,t)))return false;if(!q)return true;const m=songMeta(s);
  return((m.title||'')+' '+(m.author||'')+' '+(s.tags||[]).join(' ')+' '+s.src).toLowerCase().includes(q)};
const setTags=(s,tags)=>{const seen=new Set();s.tags=tags.map(t=>t.trim().replace(/\s+/g,' ')).filter(t=>t&&!seen.has(t.toLowerCase())&&seen.add(t.toLowerCase()));s.updated=now();persist()};
const toggleTag=t=>{ftags=ftags.some(x=>x.toLowerCase()===t.toLowerCase())?ftags.filter(x=>x.toLowerCase()!==t.toLowerCase()):[...ftags,t]};
const keyLabel=(s,off)=>{const ki=keyOfSong(s);return ki?keyName(mod(ki.r+(off||0)),ki.minor):(songMeta(s).key||'–')};

/* Services. Every Sunday is a service, keyed by its date (YYYY-MM-DD), and needs no record until it is planned.
   Services added by hand are keyed by their date plus a short suffix (YYYY-MM-DD-xxxxxx) and keep their own date
   and title, so a day can have more than one and the date can change later. A Sunday can be given a title too. */
const ROLES=['Worship leader','Vocals','Acoustic guitar','Electric guitar','Keys','Bass','Drums','Sound','Slides'];
const isSun=id=>/^\d{4}-\d\d-\d\d$/.test(id);
const svc=d=>store.services[d]?structuredClone(store.services[d]):{date:d,team:[],songs:[],notes:''};
const svcSave=(d,s)=>{s.updated=now();if(isSun(d)&&!s.title&&!s.removed&&!s.team.length&&!s.songs.length&&!(s.notes||'').trim())delete store.services[d];else store.services[d]=s;persist()};
const svcDate=id=>store.services[id]?.date||id.slice(0,10);
const svcTitle=id=>(store.services[id]?.title||'').trim();
/* What a service is called: its title, or for an untitled Sunday its date. svcSub is the date line under a title. */
const svcName=id=>svcTitle(id)||(isSun(id)?longDate(svcDate(id)):'Service');
const svcSub=id=>svcTitle(id)||!isSun(id)?longDate(svcDate(id)):'';
const svcSort=id=>svcDate(id)+(isSun(id)?'0':'1'+id);
const bySvc=(a,b)=>svcSort(a)<svcSort(b)?-1:svcSort(a)>svcSort(b)?1:0;
const extras=()=>Object.keys(store.services).filter(k=>!isSun(k));
/* A Sunday the team won't meet on can be removed: it keeps a record marked removed (with any plan it had, so it
   can be restored) and drops out of every list. An added service is simply deleted. */
const isGone=id=>!!store.services[id]?.removed;
const removedSuns=()=>Object.keys(store.services).filter(isGone).sort();
const removeSvc=id=>{if(isSun(id)){const s=svc(id);s.removed=true;svcSave(id,s)}else{delete store.services[id];persist()}};
const restoreSvc=id=>{const s=svc(id);delete s.removed;svcSave(id,s)};
/* The next n services, Sundays and added ones together, soonest first */
const upcoming=n=>[...new Set([...sundays(n+removedSuns().length),...extras().filter(k=>daysTo(svcDate(k))>=0)])].filter(k=>!isGone(k)).sort(bySvc).slice(0,n);
const pastSvcs=()=>Object.keys(store.services).filter(k=>!isGone(k)&&daysTo(svcDate(k))<0).sort(bySvc).reverse();
/* The service before or after this one: the nearest Sundays either side that weren't removed, and any added service in between */
const sunStep=(dt,by)=>{let d=dt;for(let i=0;i<600;i++){d=addDays(d,7*by);if(!isGone(d))break}return d};
const svcNear=(id,by)=>{const dt=svcDate(id),w=fromIso(dt).getDay(),prev=sunStep(addDays(dt,7-(w||7)),-1),next=sunStep(addDays(dt,-w),1);
  const l=[...new Set([...extras(),prev,next,id])].sort(bySvc);return l[l.indexOf(id)+by]};
const newSvcId=date=>date+'-'+Math.random().toString(36).slice(2,8).padEnd(6,'0');
const setSongs=s=>s.songs.filter(x=>songById(x.id));
const planned=s=>s.team.some(t=>t.name)||setSongs(s).length>0;
/* The key a song is played in at a service: the key chosen for that service, or the song's own key */
const entryOff=e=>{const s=songById(e.id),ki=s&&keyOfSong(s),k=keyInfo(e.key);return ki&&k?norm(k.r-ki.r):0};
const entryKey=e=>keyLabel(songById(e.id),entryOff(e));
/* A capo set for a song at a service (fret 1 to 11), shown on its chart as Capo #; none means no capo */
const capoOf=e=>{const n=+(e&&e.capo);return n>=1&&n<=11?n:0};
const capoTxt=e=>capoOf(e)?'Capo '+capoOf(e):'';
const leader=s=>s.team.find(t=>t.name&&/lead/i.test(t.role||''))||s.team.find(t=>t.name);
const teamHtml=s=>{const t=s.team.filter(x=>x.name);return t.length?`<ul class="team">${t.map(x=>`<li><b>${esc(x.name)}</b>${x.role?`<span>${esc(x.role)}</span>`:''}</li>`).join('')}</ul>`:'<p class="muted">No one is on the team yet.</p>'};
const setHtml=(d,s,small)=>{const l=setSongs(s);return l.length?`<ol class="setl">${l.map(e=>{const so=songById(e.id),m=songMeta(so);return`<li><a href="#d-${d}/s-${esc(e.id)}">${esc(m.title||'Untitled')}${small||!m.author?'':`<small>${esc(m.author)}</small>`}</a>${capoOf(e)?`<span class="kc capo">${capoTxt(e)}</span>`:''}<span class="kc">${esc(entryKey(e))}</span></li>`}).join('')}</ol>`:'<p class="muted">No songs picked yet.</p>'};
const summary=s=>{const l=leader(s),n=s.team.filter(t=>t.name).length,songs=setSongs(s).map(e=>songMeta(songById(e.id)).title||'Untitled');
  const who=l?`${l.name}${n>1?` + ${n-1} more`:''}`:'';return[who,songs.join(', ')].filter(Boolean).join(' · ')||'Nothing planned yet'};
/* Where a service's charts open: its first song, or an empty charts page that points to the plan */
const chartsHref=id=>{const l=setSongs(svc(id));return'#d-'+id+'/'+(l.length?'s-'+esc(l[0].id):'charts')};
const svcPill=id=>{const s=svc(id),n=setSongs(s).length;return`<span class="pill${planned(s)?'':' no'}">${planned(s)?(n?n+(n===1?' song':' songs'):'Team set'):'Not planned'}</span>`};
/* A small card on Home: opens the service's charts */
const sunCard=id=>{const s=svc(id),d=svcDate(id),sub=svcSub(id);return`<a class="card sunrow" href="${chartsHref(id)}">${cal(d)}<div><h4>${esc(svcName(id))}</h4>${sub?`<p class="sub">${esc(sub)}</p>`:''}<p>${esc(summary(s))}</p><div style="margin-top:8px">${svcPill(id)} <small class="muted">${rel(d)}</small></div></div></a>`};
/* A wide card on the Services page, with the team, the songs, and buttons for the charts and the plan */
const svcCard=id=>{const s=svc(id),d=svcDate(id),sub=svcSub(id),t=s.team.filter(x=>x.name);
  return`<article class="card svccard">${cal(d,true)}<div class="sbody">
    <div class="when">${rel(d)}${sub?' · '+esc(sub):''}</div><h3><a href="${chartsHref(id)}">${esc(svcName(id))}</a></h3>
    <div class="scols"><div><h4>Worship team</h4>${t.length?`<ul class="tline">${t.map(x=>`<li><b>${esc(x.name)}</b>${x.role?` <span>${esc(x.role)}</span>`:''}</li>`).join('')}</ul>`:'<p class="muted">No one is on the team yet.</p>'}</div>
      <div><h4>Songs</h4>${setHtml(id,s,true)}</div></div>
    ${(s.notes||'').trim()?`<p class="snote">${esc(s.notes.trim())}</p>`:''}</div>
    <div class="sgo">${svcPill(id)}<a class="b primary" href="${chartsHref(id)}">Go to charts</a><a class="b" href="#d-${id}">${canEdit()?'Plan service':'View plan'}</a><button class="b quiet rmsvc" type="button" data-rm="${id}">${rmArm===id?'Tap again to remove':'Remove'}</button></div></article>`};

/* pages */
const T=$('pg-home');
function drawHome(){
  const list=upcoming(6),d=list[0],s=svc(d),dt=svcDate(d),n=daysTo(dt),sub=svcSub(d),
    plans=Object.keys(store.services).filter(k=>!isGone(k)&&daysTo(svcDate(k))>=0&&planned(svc(k))).length;
  T.innerHTML=`<div class="wrap">
    <div class="ph"><div><h1>Belong Worship</h1><p>Chord charts, songs and service plans for the worship team.</p></div></div>
    <div class="card hero">${cal(dt,true)}<div>
      <div class="when">${n===0?'Today':'Next service · '+rel(dt)}${sub?' · '+esc(sub):''}</div><h2><a href="${chartsHref(d)}">${esc(svcName(d))}</a></h2>
      <div class="cols2"><div><h3>Worship team</h3>${teamHtml(s)}</div><div><h3>Songs</h3>${setHtml(d,s,true)}</div></div>
      <div class="go">${setSongs(s).length?`<a class="b primary" href="${chartsHref(d)}">Open charts</a>`:''}<a class="b${setSongs(s).length?'':' primary'}" href="#d-${d}">${planned(s)||!canEdit()?'View plan':'Plan this service'}</a></div>
    </div></div>
    <h2 class="sh">Coming up</h2>
    <div class="grid">${list.slice(1).map(sunCard).join('')}</div>
    <h2 class="sh">At a glance</h2>
    <div class="grid">
      <a class="card stat" href="#songs"><b>${store.songs.length}</b><div><span>Songs in the library</span><small>${allTags().length} tags · search and filter</small></div></a>
      <a class="card stat" href="#services"><b>${plans}</b><div><span>Services planned ahead</span><small>See every upcoming service</small></div></a>
    </div></div>`}

function drawServices(){
  const up=upcoming(shown),past=pastSvcs(),nx=upcoming(1)[0],gone=removedSuns().filter(k=>daysTo(k)>=0);
  $('pg-services').innerHTML=`<div class="wrap">
    <div class="ph"><div><h1>Services</h1><p>Who is on worship and what they are playing, every Sunday and every service you add.</p></div>${adding?'':'<div class="acts"><button class="b primary" type="button" id="addsvc">Add service</button></div>'}</div>
    ${adding?`<form class="card addsvc" id="svcform"><h3>Add a service</h3>
      <label>Title<input class="inp" id="nstitle" placeholder="Christmas Eve, Good Friday, Night of Worship" maxlength="120" autocomplete="off" required></label>
      <label>Date<input class="inp" id="nsdate" type="date" value="${nx?svcDate(nx):''}" required></label>
      <div class="acts"><button class="b" type="button" id="nscancel">Cancel</button><button class="b primary" type="submit">Add service</button></div></form>`:''}
    <div class="svclist">${up.map(svcCard).join('')}</div>
    <p style="text-align:center;margin-top:18px"><button class="b" type="button" id="more">Show more services</button></p>
    ${past.length?`<details><summary class="sh" style="cursor:pointer">Past services (${past.length})</summary><div class="svclist">${past.map(svcCard).join('')}</div></details>`:''}
    ${gone.length?`<details class="gone"><summary class="sh" style="cursor:pointer">Removed Sundays (${gone.length})</summary><div class="card gonelist">${gone.map(k=>`<div class="gonerow">${cal(k)}<div><b>${esc(svcName(k))}</b><small class="muted">${rel(k)}</small></div><button class="b restore" type="button" data-restore="${k}">Restore</button></div>`).join('')}</div></details>`:''}</div>`;
  if(adding)$('nstitle').focus()}
$('pg-services').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='more'){shown+=5;const y=$('main').scrollTop;drawServices();$('main').scrollTop=y}
  else if(b.id==='addsvc'){adding=true;drawServices()}
  else if(b.id==='nscancel'){adding=false;drawServices()}
  else if(b.dataset.rm){const id=b.dataset.rm;const y=$('main').scrollTop;if(rmArm!==id){rmArm=id;drawServices();$('main').scrollTop=y;return}
    rmArm=null;removeSvc(id);drawServices();$('main').scrollTop=y;toast(isSun(id)?'Sunday removed. Restore it at the bottom of the page.':'Service deleted')}
  else if(b.dataset.restore){restoreSvc(b.dataset.restore);drawServices();toast('Sunday restored')}
  if(!b.dataset.rm&&rmArm){rmArm=null}});
$('pg-services').addEventListener('submit',e=>{e.preventDefault();
  const title=$('nstitle').value.trim().replace(/\s+/g,' '),date=$('nsdate').value;
  if(!title||!/^\d{4}-\d\d-\d\d$/.test(date))return;
  const id=newSvcId(date);store.services[id]={date,title,team:[],songs:[],notes:'',updated:now()};persist();
  adding=false;editNext=id;location.hash='#d-'+id;toast('Service added')});

function drawLib(){
  $('pg-songs').innerHTML=`<div class="wrap">
    <div class="ph"><div><h1>Song library</h1><p id="libcount"></p></div><div class="acts"><label class="b" for="imp" tabindex="0" role="button">Upload PDF or ChordPro</label><button class="b primary" type="button" id="lnew">New song</button></div></div>
    <div class="card libtools"><input class="search" id="lq" type="search" placeholder="Search titles, authors, lyrics or tags" aria-label="Search songs" value="${esc(q)}"><div class="tagbar" id="ltags"></div></div>
    <div class="grid" id="lgrid"></div></div>`;
  $('lq').oninput=e=>{q=e.target.value.trim().toLowerCase();$('q').value=e.target.value;drawLibGrid()};
  $('lnew').onclick=()=>openEd(null,TEMPLATE);
  drawLibGrid()}
function drawLibGrid(){
  const tags=allTags(),rows=store.songs.filter(matches).sort(byTitle);
  $('ltags').innerHTML=tags.length?'<span>Tags</span>'+tags.map(t=>`<button class="tag" type="button" data-tag="${esc(t)}" aria-pressed="${ftags.some(x=>x.toLowerCase()===t.toLowerCase())}">${esc(t)}</button>`).join('')+(ftags.length?'<button class="tag add" type="button" data-clear="1">Clear</button>':'')
    :'<span>No tags yet. Open a song and use Add tag to label it (for example Communion, Upbeat or Christmas).</span>';
  $('libcount').textContent=(rows.length===store.songs.length?'':rows.length+' of ')+store.songs.length+(store.songs.length===1?' song':' songs');
  $('lgrid').innerHTML=rows.length?rows.map(s=>{const m=songMeta(s);return`<a class="card songcard" href="#s-${esc(s.id)}"><h3>${esc(m.title||'Untitled')}</h3><span class="kc">${esc(keyLabel(s,store.off[s.id]))}</span><p>${esc(m.author||'No author')}</p>${s.tags.length?`<div class="tags">${s.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>`:''}</a>`}).join('')
    :`<div class="ghost" style="grid-column:1/-1">${store.songs.length?'No songs match that search.':'No songs yet. Tap New song to write one.'}</div>`}
$('pg-songs').addEventListener('click',e=>{const b=e.target.closest('button[data-tag],button[data-clear]');if(!b)return;if(b.dataset.clear)ftags=[];else toggleTag(b.dataset.tag);drawLibGrid()});

function drawDay(){
  const d=day,s=svc(d),ed=dayEdit,dt=svcDate(d),sub=svcSub(d),pv=svcNear(d,-1),nx=svcNear(d,1);
  let team,songs,notes,details='';
  if(!ed){
    team=teamHtml(s);songs=setHtml(d,s)+(setSongs(s).length?`<p style="margin:14px 0 0"><a class="b primary" href="${chartsHref(d)}">Open charts</a></p>`:'');
    notes=(s.notes||'').trim()?`<div class="card dcard full"><h3>Notes</h3><p class="notes">${esc(s.notes)}</p></div>`:''}
  else{
    const ppl=new Set(store.people.map(p=>p.name));for(const v of Object.values(store.services))for(const t of v.team)if(t.name)ppl.add(t.name);
    $('dl-people').innerHTML=[...ppl].sort().map(n=>`<option value="${esc(n)}">`).join('');
    $('dl-roles').innerHTML=ROLES.map(n=>`<option value="${esc(n)}">`).join('');
    details=`<div class="card dcard full"><h3>Service</h3><div class="sdet">
      <label>Title<input class="inp" id="dtitle" value="${esc(s.title||'')}" placeholder="${isSun(d)?'Sunday service':'Service'}" maxlength="120" autocomplete="off"></label>
      ${isSun(d)?`<label>Date<span class="fixed">${esc(longDate(d))}</span></label>`:`<label>Date<input class="inp" id="ddate" type="date" value="${esc(svcDate(d))}" required></label>`}
      <button class="b danger" type="button" id="ddel">${svcDelArm?(isSun(d)?'Tap again to remove':'Tap again to delete'):(isSun(d)?'Remove this Sunday':'Delete service')}</button></div></div>`;
    team=s.team.map((t,i)=>`<div class="erow"><input class="inp" list="dl-people" data-i="${i}" data-f="name" value="${esc(t.name||'')}" placeholder="Name" aria-label="Name"><input class="inp" list="dl-roles" data-i="${i}" data-f="role" value="${esc(t.role||'')}" placeholder="Role" aria-label="Role"><button class="b" type="button" data-rmt="${i}" aria-label="Remove">×</button></div>`).join('')
      +`<button class="b" type="button" id="addp">+ Add person</button>`;
    const l=setSongs(s);
    songs=(l.length?l.map((e,i)=>{const so=songById(e.id),ki=keyOfSong(so),off=entryOff(e);
      const sel=ki?`<select class="b" data-key="${i}" aria-label="Key for this service">${Array.from({length:12},(_,k)=>`<option value="${keyName(k,ki.minor)}" ${mod(ki.r+off)===k?'selected':''}>${keyName(k,ki.minor)}${k===ki.r?' (orig)':''}</option>`).join('')}</select>`:`<span class="kc">${esc(entryKey(e))}</span>`;
      const cp=`<select class="b" data-capo="${i}" aria-label="Capo for this service"><option value="0">No capo</option>${Array.from({length:11},(_,k)=>`<option value="${k+1}" ${capoOf(e)===k+1?'selected':''}>Capo ${k+1}</option>`).join('')}</select>`;
      return`<div class="srow"><em>${i+1}</em><b>${esc(songMeta(so).title||'Untitled')}</b>${sel}${cp}<button class="b up" type="button" data-mv="${i}" data-by="-1" aria-label="Move up" ${i?'':'disabled'}>↑</button><button class="b up" type="button" data-mv="${i}" data-by="1" aria-label="Move down" ${i<l.length-1?'':'disabled'}>↓</button><button class="b" type="button" data-rms="${i}" aria-label="Remove">×</button></div>`}).join(''):'<p class="muted">No songs picked yet. Add them below.</p>')
      +`<div class="picker"><input class="inp" id="pickq" type="search" placeholder="Find a song to add" value="${esc(pick)}" aria-label="Find a song to add"><div class="picks" id="picks"></div></div>`;
    notes=`<div class="card dcard full"><h3>Notes</h3><textarea class="inp" id="dnotes" placeholder="Theme, sermon series, run order, anything the team should know">${esc(s.notes||'')}</textarea></div>`}
  $('pg-day').innerHTML=`<div class="wrap">
    <div class="dhead">${cal(dt,true)}<div class="t"><small>${isGone(d)?'Removed · ':''}${rel(dt)}${sub?' · '+esc(sub):''}</small><h1>${esc(svcName(d))}</h1></div>
      <div class="acts"><a class="b" href="#d-${pv}" aria-label="Previous service">‹</a><a class="b" href="#d-${nx}" aria-label="Next service">›</a>${isGone(d)?'<button class="b primary" type="button" id="drestore">Restore this Sunday</button>':''}${ed?'':`<a class="b" href="${chartsHref(d)}">Go to charts</a>`}<button class="b${isGone(d)?'':' primary'}" type="button" id="dedit">${ed?'Done':planned(s)?'Edit plan':'Plan this service'}</button></div></div>
    <div class="dgrid">${details}<div class="card dcard"><h3>Worship team</h3>${team}</div><div class="card dcard"><h3>Songs</h3>${songs}</div>${notes}</div></div>`;
  if(ed)drawPicks()}
function drawPicks(){
  const s=svc(day),inSet=new Set(s.songs.map(x=>x.id)),p=pick.toLowerCase();
  const rows=store.songs.filter(z=>{if(!p)return true;const m=songMeta(z);return((m.title||'')+' '+(m.author||'')+' '+(z.tags||[]).join(' ')).toLowerCase().includes(p)}).sort(byTitle);
  $('picks').innerHTML=rows.map(z=>{const m=songMeta(z);return`<button type="button" data-add="${esc(z.id)}" ${inSet.has(z.id)?'disabled':''}><span><b>${esc(m.title||'Untitled')}</b> <small>${esc(m.author||'')}</small></span><small>${inSet.has(z.id)?'Added':esc(keyLabel(z))}</small></button>`}).join('')||'<p class="muted">No songs match.</p>'}
const dayEl=$('pg-day');let svcDelArm=false;
const upd=f=>{const s=svc(day);f(s);svcSave(day,s)};
dayEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const D=b.dataset;
  if(b.id==='ddel'){if(!svcDelArm){svcDelArm=true;drawDay();return}
    const sun=isSun(day);if(sun){dayEdit=false;upd(s=>{s.team=s.team.filter(t=>(t.name||'').trim());s.songs=setSongs(s)})}
    removeSvc(day);svcDelArm=false;dayEdit=false;toast(sun?'Sunday removed. Restore it at the bottom of the Services page.':'Service deleted');location.hash='#services';return}
  if(b.id==='drestore'){restoreSvc(day);toast('Sunday restored');drawDay();return}
  svcDelArm=false;
  if(b.id==='dedit'){if(dayEdit){upd(s=>{s.team=s.team.filter(t=>(t.name||'').trim());s.songs=setSongs(s);s.title=(s.title||'').trim().replace(/\s+/g,' ');if(!s.title)delete s.title});
      const s=svc(day);for(const t of s.team)if(!store.people.some(p=>p.name.toLowerCase()===t.name.toLowerCase()))store.people.push({id:'p'+now().toString(36)+Math.random().toString(36).slice(2,6),name:t.name,updated:now()});persist();toast('Plan saved')}
    dayEdit=!dayEdit;pick='';drawDay();return}
  if(b.id==='addp'){upd(s=>s.team.push({name:'',role:s.team.length?'':'Worship leader'}));drawDay();const ins=dayEl.querySelectorAll('[data-f=name]');ins[ins.length-1]?.focus();return}
  if(D.rmt){upd(s=>s.team.splice(+D.rmt,1));drawDay();return}
  if(D.rms){upd(s=>{s.songs=setSongs(s);s.songs.splice(+D.rms,1)});drawDay();return}
  if(D.mv){upd(s=>{s.songs=setSongs(s);const i=+D.mv,j=i+ +D.by;[s.songs[i],s.songs[j]]=[s.songs[j],s.songs[i]]});drawDay();return}
  if(D.add){upd(s=>s.songs.push({id:D.add,key:null}));const y=$('main').scrollTop;drawDay();$('main').scrollTop=y;$('pickq')?.focus()}});
dayEl.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.f){upd(s=>{if(s.team[+t.dataset.i])s.team[+t.dataset.i][t.dataset.f]=t.value});return}
  if(t.id==='dnotes'){upd(s=>{s.notes=t.value});return}
  if(t.id==='dtitle'){upd(s=>{s.title=t.value});return}
  if(t.id==='pickq'){pick=t.value.trim();drawPicks()}});
dayEl.addEventListener('change',e=>{const t=e.target;
  if(t.id==='ddate'){if(/^\d{4}-\d\d-\d\d$/.test(t.value)){upd(s=>{s.date=t.value});drawDay()}return}
  if(t.id==='dtitle'){drawDay();return}
  if(t.dataset.capo!=null){upd(s=>{s.songs=setSongs(s);const en=s.songs[+t.dataset.capo],n=+t.value;if(n)en.capo=n;else delete en.capo});return}
  if(t.dataset.key==null)return;
  upd(s=>{s.songs=setSongs(s);const en=s.songs[+t.dataset.key],ki=keyOfSong(songById(en.id));en.key=ki&&mod(keyInfo(t.value).r-ki.r)===0?null:t.value})});

/* song list beside the chart: the whole library, or only one service's songs */
function drawList(){
  if(day){const s=svc(day),l=setSongs(s);
    $('sidehead').innerHTML=`<a href="#d-${day}">‹ Back to the plan</a><h2>${esc(svcName(day))}</h2>${svcSub(day)?`<p>${esc(svcSub(day))}</p>`:''}<p>${esc(summary({...s,songs:[]}))}</p>`;
    $('list').innerHTML=l.length?l.map((e,i)=>`<li><a href="#d-${day}/s-${esc(e.id)}" aria-current="${e.id===cur}"><em>${i+1}</em><b>${esc(songMeta(songById(e.id)).title||'Untitled')}</b><small>${esc([capoTxt(e),songMeta(songById(e.id)).author].filter(Boolean).join(' · '))}</small><i>${esc(entryKey(e))}</i></a></li>`).join(''):'<li class="empty">No songs for this service yet.</li>';
    $('sidenotes').innerHTML=(s.notes||'').trim()?`<h3>Notes</h3><p>${esc(s.notes.trim())}</p>`:'';
    return}
  $('sidehead').innerHTML='';$('sidenotes').innerHTML='';
  const rows=store.songs.filter(matches).sort(byTitle);
  $('sidetags').innerHTML=ftags.map(t=>`<span class="tag">${esc(t)}<button class="x" type="button" data-untag="${esc(t)}" aria-label="Stop filtering by ${esc(t)}">×</button></span>`).join('');
  $('list').innerHTML=rows.length?rows.map(s=>{const m=songMeta(s);
    return`<li><a href="#s-${esc(s.id)}" aria-current="${s.id===cur}"><em></em><b>${esc(m.title||'Untitled')}</b><small>${esc(m.author||'No author')}</small><i>${esc(keyLabel(s,store.off[s.id]))}</i></a></li>`}).join('')
    :`<li class="empty">${q||ftags.length?'No songs match.':'No songs yet. Tap New to write one.'}</li>`;
  $('count').textContent=store.songs.length+(store.songs.length===1?' song':' songs')}
$('sidetags').onclick=e=>{const b=e.target.closest('[data-untag]');if(b){toggleTag(b.dataset.untag);drawList()}};

const curEntry=()=>day?svc(day).songs.find(e=>e.id===cur):null;
const viewOff={};
const curOff=()=>{const e=curEntry();return e?norm(entryOff(e)+(canEdit()?0:viewOff[day+'/'+cur]||0)):(store.off[cur]||0)};
function drawSong(){
  const s=songById(cur);
  if(!s){$('view').innerHTML=day?`<article class="sheet"><p>No songs have been picked for ${esc(svcName(day))} yet.</p><p><a class="b primary" href="#d-${day}">${canEdit()?'Plan service':'View plan'}</a></p></article>`
      :'<article class="sheet"><p>Pick a song from the list, or create a new one.</p></article>';
    $('tagrow').innerHTML='';$('back').href=day?'#d-'+day:'#songs';$('back').textContent=day?'‹ Service':'‹ Songs';
    document.body.classList.remove('chart');asStop();drawFsBar(null,null);fitFull();return}
  document.body.classList.add('chart');
  const p=store.prefs,off=curOff(),m=songMeta(s),ki=keyOfSong(s);
  document.documentElement.style.setProperty('--fs',p.fs+'px');
  let nav='',pn='',fa=null,fb=null;
  if(day){const n=(svc(day).notes||'').trim();if(n)pn=`<section class="plannotes" aria-label="Plan notes"><h3>Notes</h3><p>${esc(n)}</p></section>`;const l=setSongs(svc(day)),i=l.findIndex(e=>e.id===cur),a=l[i-1],b=l[i+1],t=e=>esc(songMeta(songById(e.id)).title||'Untitled');
    fa=a&&{href:`#d-${day}/s-${esc(a.id)}`,t:t(a)};fb=b&&{href:`#d-${day}/s-${esc(b.id)}`,t:t(b)};
    nav=`<nav class="nextsong" aria-label="Service songs">${a?`<a class="b" href="#d-${day}/s-${esc(a.id)}">‹ ${t(a)}</a>`:'<span></span>'}${b?`<a class="b primary" href="#d-${day}/s-${esc(b.id)}">Next: ${t(b)} ›</a>`:''}</nav>`}
  $('view').innerHTML=render(s.src,{off,mode:p.mode,num:p.num,cols:p.cols,capo:capoOf(curEntry())||''})+nav+pn;
  $('key').innerHTML=ki?Array.from({length:12},(_,i)=>{const sh=norm(i-ki.r);return`<option value="${sh}" ${sh===norm(off)?'selected':''}>${keyName(i,ki.minor)}</option>`}).join(''):'<option>No key</option>';
  for(const id of['dn','up','key','num'])$(id).disabled=!ki;
  $('m-ch').setAttribute('aria-pressed',p.mode!=='ly');$('m-ly').setAttribute('aria-pressed',p.mode==='ly');
  $('num').setAttribute('aria-pressed',!!p.num);$('cols').setAttribute('aria-pressed',!!p.cols);
  $('back').href=day?'#d-'+day:'#songs';$('back').textContent=day?'‹ Service':'‹ Songs';
  drawTagRow();drawFsBar(fa,fb);fitFull();
  document.title=(m.title||'Untitled')+' · Belong'}
function drawTagRow(adding){
  const s=songById(cur);if(!s)return;
  $('tagrow').innerHTML=s.tags.map(t=>`<span class="tag"><a href="#songs" data-filter="${esc(t)}" style="color:inherit;text-decoration:none" title="Show songs tagged ${esc(t)}">${esc(t)}</a><button class="x" type="button" data-rmtag="${esc(t)}" aria-label="Remove tag ${esc(t)}">×</button></span>`).join('')
    +(adding?'<input id="newtag" list="dl-tags" placeholder="New tag, then Enter" aria-label="New tag" autocomplete="off">':'<button class="tag add" type="button" id="addtag">+ Add tag</button>');
  if(adding){$('dl-tags').innerHTML=allTags().filter(t=>!hasTag(s,t)).map(t=>`<option value="${esc(t)}">`).join('');$('newtag').focus()}}
$('tagrow').addEventListener('click',e=>{const s=songById(cur),t=e.target;
  if(t.id==='addtag'){drawTagRow(true);return}
  const r=t.closest('[data-rmtag]');if(r){setTags(s,s.tags.filter(x=>x!==r.dataset.rmtag));drawTagRow();return}
  const f=t.closest('[data-filter]');if(f){ftags=[f.dataset.filter];q='';$('q').value=''}});
const commitTag=()=>{const i=$('newtag');if(!i)return;const s=songById(cur);if(i.value.trim())setTags(s,[...s.tags,...i.value.split(',')]);drawTagRow()};
$('tagrow').addEventListener('keydown',e=>{if(e.target.id!=='newtag')return;
  if(e.key==='Enter'){e.preventDefault();const v=e.target.value;commitTag();if(v.trim())drawTagRow(true)}
  else if(e.key==='Escape'){e.target.value='';drawTagRow()}});
$('tagrow').addEventListener('focusout',e=>{if(e.target.id==='newtag')setTimeout(()=>{if(document.activeElement!==$('newtag'))commitTag()},0)});

/* light and dark mode: follows the device until someone picks one */
const mq=matchMedia('(prefers-color-scheme: dark)');
const isDark=()=>store.prefs.theme?store.prefs.theme==='dark':mq.matches;
function drawTheme(){const r=document.documentElement,t=store.prefs.theme;if(t)r.dataset.theme=t;else delete r.dataset.theme;
  const dk=isDark();r.toggleAttribute('data-dark',dk);$('theme').setAttribute('aria-label','Switch to '+(dk?'light':'dark')+' mode');$('theme').title=(dk?'Light':'Dark')+' mode'}
$('theme').onclick=()=>{store.prefs.theme=isDark()?'light':'dark';persist();drawTheme()};
mq.addEventListener?.('change',drawTheme);
drawTheme();

const PAGES=['home','songs','services','day','song','users'];
const SVCID='(\\d{4}-\\d\\d-\\d\\d(?:-[a-z0-9]+)?)',RX_SONG=new RegExp('^d-'+SVCID+'/s-(.+)$'),RX_CH=new RegExp('^d-'+SVCID+'/charts$'),RX_DAY=new RegExp('^d-'+SVCID+'$');
function route(){
  const h=decodeURIComponent(location.hash.slice(1)),prevDay=day;let m;day=null;
  if((m=RX_SONG.exec(h))&&songById(m[2])){page='song';day=m[1];cur=m[2]}
  else if((m=RX_CH.exec(h))&&!isNaN(fromIso(m[1]))){page='song';day=m[1];cur=setSongs(svc(day))[0]?.id||null}
  else if((m=RX_DAY.exec(h))&&!isNaN(fromIso(m[1]))&&(isSun(m[1])||store.services[m[1]])){page='day';day=m[1];if(day!==prevDay){dayEdit=editNext===day;pick='';svcDelArm=false}editNext=null}
  else if(h.startsWith('s-')&&songById(h.slice(2))){page='song';cur=h.slice(2)}
  else if(h==='songs')page='songs';
  else if(h==='services'||h==='sundays'){page='services';if(h==='sundays')history.replaceState(null,'','#services')}
  else if(h==='users')page='users';
  else page='home';
  asStop();if(page!=='song'&&isFs())setFs(false);
  const B=document.body.classList;for(const p of PAGES)B.toggle('pg-'+p,p===page);B.toggle('inday',page==='song'&&!!day);
  if(page!=='services')adding=false;
  const tab=page==='song'?(day?'services':'songs'):page==='day'?'services':page;
  for(const a of document.querySelectorAll('.tabs a'))if(a.dataset.pg===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  draw();$('main').scrollTop=0}
function draw(){
  if(page==='home'){drawHome();document.title='Belong Worship'}
  else if(page==='songs'){drawLib();document.title='Song library · Belong'}
  else if(page==='services'){drawServices();document.title='Services · Belong'}
  else if(page==='day'){if(!isSun(day)&&!store.services[day]){location.hash='#services';return}drawDay();document.title=svcName(day)+' · Belong'}
  else if(page==='users'){if(window.BelongSync?.drawUsers)BelongSync.drawUsers($('pg-users'));else $('pg-users').innerHTML='<div class="wrap"><div class="ph"><div><h1>Users</h1><p>Sign-in is not available here.</p></div></div></div>';document.title='Users · Belong'}
  else{if(day&&!cur&&RX_CH.test(decodeURIComponent(location.hash.slice(1))))cur=setSongs(svc(day))[0]?.id||null;drawList();drawSong()}}
/* Redraw after synced changes arrive, without losing the reader's place. While someone is typing on the page,
   wait until they leave the field so their cursor isn't thrown out. */
let redrawLater=false;
const typing=()=>{const a=document.activeElement;return!!a&&$('main').contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
function refresh(){
  if(typing()){redrawLater=true;return}
  redrawLater=false;
  // A link to a song that hadn't arrived yet (a fresh device still loading the team library) opens once it does
  if(page!=='song'&&/^#(d-[\w-]+\/)?s-/.test(location.hash)){const h=decodeURIComponent(location.hash);if(songById(h.slice(h.indexOf('s-')+2))){route();return}}
  const y=$('main').scrollTop;draw();$('main').scrollTop=y}
$('main').addEventListener('focusout',()=>setTimeout(()=>{if(redrawLater&&!typing())refresh()},0));

const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};
/* In a service's charts, changing the key sets the key for that service; otherwise it is this device's own transpose */
const setOff=v=>{const e=curEntry();
  if(e&&!canEdit())viewOff[day+'/'+cur]=norm(v-entryOff(e));
  else if(e){const ki=keyOfSong(songById(cur));upd(s=>{const x=s.songs.find(z=>z.id===cur);x.key=ki&&norm(v)?keyName(mod(ki.r+v),ki.minor):null})}
  else{store.off[cur]=norm(v);persist()}
  drawList();drawSong()};
$('dn').onclick=()=>setOff(curOff()-1);
$('up').onclick=()=>setOff(curOff()+1);
$('key').onchange=e=>setOff(+e.target.value);
$('m-ch').onclick=()=>{store.prefs.mode='ch';persist();drawSong()};
$('m-ly').onclick=()=>{store.prefs.mode='ly';persist();drawSong()};
$('num').onclick=()=>{store.prefs.num=!store.prefs.num;persist();drawSong()};
$('cols').onclick=()=>{store.prefs.cols=!store.prefs.cols;persist();fitChart();drawSong()};
$('sm').onclick=()=>{store.prefs.fs=Math.max(14,store.prefs.fs-1);persist();drawSong()};
$('lg').onclick=()=>{store.prefs.fs=Math.min(34,store.prefs.fs+2);persist();drawSong()};
/* Hide or show the song list on wide screens; the choice is remembered */
const drawSide=()=>{const h=!!store.prefs.side;document.body.classList.toggle('noside',h);$('side').setAttribute('aria-expanded',!h);$('side').title=(h?'Show':'Hide')+' song list (Ctrl+\\)'};
$('side').onclick=()=>{store.prefs.side=!store.prefs.side;persist();drawSide()};
drawSide();
/* Drag the edge of the song list to resize it (or focus it and use the arrow keys); double-click resets it */
const sideW=w=>Math.round(Math.max(220,Math.min(w,Math.min(560,innerWidth*.5))));
const applySideW=()=>document.documentElement.style.setProperty('--sidew',sideW(store.prefs.sidew||300)+'px');
applySideW();addEventListener('resize',applySideW);
$('grip').addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();const g=$('grip'),left=$('songs').getBoundingClientRect().left;g.setPointerCapture(e.pointerId);document.body.classList.add('resizing');
  const mv=ev=>{store.prefs.sidew=sideW(ev.clientX-left);applySideW()};
  const up=()=>{g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);document.body.classList.remove('resizing');persist()};
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up)});
$('grip').addEventListener('keydown',e=>{const d={ArrowLeft:-16,ArrowRight:16}[e.key];if(!d)return;e.preventDefault();store.prefs.sidew=sideW((store.prefs.sidew||300)+d);applySideW();persist()});
$('grip').addEventListener('dblclick',()=>{store.prefs.sidew=300;applySideW();persist()});
/* The chart scales with the space it has: bigger when the list is hidden or the window is wide, smaller in a narrow window.
   A− and A+ still set the base size on top of this. */
const fitChart=()=>{const w=$('view').clientWidth;if(!w)return;const f=Math.max(.85,Math.min(1.5,w/(store.prefs.cols?1500:820)));
  document.documentElement.style.setProperty('--fit',f.toFixed(3))};
if(window.ResizeObserver)new ResizeObserver(fitChart).observe($('view'));

/* Keep the screen on while a chart is scrolling by itself or shown full screen (where the device allows it) */
let wakeLock=null;
const wakeSync=async()=>{const want=as.on||isFs();
  try{if(want&&!wakeLock&&navigator.wakeLock&&document.visibilityState==='visible'){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null})}
    else if(!want&&wakeLock){const w=wakeLock;wakeLock=null;await w.release()}}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wakeSync()});

/* Full screen: the chart alone, as large as it can be while the whole song fits on the screen. Uses the browser's
   own full screen where it has one (computers, Android, the desktop app); on iPhone it fills the window instead. */
const isFs=()=>document.body.classList.contains('fs');
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function setFs(on){
  if(on===isFs())return;
  const B=document.body.classList,m=$('main');
  if(on){setFs.y=m.scrollTop;asStop();B.add('fs');
    const r=document.documentElement,req=r.requestFullscreen||r.webkitRequestFullscreen;
    if(req&&!fsEl())try{const p=req.call(r);p&&p.catch&&p.catch(()=>{})}catch(e){}
    fitFull();$('fsx')?.focus({preventScroll:true})}
  else{B.remove('fs');const ex=document.exitFullscreen||document.webkitExitFullscreen;
    if(fsEl()&&ex)try{const p=ex.call(document);p&&p.catch&&p.catch(()=>{})}catch(e){}
    m.scrollTop=setFs.y||0;fitChart();$('fs').focus({preventScroll:true})}
  $('fs').setAttribute('aria-pressed',on);wakeSync()}
const fsLeft=()=>{if(!fsEl()&&isFs())setFs(false)};
document.addEventListener('fullscreenchange',fsLeft);document.addEventListener('webkitfullscreenchange',fsLeft);
$('fs').onclick=()=>setFs(!isFs());
/* Exit, plus the previous and next song when the chart is part of a service */
function drawFsBar(a,b){
  $('fsbar').innerHTML=(a?`<a class="b" href="${a.href}" data-go="prev" aria-label="Previous song: ${a.t}" title="${a.t}">‹</a>`:'')
    +(b?`<a class="b" href="${b.href}" data-go="next" aria-label="Next song: ${b.t}" title="Next: ${b.t}">›</a>`:'')
    +`<button class="b" type="button" id="fsx" aria-label="Exit full screen" title="Exit full screen (Esc)">×</button>`;
  document.documentElement.style.setProperty('--fsbarw',(46*$('fsbar').children.length)+'px')}
$('fsbar').addEventListener('click',e=>{if(e.target.closest('#fsx'))setFs(false)});
/* Try text sizes and 1 to 4 columns, and keep the largest text that fits the screen. Another column has to make the
   text clearly bigger to be worth it, so short songs stay in one column. Layouts where no lyric line has to wrap
   are preferred, unless that would make the text a lot smaller. */
function fitFull(){
  if(!isFs())return;
  const v=$('view'),sh=v.querySelector('.sheet'),R=document.documentElement.style;if(!sh)return;
  const H=v.clientHeight,W=v.clientWidth;if(!H||!W)return;
  const lines=[...sh.querySelectorAll('.wc')];
  const wraps=()=>lines.some(l=>l.lastElementChild&&l.lastElementChild.offsetTop>l.firstElementChild.offsetTop+2);
  const fits=whole=>sh.offsetHeight<=H&&sh.scrollWidth<=sh.clientWidth+1&&(!whole||!wraps());
  const maxC=Math.max(1,Math.min(4,Math.floor(W/240)));
  const search=whole=>{let best=null;
    for(let c=1;c<=maxC;c++){R.setProperty('--fcols',c);let lo=6,hi=Math.max(8,Math.min(72,H/5));
      R.setProperty('--fsfit',hi+'px');if(fits(whole))lo=hi;
      else{R.setProperty('--fsfit',lo+'px');if(whole&&!fits(true))continue;
        for(let i=0;i<10&&hi-lo>.25;i++){const mid=(lo+hi)/2;R.setProperty('--fsfit',mid+'px');if(fits(whole))lo=mid;else hi=mid}}
      if(!best||lo>best.f*1.06)best={f:lo,c}}
    return best};
  const any=search(false),whole=search(true),best=whole&&whole.f>=any.f*.75?whole:any;
  R.setProperty('--fcols',best.c);R.setProperty('--fsfit',(Math.floor(best.f*4)/4)+'px')}
let fitT=0;const fitSoon=()=>{cancelAnimationFrame(fitT);fitT=requestAnimationFrame(fitFull)};
addEventListener('resize',fitSoon);
document.fonts?.ready?.then(fitSoon);document.fonts?.addEventListener?.('loadingdone',fitSoon);

/* Autoscroll (phones): moves the chart up at a steady speed. Speed 1 to 15, remembered on this device; the speed
   grows with the text size so the same number feels the same at any size. Holding a finger on the chart pauses it. */
const as={on:false,last:0,acc:0,raf:0,hold:false};
const asSpeed=()=>Math.max(1,Math.min(15,Math.round(store.prefs.asp||4)));
const asPx=()=>{const sh=$('view').querySelector('.sheet'),f=sh?parseFloat(getComputedStyle(sh).fontSize)||19:19;return asSpeed()*f*.24};
function asTick(t){
  if(!as.on)return;
  const m=$('main'),dt=as.last?Math.min(100,t-as.last):0;as.last=t;
  if(!as.hold){as.acc+=asPx()*dt/1000;const step=Math.floor(as.acc);
    if(step>=1){as.acc-=step;const y=m.scrollTop;m.scrollTop=y+step;
      if(m.scrollTop<=y&&m.scrollTop+m.clientHeight>=m.scrollHeight-2){asStop();toast('End of the chart');return}}}
  as.raf=requestAnimationFrame(asTick)}
function asStart(){const m=$('main');
  if(m.scrollTop+m.clientHeight>=m.scrollHeight-2)m.scrollTop=0;
  as.on=true;as.last=0;as.acc=0;cancelAnimationFrame(as.raf);as.raf=requestAnimationFrame(asTick);asDraw();wakeSync()}
function asStop(){if(!as.on)return;as.on=false;cancelAnimationFrame(as.raf);asDraw();wakeSync()}
function asDraw(){$('asplay').setAttribute('aria-pressed',as.on);$('aslbl').textContent=as.on?'Pause':'Scroll';
  $('asv').textContent=asSpeed();$('asdn').disabled=asSpeed()<=1;$('asup').disabled=asSpeed()>=15}
const asSet=d=>{store.prefs.asp=Math.max(1,Math.min(15,asSpeed()+d));saveLocal();asDraw()};
$('asplay').onclick=()=>as.on?asStop():asStart();
$('asdn').onclick=()=>asSet(-1);$('asup').onclick=()=>asSet(1);
$('main').addEventListener('touchstart',e=>{if(as.on&&!e.target.closest('#asbar'))as.hold=true},{passive:true});
const asLet=()=>{as.hold=false;as.last=0};
$('main').addEventListener('touchend',asLet,{passive:true});$('main').addEventListener('touchcancel',asLet,{passive:true});
asDraw();
$('q').oninput=e=>{q=e.target.value.trim().toLowerCase();drawList()};

/* chords-over-lyrics text (two-line style) -> inline ChordPro */
function convert(text){
  const L=text.replace(/\r/g,'').split('\n'),out=[];
  for(let i=0;i<L.length;i++){
    const l=L[i];
    if(l.includes('[')||!isChordLine(l)){out.push(l);continue}
    const toks=[...l.matchAll(/\S+/g)],nx=L[i+1];
    if(nx!=null&&nx.trim()&&!isChordLine(nx)&&!HDR.test(nx.trim())&&!/^\{/.test(nx.trim())){
      let ly=nx;for(const m of toks.reverse()){if(ly.length<m.index)ly=ly.padEnd(m.index,' ');ly=ly.slice(0,m.index)+'['+m[0]+']'+ly.slice(m.index)}
      out.push(ly.replace(/\s+$/,''));i++}
    else out.push(toks.map(m=>'['+m[0]+']').join(' '))}
  return out.join('\n')}

/* editor */
const TEMPLATE=`{title: New Song}
{author: }
{key: C}
{tempo: 72}
{time: 4/4}

Verse 1
[C]Type your lyrics with [F]chords in [C]brackets
Right [Am]before the [G]syllable they [C]land on

Chorus
[F]Section names like Verse, [C]Chorus, Bridge
Go on their [G]own line
`;
function openEd(id,src){
  editing=id;$('src').value=src;$('etitle').textContent=id?'Edit song':'New song';
  $('del').style.display=id?'':'none';$('ed').classList.add('on');$('ed').dataset.tab='write';edDraw();$('src').focus()}
function edDraw(){
  const v=$('src').value,m=parse(v).meta,sk=songKey(m,v),ki=sk||{r:0,minor:false};
  const r=ki.minor?mod(ki.r+3):ki.r,fl=flatsFor(r,false);
  const dia=[[0,''],[2,'m'],[4,'m'],[5,''],[7,''],[9,'m']].map(([i,q])=>nm(r+i,fl)+q);
  dia.push(nm(r,fl)+'/'+nm(r+4,fl),nm(r+5,fl)+'2',nm(r+7,fl)+'sus');
  const keySel=sk?'<span>Key</span><select class="b" id="ekey" aria-label="Change the song\'s key" title="Change the song\'s key: rewrites every chord">'+Array.from({length:12},(_,i)=>`<option value="${mod(i-sk.r)}" ${i===sk.r?'selected':''}>${keyName(i,sk.minor)}${i===sk.r&&sk.guessed?' (from chords)':''}</option>`).join('')+'</select>':'';
  $('tools').innerHTML=keySel+'<span>Insert chord</span>'+dia.map(c=>`<button class="b c" type="button" data-ins="[${esc(c)}]">${esc(c)}</button>`).join('')
   +'<span>Section</span>'+['Verse','Chorus','Bridge','Tag'].map(s=>`<button class="b" type="button" data-sec="${s}">${s}</button>`).join('')
   +'<button class="b" type="button" id="conv" title="Turn chord lines above lyric lines into inline [chords]">Convert chords-over-lyrics</button>';
  for(const[id,k]of[['etempo','tempo'],['etime','time']])if(document.activeElement!==$(id))$(id).value=m[k]||'';
  $('prev').innerHTML=render(v,{off:0,mode:'ch',num:false,cols:false})}
/* Set, change or remove a {name: value} line, keeping it with the other header lines */
function setDirective(src,name,val){
  const re=new RegExp('^[ \\t]*\\{\\s*'+name+'\\s*:[^}]*\\}[ \\t]*$','im');
  if(re.test(src))return val?src.replace(re,'{'+name+': '+val+'}'):src.replace(new RegExp(re.source+'\\n?','im'),'');
  if(!val)return src;
  const L=String(src).split('\n');let i=0;while(i<L.length&&/^\s*\{(t|title|st|subtitle|artist|author|composer|key|tempo|time|capo)\s*:/i.test(L[i]))i++;
  L.splice(i,0,'{'+name+': '+val+'}');return L.join('\n')}
const metaIn=(name,clean)=>e=>{const a=$('src'),st=a.scrollTop,ss=a.selectionStart,old=a.value.length;a.value=setDirective(a.value,name,clean(e.target.value));
  const d=a.value.length-old;a.setSelectionRange(Math.max(0,ss+d),Math.max(0,ss+d));a.scrollTop=st;edDraw()};
$('etempo').oninput=metaIn('tempo',v=>{const n=Math.round(+v);return v.trim()&&n>0?String(Math.min(n,400)):''});
$('etime').oninput=metaIn('time',v=>v.replace(/[{}]/g,'').trim());
const insertAt=t=>{const a=$('src'),s=a.selectionStart,e=a.selectionEnd;a.focus();a.setRangeText(t,s,e,'end');edDraw()};
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ins)insertAt(b.dataset.ins);
  else if(b.dataset.sec){const n=(($('src').value.match(new RegExp('^'+b.dataset.sec+'\\b','gim'))||[]).length)+1;insertAt(`\n${b.dataset.sec}${b.dataset.sec==='Verse'?' '+n:''}\n`)}
  else if(b.id==='conv'){const a=$('src'),v=convert(a.value);if(v===a.value)toast('No chord-only lines found');else{a.select();document.execCommand?.('insertText',false,v)||(a.value=v);edDraw();toast('Converted to inline chords')}}};
$('tools').onchange=e=>{if(e.target.id!=='ekey')return;const by=+e.target.value;if(!by)return;
  const a=$('src'),v=transposeSrc(a.value,by);a.focus();a.select();if(!document.execCommand?.('insertText',false,v))a.value=v;a.setSelectionRange(0,0);a.scrollTop=0;edDraw();toast('Song moved to '+parse(v).meta.key)};
let edT;$('src').oninput=()=>{clearTimeout(edT);edT=setTimeout(edDraw,120)};
$('edit').onclick=()=>{asStop();const s=store.songs.find(z=>z.id===cur);if(s)openEd(s.id,s.src)};
$('newsong').onclick=()=>openEd(null,TEMPLATE);
$('cancel').onclick=()=>{$('ed').classList.remove('on')};
$('t-w').onclick=()=>{$('ed').dataset.tab='write'};
$('t-p').onclick=()=>{edDraw();$('ed').dataset.tab='preview'};
$('save').onclick=()=>{
  const src=$('src').value,m=parse(src).meta;
  if(editing){const z=songById(editing);z.src=src;z.updated=now()}
  else{const base=(m.title||'song').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'song';let id=base,n=2;while(store.songs.some(z=>z.id===id))id=base+'-'+n++;store.songs.push({id,src,tags:[],updated:now()});editing=id}
  persist();$('ed').classList.remove('on');toast('Saved');
  const h=page==='song'&&day&&cur===editing?'#d-'+day+'/s-'+editing:'#s-'+editing;if(location.hash===h)route();else location.hash=h};
let delArm=0;
$('del').onclick=()=>{
  if(Date.now()-delArm>3000){delArm=Date.now();$('del').textContent='Tap again to delete';setTimeout(()=>$('del').textContent='Delete',3000);return}
  store.songs=store.songs.filter(z=>z.id!==editing);delete store.off[editing];persist();$('ed').classList.remove('on');$('del').textContent='Delete';
  cur=null;toast('Song deleted');if(location.hash==='#songs')route();else location.hash='songs'};
$('cpy').onclick=async()=>{try{await navigator.clipboard.writeText($('src').value);toast('ChordPro copied')}catch(e){$('src').select();toast('Selected: press Ctrl/Cmd+C')}};
/* PDF import lives in js/pdf-import.js */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const addScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Could not load the PDF reader. Check your connection.'));document.head.appendChild(s)});
let pdfLib=null;
const getPdf=()=>pdfLib||(pdfLib=(async()=>{await addScript(PDFJS+'pdf.min.js');await addScript(PDFJS+'pdf.worker.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';return window.pdfjsLib})().catch(e=>{pdfLib=null;throw e}));
async function readPdf(file){
  const lib=await getPdf(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise,pages=[];
  for(let n=1;n<=Math.min(doc.numPages,12);n++){const pg=await doc.getPage(n),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
    const items=tc.items.filter(o=>'str' in o).map(o=>({s:o.str,x:o.transform[4],y:vp.height-o.transform[5],w:o.width,size:Math.abs(o.transform[3])||o.height,font:(tc.styles[o.fontName]||{}).fontFamily+' '+o.fontName}));
    busy(`Reading page ${n} of ${doc.numPages}…`);await new Promise(r=>setTimeout(r,30));
    const ol=await pg.getOperatorList(),conts=vecContours(ol.fnArray,ol.argsArray,lib.OPS,vp.height);
    if(conts.length&&conts.length<20000)items.push(...vecItems(conts));
    pages.push({w:vp.width,h:vp.height,items})}
  return pages}
/* An imported song with no usable {key} gets one guessed from its chords, so transposing and numbers work */
const withKey=src=>{if(keyInfo(parse(src).meta.key))return{src};const g=guessKey(chordsOf(src));if(!g)return{src};
  const name=keyName(g.r,g.minor);return{src:/^\s*\{\s*key\s*:[^}]*\}\s*$/im.test(src)?src.replace(/^(\s*)\{\s*key\s*:[^}]*\}/im,'$1{key: '+name+'}'):addKey(src,name),guessed:name}};
const busy=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h)};
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const nameTitle=`{title: ${f.name.replace(/\.[^.]+$/,'')}}\n`;
  try{
    if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){
      busy('Reading PDF…');const pages=await readPdf(f);const t=pdfToChordPro(pages);
      if(!t||!t.replace(/\{[^}]*\}/g,'').trim()){toast('No text found. This PDF looks like a scan or photo.');return}
      const k=withKey(/\{title:/.test(t)?t:nameTitle+t);
      openEd(null,k.src);toast(k.guessed?`Converted from PDF. No key on the chart, so it is set to ${k.guessed} from the chords. Check it, then Save.`:'Converted from PDF. Check the chords, then Save.');return}
    let t=await f.text();if(!t.includes('[')&&t.split('\n').some(isChordLine))t=convert(t);
    const k=withKey(/\{\s*(t|title)\s*:/i.test(t)?t:nameTitle+t);openEd(null,k.src);if(k.guessed)toast(`No key in the file, so it is set to ${k.guessed} from the chords.`)}
  catch(err){toast(err&&err.message&&/load the PDF/.test(err.message)?err.message:'Could not read that file.')}};
document.addEventListener('keydown',e=>{
  if(page==='song'&&!$('ed').classList.contains('on')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')){
    if(e.key==='f'||e.key==='F'){e.preventDefault();setFs(!isFs());return}
    if(isFs()&&e.key==='Escape'){e.preventDefault();setFs(false);return}
    if(isFs()&&(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='PageDown'||e.key==='PageUp')){const l=$('fsbar').querySelector(/Right|Down/.test(e.key)?'[data-go=next]':'[data-go=prev]');if(l){e.preventDefault();l.click()}return}}
  if((e.metaKey||e.ctrlKey)&&e.key==='\\'&&page==='song'&&!$('ed').classList.contains('on')){e.preventDefault();$('side').click();return}if($('ed').classList.contains('on')){if(e.key==='Escape')$('cancel').click();if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();$('save').click()}}});
window.addEventListener('hashchange',route);
route();
/* What js/sync.js needs from the app */
window.BelongApp={get store(){return store},saveLocal,refresh,toast,
  admin(on){const was=document.body.classList.contains('admin');document.body.classList.toggle('admin',!!on);if(was!==!!on&&page==='users')draw()},
  readOnly(on){document.body.classList.toggle('ro',!!on);if(on){$('ed').classList.remove('on');dayEdit=false}refresh()}};
}
