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

const LS='belong.v1';
let store={songs:[],prefs:{mode:'ch',num:false,fs:19,cols:false},off:{}};
try{const s=JSON.parse(localStorage.getItem(LS)||'null');if(s&&Array.isArray(s.songs))store=Object.assign(store,s)}catch(e){}
if(!store.songs.length)store.songs=SEED.map((src,i)=>({id:['amazing-grace','blessed-assurance','be-thou-my-vision'][i],src}));
const persist=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
let cur=null,editing=null,q='';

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
    <div class="meta">${chip(ki&&ki.guessed?'Key (from chords)':'Key',key,'k')}${o.off&&ki?chip('Original',orig):''}${chip('Tempo',meta.tempo)}${chip('Time',meta.time)}${chip('Capo',meta.capo)}</div></header>
    <div class="body">${body||'<p class="ln" style="color:var(--mute)">Nothing here yet. Add lyrics with chords in [brackets].</p>'}</div>
    ${meta.copyright||meta.ccli?`<p class="copy">${esc(meta.copyright||'')}${meta.ccli?' · CCLI '+esc(meta.ccli):''}</p>`:''}</article>`}

const songMeta=s=>parse(s.src).meta;
const keyCache=new Map();
const keyOfSong=s=>{let k=keyCache.get(s.src);if(k===undefined){k=songKey(parse(s.src).meta,s.src);keyCache.set(s.src,k)}return k};
function drawList(){
  const rows=store.songs.map(s=>({s,m:songMeta(s)})).filter(r=>!q||((r.m.title||'')+' '+(r.m.author||'')+' '+r.s.src).toLowerCase().includes(q))
    .sort((a,b)=>(a.m.title||'').localeCompare(b.m.title||''));
  $('list').innerHTML=rows.length?rows.map(({s,m})=>{const ki=keyOfSong(s),k=ki?keyName(mod(ki.r+(store.off[s.id]||0)),ki.minor):(m.key||'–');
    return`<li><a href="#s-${esc(s.id)}" aria-current="${s.id===cur}"><b>${esc(m.title||'Untitled')}</b><small>${esc(m.author||'No author')}</small><i>${esc(k)}</i></a></li>`}).join('')
    :`<li class="empty">${q?'No songs match.':'No songs yet. Tap New to write one.'}</li>`;
  $('count').textContent=store.songs.length+(store.songs.length===1?' song':' songs')}

function drawSong(){
  const s=store.songs.find(z=>z.id===cur);
  if(!s){$('view').innerHTML='<article class="sheet"><p>Pick a song from the list, or create a new one.</p></article>';return}
  const p=store.prefs,off=store.off[s.id]||0,m=songMeta(s),ki=keyOfSong(s);
  document.documentElement.style.setProperty('--fs',p.fs+'px');
  $('view').innerHTML=render(s.src,{off,mode:p.mode,num:p.num,cols:p.cols});
  $('key').innerHTML=ki?Array.from({length:12},(_,i)=>{const o=mod(i-ki.r);const sh=o>6?o-12:o;return`<option value="${sh}" ${sh===(((off%12)+18)%12-6)?'selected':''}>${keyName(i,ki.minor)}</option>`}).join(''):'<option>No key</option>';
  for(const id of['dn','up','key','num'])$(id).disabled=!ki;
  $('m-ch').setAttribute('aria-pressed',p.mode!=='ly');$('m-ly').setAttribute('aria-pressed',p.mode==='ly');
  $('num').setAttribute('aria-pressed',!!p.num);$('cols').setAttribute('aria-pressed',!!p.cols);
  document.title=(m.title||'Untitled')+' · Belong'}

function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h.startsWith('s-')&&store.songs.some(s=>s.id===h.slice(2))){cur=h.slice(2);document.body.classList.add('song')}
  else if(h==='songs'){document.body.classList.remove('song')}
  else{cur=cur||[...store.songs].sort((a,b)=>(songMeta(a).title||'').localeCompare(songMeta(b).title||''))[0]?.id||null;document.body.classList.toggle('song',!!cur)}
  drawList();drawSong();$('main').scrollTop=0}

const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};
const setOff=v=>{store.off[cur]=((v%12)+18)%12-6;persist();drawList();drawSong()};
$('dn').onclick=()=>setOff((store.off[cur]||0)-1);
$('up').onclick=()=>setOff((store.off[cur]||0)+1);
$('key').onchange=e=>setOff(+e.target.value);
$('m-ch').onclick=()=>{store.prefs.mode='ch';persist();drawSong()};
$('m-ly').onclick=()=>{store.prefs.mode='ly';persist();drawSong()};
$('num').onclick=()=>{store.prefs.num=!store.prefs.num;persist();drawSong()};
$('cols').onclick=()=>{store.prefs.cols=!store.prefs.cols;persist();drawSong()};
$('sm').onclick=()=>{store.prefs.fs=Math.max(14,store.prefs.fs-1);persist();drawSong()};
$('lg').onclick=()=>{store.prefs.fs=Math.min(34,store.prefs.fs+2);persist();drawSong()};
$('back').onclick=()=>{location.hash='songs'};
/* Hide or show the song list on wide screens; the choice is remembered */
const drawSide=()=>{const h=!!store.prefs.side;document.body.classList.toggle('noside',h);$('side').setAttribute('aria-expanded',!h);$('side').title=(h?'Show':'Hide')+' song list (Ctrl+\\)'};
$('side').onclick=()=>{store.prefs.side=!store.prefs.side;persist();drawSide()};
drawSide();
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
  $('prev').innerHTML=render(v,{off:0,mode:'ch',num:false,cols:false})}
const insertAt=t=>{const a=$('src'),s=a.selectionStart,e=a.selectionEnd;a.focus();a.setRangeText(t,s,e,'end');edDraw()};
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ins)insertAt(b.dataset.ins);
  else if(b.dataset.sec){const n=(($('src').value.match(new RegExp('^'+b.dataset.sec+'\\b','gim'))||[]).length)+1;insertAt(`\n${b.dataset.sec}${b.dataset.sec==='Verse'?' '+n:''}\n`)}
  else if(b.id==='conv'){const a=$('src'),v=convert(a.value);if(v===a.value)toast('No chord-only lines found');else{a.select();document.execCommand?.('insertText',false,v)||(a.value=v);edDraw();toast('Converted to inline chords')}}};
$('tools').onchange=e=>{if(e.target.id!=='ekey')return;const by=+e.target.value;if(!by)return;
  const a=$('src'),v=transposeSrc(a.value,by);a.focus();a.select();if(!document.execCommand?.('insertText',false,v))a.value=v;a.setSelectionRange(0,0);a.scrollTop=0;edDraw();toast('Song moved to '+parse(v).meta.key)};
let edT;$('src').oninput=()=>{clearTimeout(edT);edT=setTimeout(edDraw,120)};
$('edit').onclick=()=>{const s=store.songs.find(z=>z.id===cur);if(s)openEd(s.id,s.src)};
$('newsong').onclick=()=>openEd(null,TEMPLATE);
$('cancel').onclick=()=>{$('ed').classList.remove('on')};
$('t-w').onclick=()=>{$('ed').dataset.tab='write'};
$('t-p').onclick=()=>{edDraw();$('ed').dataset.tab='preview'};
$('save').onclick=()=>{
  const src=$('src').value,m=parse(src).meta;
  if(editing){store.songs.find(z=>z.id===editing).src=src}
  else{const base=(m.title||'song').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'song';let id=base,n=2;while(store.songs.some(z=>z.id===id))id=base+'-'+n++;store.songs.push({id,src});editing=id}
  persist();$('ed').classList.remove('on');toast('Saved');
  if(location.hash==='#s-'+editing)route();else location.hash='s-'+editing};
let delArm=0;
$('del').onclick=()=>{
  if(Date.now()-delArm>3000){delArm=Date.now();$('del').textContent='Tap again to delete';setTimeout(()=>$('del').textContent='Delete',3000);return}
  store.songs=store.songs.filter(z=>z.id!==editing);delete store.off[editing];persist();$('ed').classList.remove('on');$('del').textContent='Delete';
  cur=null;toast('Song deleted');location.hash='';route()};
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
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='\\'&&!$('ed').classList.contains('on')){e.preventDefault();$('side').click();return}if($('ed').classList.contains('on')){if(e.key==='Escape')$('cancel').click();if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();$('save').click()}}});
window.addEventListener('hashchange',route);
route();
}
