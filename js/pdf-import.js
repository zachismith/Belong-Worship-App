/* Turns a chord chart PDF into ChordPro text. Loaded before app.js; uses HDR and isChordLine from js/chordpro.js. */
/*GLYPH-COMMON-START*/
const GN=32;
function flatten(cmds){ // cmds: [['M',x,y],['L',x,y],['Q',x1,y1,x,y],['C',x1,y1,x2,y2,x,y],['Z']] -> contours of points
  const cs=[];let c=null,px=0,py=0,sx=0,sy=0;
  for(const k of cmds){const t=k[0];
    if(t==='M'){if(c&&c.length>1)cs.push(c);c=[[k[1],k[2]]];px=sx=k[1];py=sy=k[2]}
    else if(t==='L'){c.push([k[1],k[2]]);px=k[1];py=k[2]}
    else if(t==='Q'){for(let i=1;i<=6;i++){const u=i/6,v=1-u;c.push([v*v*px+2*v*u*k[1]+u*u*k[3],v*v*py+2*v*u*k[2]+u*u*k[4]])}px=k[3];py=k[4]}
    else if(t==='C'){for(let i=1;i<=8;i++){const u=i/8,v=1-u;c.push([v*v*v*px+3*v*v*u*k[1]+3*v*u*u*k[3]+u*u*u*k[5],v*v*v*py+3*v*v*u*k[2]+3*v*u*u*k[4]+u*u*u*k[6]])}px=k[5];py=k[6]}
    else if(t==='Z'){if(c){c.push([sx,sy]);px=sx;py=sy}}}
  if(c&&c.length>1)cs.push(c);return cs}
function resample(cs,n){ // contours -> n points evenly by arc length
  const segs=[];let tot=0;
  for(const c of cs)for(let i=1;i<c.length;i++){const l=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(l>0){segs.push([c[i-1],c[i],l]);tot+=l}}
  const out=[];if(!tot)return out;let si=0,acc=0;
  for(let k=0;k<n;k++){const d=(k+.5)*tot/n;while(si<segs.length-1&&acc+segs[si][2]<d){acc+=segs[si][2];si++}
    const [a,b,l]=segs[si],u=Math.min(1,Math.max(0,(d-acc)/l));out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])}
  return out}
const bboxOf=pts=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of pts){if(x<a)a=x;if(y<b)b=y;if(x>c)c=x;if(y>d)d=y}return[a,b,c,d]};
/*GLYPH-COMMON-END*/
/*VEC-START*/
let REFS=null;
function loadRefs(txt){const dec=s=>(parseInt(s,36)-400)/400;
  return txt.trim().split('\n').map(l=>{const[ch,st,nc,adv,bb,p]=l.split('\t');const pts=[];for(let i=0;i<p.length;i+=4)pts.push([dec(p.slice(i,i+2)),dec(p.slice(i+2,i+4))]);
    const b=bb.split(',').map(Number);return{ch,st,nc:+nc,adv:+adv,x0:b[0],y0:b[1],x1:b[2],y1:b[3],h:b[3]-b[1],pts}})}
function chamfer(a,b){let s=0;for(const p of a){let m=1e9;for(const q of b){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<m)m=d}s+=Math.sqrt(m)}
  for(const q of b){let m=1e9;for(const p of a){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<m)m=d}s+=Math.sqrt(m)}return s/(a.length+b.length)}
function vecContours(fnArray,argsArray,OPS,H){
  const out=[];let ctm=[1,0,0,1,0,0],stack=[],cur=[];
  const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
  const P=(x,y)=>[ctm[0]*x+ctm[2]*y+ctm[4],H-(ctm[1]*x+ctm[3]*y+ctm[5])];
  for(let i=0;i<fnArray.length;i++){const f=fnArray[i],a=argsArray[i];
    if(f===OPS.save)stack.push(ctm);else if(f===OPS.restore)ctm=stack.pop()||ctm;
    else if(f===OPS.transform)ctm=mul(ctm,a);
    else if(f===OPS.constructPath){const ops=a[0],c=a[1];let j=0,lx=0,ly=0;
      for(const o of ops){
        if(o===OPS.moveTo){cur.push(['M',...P(c[j],c[j+1])]);lx=c[j];ly=c[j+1];j+=2}
        else if(o===OPS.lineTo){cur.push(['L',...P(c[j],c[j+1])]);lx=c[j];ly=c[j+1];j+=2}
        else if(o===OPS.curveTo){cur.push(['C',...P(c[j],c[j+1]),...P(c[j+2],c[j+3]),...P(c[j+4],c[j+5])]);lx=c[j+4];ly=c[j+5];j+=6}
        else if(o===OPS.curveTo2){cur.push(['C',...P(lx,ly),...P(c[j],c[j+1]),...P(c[j+2],c[j+3])]);lx=c[j+2];ly=c[j+3];j+=4}
        else if(o===OPS.curveTo3){cur.push(['C',...P(c[j],c[j+1]),...P(c[j+2],c[j+3]),...P(c[j+2],c[j+3])]);lx=c[j+2];ly=c[j+3];j+=4}
        else if(o===OPS.closePath)cur.push(['Z']);
        else if(o===OPS.rectangle){const[x,y,w,h]=c.slice(j,j+4);cur.push(['M',...P(x,y)],['L',...P(x+w,y)],['L',...P(x+w,y+h)],['L',...P(x,y+h)],['Z']);j+=4}}}
    else if(f===OPS.fill||f===OPS.eoFill||f===OPS.fillStroke||f===OPS.eoFillStroke||f===OPS.closeFillStroke||f===OPS.closeEOFillStroke){for(const c of flatten(cur)){const bb=bboxOf(c);if(bb[2]-bb[0]<60&&bb[3]-bb[1]<60)out.push({c,bb})}cur=[]}
    else if(f===OPS.stroke||f===OPS.closeStroke||f===OPS.endPath)cur=[]}
  return out}
function vecItems(conts){
  if(!conts.length)return[];REFS=REFS||loadRefs(GLYPHS);
  conts.sort((a,b)=>a.bb[1]-b.bb[1]);
  // bands: merge vertically overlapping contours
  let bands=[];for(const c of conts){const b=bands[bands.length-1];if(b&&c.bb[1]<=b.y1+.2){b.cs.push(c);b.y1=Math.max(b.y1,c.bb[3])}else bands.push({y0:c.bb[1],y1:c.bb[3],cs:[c]})}
  // small bands (i dots, accents) join the band just below
  for(let i=bands.length-2;i>=0;i--){const a=bands[i],b=bands[i+1],ha=a.y1-a.y0,hb=b.y1-b.y0;if(ha<hb*.4&&b.y0-a.y1<hb*.5){b.cs=a.cs.concat(b.cs);b.y0=a.y0;bands.splice(i,1)}}
  const items=[];
  for(const band of bands){
    const cs=band.cs.sort((a,b)=>a.bb[0]-b.bb[0]),gl=[];
    for(const c of cs){const g=gl.find(g=>{const ov=Math.min(g.bb[2],c.bb[2])-Math.max(g.bb[0],c.bb[0]);return ov>=.5*Math.min(g.bb[2]-g.bb[0],c.bb[2]-c.bb[0])});
      if(g){g.cs.push(c.c);g.bb=[Math.min(g.bb[0],c.bb[0]),Math.min(g.bb[1],c.bb[1]),Math.max(g.bb[2],c.bb[2]),Math.max(g.bb[3],c.bb[3])]}else gl.push({cs:[c.c],bb:c.bb.slice()})}
    for(const g of gl){g.pts=resample(g.cs,GN);g.h=Math.max(.01,g.bb[3]-g.bb[1])}
    const score=(g,r,B,S)=>{const s=g.h/Math.max(.02,r.h);const by=B==null?g.bb[3]+r.y0*s:B;
      const e=g.pts.map(([x,y])=>[(x-g.bb[0])/s+r.x0,(by-y)/s]);return chamfer(e,r.pts)/Math.max(.05,r.h,r.x1-r.x0)+(S?.08*Math.abs(Math.log(s/S)):0)};
    const best=(g,B,S)=>{if(!g.cand){const ag=(g.bb[2]-g.bb[0])/g.h;g.cand=REFS.filter(r=>r.nc===g.cs.length&&Math.abs(Math.log((ag+.08)/((r.x1-r.x0)/Math.max(.02,r.h)+.08)))<.5);if(!g.cand.length)g.cand=REFS.filter(r=>r.nc===g.cs.length);if(!g.cand.length)g.cand=REFS}const cand=g.cand;let m=null;for(const r of cand){const v=score(g,r,B,S);if(!m||v<m.v)m={r,v}}return m};
    for(const g of gl)g.m1=best(g,null,null);
    // baseline: the most common glyph bottom; size: tallest cap/ascender in the line is about 0.716em in Arial
    const bots=gl.map(g=>g.bb[3]).sort((x,y)=>x-y);let B=bots[0],bc=0;
    for(const b of bots){const c=bots.filter(x=>Math.abs(x-b)<.5).length;if(c>bc){bc=c;B=b}}
    const top=g=>B-g.bb[1],med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
    const lt=gl.filter(g=>/[A-Za-z0-9]/.test(g.m1.r.ch)),mx=Math.max(...(lt.length?lt:gl).map(top));
    // try "tallest letter is a capital" vs "tallest letter is x-height" vs pass-1 guess; keep the best fit
    let S=mx/0.716,bestT=1e9;
    const mn=Math.min(...(lt.length?lt:gl).map(top));
    if(mx<mn*1.15)for(const c of [mx/0.716,mx/0.519,lt.length?med(lt.map(g=>g.h/Math.max(.02,g.m1.r.h))):mx/0.716]){let t=0;for(const g of gl)t+=best(g,B,c).v;if(t<bestT-1e-6){bestT=t;S=c}}
    // words in a smaller font on the same line (e.g. "(To Ending)") get their own size
    const words=[];for(const g of gl){const w=words[words.length-1];if(w&&g.bb[0]-w.x1<S*.2){w.g.push(g);w.x1=Math.max(w.x1,g.bb[2])}else words.push({g:[g],x1:g.bb[2]})}
    for(const w of words){const t=w.g.map(top),wm=Math.max(...t),wn=Math.min(...t);w.S=(wm<mx*.85&&wm>wn*1.2&&wm<S*.6)?wm/0.716:S}
    for(const w of words)for(const g of w.g){const m=best(g,B,w.S),s=g.h/Math.max(.02,m.r.h);
      items.push({s:m.r.ch,x:g.bb[0]-m.r.x0*s,y:B,w:m.r.adv*s,size:w.S,font:m.r.st==='b'?'bold':m.r.st==='i'?'italic':'',v:m.v})}}
  // l / I / | are the same shape in Arial: decide from the word around them
  items.sort((a,b)=>a.y-b.y||a.x-b.x);
  for(let i=0;i<items.length;i++){const o=items[i];if(!/^[lI]$/.test(o.s))continue;
    const near=(k)=>{const p=items[k];return p&&Math.abs(p.y-o.y)<1&&Math.abs((k<i?p.x+p.w-o.x:o.x+o.w-p.x))<o.size*.12?p:null};
    const pv=near(i-1),nx=near(i+1);
    if(!pv&&!nx)o.s=o.size>0&&items.some(p=>p!==o&&Math.abs(p.y-o.y)<1&&p.font===o.font&&/[a-z]/.test(p.s))?'I':(o.w/o.size<.3?'|':'I');
    else if(!pv&&nx)o.s=(/^['’]$/.test(nx.s)||/[A-Z]/.test(nx.s)||(()=>{let w='I',k=i+1;while(near(k)&&k<items.length){w+=items[k].s;k++;if(!near(k))break}return/^(Is|It|If|In|Its|Isaiah|Israel|Immanuel|Into)$/.test(w)})())?'I':'l';
    else o.s=pv&&/[a-z'’]/.test(pv.s)?'l':(nx&&/[a-z]/.test(nx.s)?'l':'I')}
  for(let i=0;i<items.length;i++){const o=items[i],n=items[i+1],p=items[i-1];
    if(o.s==='{')o.s='(';if(o.s==='}')o.s=')';
    if(o.s==='/'&&n&&Math.abs(n.y-o.y)<1&&n.x-(o.x+o.w)<o.size*.12&&/[a-z]/.test(n.s)&&!(p&&Math.abs(p.y-o.y)<1&&o.x-(p.x+p.w)<o.size*.12))o.s='I'}
  return items}
/*VEC-END*/

/*PDF-START*/
/* PDF chord chart -> ChordPro. Works on PDFs with real text (SongSelect exports, Word/Pages exports); scans/photos have no text to read. */
const nrm=t=>t.replace(/♯/g,'#').replace(/♭/g,'b').replace(/[–—]/g,'-').replace(/ /g,' ');
/* Helvetica-like relative widths for ASCII 32..126, used to place each character inside a text run */
const AW='278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584'.split(',').map(Number);
const cwOf=ch=>{const c=ch.charCodeAt(0);return c>=32&&c<=126?AW[c-32]:556};
function mkRow(items){
  items=items.slice().sort((a,b)=>a.x-b.x);
  let text='',xs=[],ix=[],end=null;
  items.forEach((o,n)=>{const ws=[...o.s].map(cwOf),tot=ws.reduce((a,b)=>a+b,0)||1,k=o.w/tot;
    if(end!=null&&o.x-end>o.size*.12&&!text.endsWith(' ')){text+=' ';xs.push(end);ix.push(-1)}
    let x=o.x;[...o.s].forEach((ch,i)=>{text+=ch;xs.push(x);ix.push(n);x+=ws[i]*k});end=o.x+o.w});
  return{items,text,xs,ix,y:items[0].y,size:Math.max(...items.map(o=>o.size))}}
function pdfRows(pg){
  const it=pg.items.map(o=>({...o,s:nrm(o.s)})).filter(o=>o.s.trim()).sort((a,b)=>a.y-b.y||a.x-b.x),g=[];
  for(const o of it){const r=g.find(r=>Math.abs(r.y-o.y)<Math.max(2,o.size*.45));if(r)r.items.push(o);else g.push({y:o.y,items:[o]})}
  return g.map(r=>mkRow(r.items)).sort((a,b)=>a.y-b.y)}
function splitCols(pg,rows){
  const mid=pg.w*.45,hd=[];
  for(const r of rows)for(const o of r.items)if(HDR.test(o.s.trim()))hd.push(o);
  if(!(hd.some(o=>o.x>mid)&&hd.some(o=>o.x<mid)))return rows;
  const top=Math.min(...hd.map(o=>o.y))-2,L=[],R=[];
  for(const r of rows.filter(r=>r.y>=top)){const a=r.items.filter(o=>o.x<mid),b=r.items.filter(o=>o.x>=mid);if(a.length)L.push(mkRow(a));if(b.length)R.push(mkRow(b))}
  return rows.filter(r=>r.y<top).concat(L,R)}
const FOOT=/(CCLI|SongSelect|Terms of Use|For use solely|All rights reserved|Admin\.? by|©|\(c\)\s|Copyright|Public Domain|Licen[cs]e\s*#|Page \d+ of \d+|^\d+$)/i;
const META=[['key',/\b(?:Key|KEY)(?:\s+of)?\s*[-:=]?\s*([A-Ga-g][#b]?)\s?(m(?:in(?:or)?)?|maj(?:or)?|Maj(?:or)?|Min(?:or)?)?(?![a-z])/],['tempo',/\bTempo\s*[-:=]?\s*(\d{2,3})/i],['time',/\bTime(?:\s*Sig\w*)?\s*[-:=]?\s*(\d{1,2}\/\d{1,2})/i]];
function merge(ch,ly){
  const toks=[];for(const m of ch.text.matchAll(/\S+/g))toks.push({c:m[0],x:ch.xs[m.index]});
  let t=ly.text;const xs=ly.xs,cw=ly.size*.5,words=[];
  for(const m of t.matchAll(/\S+/g))words.push({i:m.index,x0:xs[m.index],x1:xs[m.index+m[0].length-1]+cw});
  /* each chord goes to the start of the word or syllable it sits over; a chord in the gap goes to the next word */
  const at=toks.map(k=>{if(!words.length||k.x>words[words.length-1].x1+cw*.5)return-1;
    let w=words.find(w=>k.x<w.x1);if(!w)return-1;return w.i});
  let tail='';
  for(let n=toks.length-1;n>=0;n--){const i=at[n],c='['+toks[n].c+']';
    if(i<0){if(/^[|/-]$/.test(toks[n].c))tail=' '+toks[n].c+tail;else tail=' '+c+tail;continue}
    if(/^[|/-]$/.test(toks[n].c))continue;
    t=t.slice(0,i)+c+t.slice(i)}
  t=t.replace(/\s+$/,'')+tail;  return dehyph(t)}
const dehyph=t=>t.replace(/(\p{L})\s*(\[[^\]]*\])?\s*-\s+(\[[^\]]*\])?(?=\p{L})/gu,'$1$2$3').replace(/\s+$/,'');
const fixChords=t=>t.replace(/\S+/g,w=>/^[A-G][#b]?[A-Za-z0-9#+°()]*(\/[A-G][#b]?)?$/.test(w)?w[0]+w.slice(1).replace(/sus|add|maj|min|dim|aug/gi,x=>x.toLowerCase()):w);
function pdfToChordPro(pages){
  const meta={},out=[],foot=[];let pend=null,seenSec=false;
  let all=[];pages.forEach((pg,pi)=>{
    let rows=pdfRows(pg).map(r=>{const drop=new Set();
      for(const[k,re]of META){const m=re.exec(r.text);if(m){if(!meta[k])meta[k]=k==='key'?m[1][0].toUpperCase()+m[1].slice(1)+(m[2]&&/^m/i.test(m[2])&&!/^maj/i.test(m[2])?'m':''):m[1];for(let i=m.index;i<m.index+m[0].length;i++)if(r.ix[i]>=0)drop.add(r.ix[i])}}
      if(!drop.size)return r;const keep=r.items.filter((o,n)=>!drop.has(n));return keep.length?mkRow(keep):null}).filter(Boolean);
    splitCols(pg,rows).forEach(r=>all.push({...r,pi}))});
  if(!all.length)return null;
  const p0=all.filter(r=>r.pi===0&&!isChordLine(r.text)&&!HDR.test(r.text.trim())),big=Math.max(...p0.map(r=>r.size)),title=p0.find(r=>r.size===big);
  const flush=()=>{if(pend){out.push(pend.text.trim().split(/\s+/).map(c=>/^[|/-]$/.test(c)?c:'['+c+']').join(' '));pend=null}};
  for(const r of all){
    let t=r.text.trim();
    if(r===title){meta.title=t;continue}
    if(r.pi>0&&title&&t.startsWith(title.text.trim()))continue;
    const fx=fixChords(r.text);if(fx!==r.text&&isChordLine(fx)){r.text=fx;t=fx.trim()}
    const cm=/^(.*?\S)\s+(\([^)]*\))\s*$/.exec(t);if(cm&&isChordLine(cm[1])){flush();out.push(cm[1].split(/\s+/).map(c=>c==='|'?'|':'['+c+']').join(' ')+' '+cm[2]);continue}
    const cc=/CCLI\s*Song\s*(?:#|No\.?|Number)?\s*:?\s*(\d+)/i.exec(t);if(cc){meta.ccli=cc[1];continue}
    if(FOOT.test(t)){if(/©|Copyright|\(c\)|Public Domain/i.test(t))foot.push(t);continue}
    if(HDR.test(t)){flush();seenSec=true;out.push('',t.replace(/:\s*$/,''));continue}
    if(isChordLine(t)){flush();pend=r;continue}
    if(!seenSec&&!meta.author&&r.pi===0&&title&&r.y>title.y){meta.author=t.replace(/^Words and Music by\s*/i,'');continue}
    if(pend){out.push(merge(pend,r));pend=null}else out.push(dehyph(t))}
  flush();
  if(foot.length)meta.copyright=foot.join(' ');
  const head=['title','author','key','tempo','time','ccli'].filter(k=>meta[k]).map(k=>`{${k}: ${meta[k]}}`);
  return head.join('\n')+'\n'+out.join('\n').replace(/\n{3,}/g,'\n\n')+(meta.copyright?`\n\n{copyright: ${meta.copyright}}`:'')+'\n'}
/*PDF-END*/
