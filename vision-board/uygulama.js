{
const $=i=>document.getElementById(i),T=window.TASARIMLAR||[];
const FONT=[['VPacifico','Pacifico'],['VSerif','DM Serif'],['VPoppins','Poppins'],['VCaveat','Caveat'],['VPlayfair','Playfair'],['VVibes','Great Vibes'],['VAnton','Anton'],['VAmatic','Amatic']];
const RENK=['#26364d','#ffffff','#c8553d','#e3a73f','#2f4a3f','#8fae93','#f2c6b4','#4a1f63','#d6457f','#000000'];
const BOYUT={'A4 yatay':[297,210],'A4 dikey':[210,297],'A3 yatay':[420,297],'A3 dikey':[297,420],'Kare':[210,210]};
const HAZIR=['Hayallerim gerçek oluyor','Bu yıl benim yılım','Kendime güveniyorum','Her gün bir adım','Sağlıklı ve mutluyum','Bolluğa açığım','2027 hedeflerim','Önce ben'];
const yazi=(text,x,y,size,o={})=>({t:'yazi',text,x,y,size,r:0,font:'VPacifico',color:'#26364d',bg:'',align:'center',...o});
const resim=(ad,x,y,w,r=0)=>{const d=T.find(d=>d.dosya.includes(ad));return d&&{t:'img',src:'tasarimlar/'+d.dosya,x,y,w,h:w*d.oran,r,f:'yok'}};
const ornek=()=>({w:297,h:210,bg:'#f7dfe4',items:[yazi('2027 hayallerim',148,28,20,{color:'#4a1f63'}),resim('dunya',55,80,72,-5),resim('ev',242,80,72,4),resim('hayal',148,98,68),resim('kitap',56,160,58,4),resim('para',242,160,60,-4),yazi('Buraya kendi\nhedefini yaz',148,170,11,{font:'VCaveat',bg:'#ffffff'})].filter(Boolean)});
// p: pano, sec: seçili öğe sırası, K: kullanıcı fotoğrafları (kimlik -> data URL)
let p=ornek(),sec=-1,K={},son=[],sonra=[],kayit=JSON.stringify(p),kilavuz=[],bicim={font:'VPacifico',color:'#26364d',bg:'',align:'center'};
const c=$('tuval'),g=c.getContext('2d'),onbellek={};

/* ---- kayıt (IndexedDB, yalnızca bu tarayıcı) ---- */
const db=new Promise(r=>{try{const q=indexedDB.open('vision-board',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const yaz=async(k,v)=>{const d=await db;if(d)try{const x=d.transaction('k','readwrite');x.onabort=()=>mesaj('Kayıt alanı dolu. Panoyu indirmeyi unutmayın.');x.objectStore('k').put(v,k)}catch{}};
const oku=async k=>{const d=await db;return d&&new Promise(r=>{const q=d.transaction('k').objectStore('k').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()})};
let mz;const mesaj=t=>{$('mesaj').textContent=t;clearTimeout(mz);mz=setTimeout(()=>$('mesaj').textContent='',3500)};
function bitti(){const y=JSON.stringify(p);if(y!==kayit){son.push(kayit);if(son.length>80)son.shift();sonra=[];kayit=y;yaz('pano',p)}yenile()}
function gec(a,b){if(!a.length)return;b.push(kayit);kayit=a.pop();p=JSON.parse(kayit);sec=-1;yaz('pano',p);yenile()}

/* ---- çizim: ekran ve baskı aynı işlevi kullanır ---- */
const kaynak=s=>s.startsWith('u:')?K[s]:s;
function img(s){let o=onbellek[s];if(!o){const i=new Image;o=onbellek[s]={i,ok:false};o.hazir=new Promise(r=>{i.onload=()=>{o.ok=true;r();ciz()};i.onerror=()=>r()});i.src=kaynak(s)||'data:,'}return o}
function olcu(o){if(o.t==='img')return[o.w,o.h];g.save();g.font=`100px ${o.font}`;const L=o.text.split('\n'),w=Math.max(...L.map(l=>g.measureText(l||' ').width))/100*o.size;g.restore();const b=o.bg?.45:.12;return[w+o.size*b*2,L.length*o.size*1.25+(o.bg?o.size*.5:0)]}
function kutu(x,X,Y,w,h,r){x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,r):x.rect(X,Y,w,h)}
function oge(x,o){const[w,h]=olcu(o);x.save();x.translate(o.x,o.y);x.rotate(o.r*Math.PI/180);
 if(o.t==='img'){const im=img(o.src);if(!im.ok){x.fillStyle='#00000018';x.fillRect(-w/2,-h/2,w,h)}
  else{const iw=im.i.naturalWidth||w,ih=im.i.naturalHeight||h;let X=-w/2,Y=-h/2,W=w,H=h;
   if(o.f==='beyaz'){const k=Math.min(w,h)*.05;x.fillStyle='#fff';x.fillRect(X,Y,w,h);X+=k;Y+=k;W-=2*k;H-=2*k}
   if(o.f==='oval'){kutu(x,X,Y,W,H,Math.min(w,h)*.1);x.clip()}if(o.f==='daire'){x.beginPath();x.arc(0,0,w/2,0,7);x.clip()}
   const k=Math.min(iw/W,ih/H),sw=W*k,sh=H*k;x.imageSmoothingQuality='high';x.drawImage(im.i,(iw-sw)/2,(ih-sh)/2,sw,sh,X,Y,W,H)}}
 else{if(o.bg){x.fillStyle=o.bg;kutu(x,-w/2,-h/2,w,h,o.size*.35);x.fill()}
  // küçük mm değerlerinde yazı bozulmasın diye 100 birimle çizilir
  const L=o.text.split('\n'),k=o.size/100,ic=w/2-o.size*(o.bg?.45:.12);x.scale(k,k);x.font=`100px ${o.font}`;x.fillStyle=o.color;x.textAlign=o.align;x.textBaseline='middle';
  const X=o.align==='left'?-ic/k:o.align==='right'?ic/k:0;L.forEach((l,i)=>x.fillText(l,X,(i-(L.length-1)/2)*125+4))}
 x.restore()}
let S=1,OX=0,OY=0,bekle=0;
function ciz(){if(bekle)return;bekle=requestAnimationFrame(()=>{bekle=0;const d=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
 if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
 const alt=62;S=Math.min((W-32)/p.w,(H-20-alt)/p.h);OX=(W-p.w*S)/2;OY=Math.max(12,(H-alt-p.h*S)/2);
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);g.save();g.shadowColor='#1d122655';g.shadowBlur=18;g.shadowOffsetY=5;g.fillStyle=p.bg;g.fillRect(OX,OY,p.w*S,p.h*S);g.restore();
 g.save();g.translate(OX,OY);g.scale(S,S);g.beginPath();g.rect(0,0,p.w,p.h);g.clip();p.items.forEach(o=>oge(g,o));
 g.strokeStyle='#a45fd0';g.lineWidth=1/S;for(const[a,v]of kilavuz){g.beginPath();a==='x'?(g.moveTo(v,0),g.lineTo(v,p.h)):(g.moveTo(0,v),g.lineTo(p.w,v));g.stroke()}g.restore();
 const o=p.items[sec];if(o){const[w,h]=olcu(o),t=tutamac(o);g.save();g.translate(OX+o.x*S,OY+o.y*S);g.rotate(o.r*Math.PI/180);g.strokeStyle='#7b2fa8';g.lineWidth=2;g.strokeRect(-w*S/2,-h*S/2,w*S,h*S);g.restore();
  for(const[k,x,y]of t){g.beginPath();g.arc(x,y,11,0,7);g.fillStyle=k==='don'?'#ffc93c':'#fff';g.fill();g.strokeStyle='#7b2fa8';g.lineWidth=2.5;g.stroke();if(k==='don'){g.beginPath();g.arc(x,y,4.5,.6,5.6);g.strokeStyle='#2b1638';g.lineWidth=2;g.stroke()}}}})}
function tutamac(o){const[w,h]=olcu(o),a=o.r*Math.PI/180,f=(x,y)=>[OX+o.x*S+x*Math.cos(a)-y*Math.sin(a),OY+o.y*S+x*Math.sin(a)+y*Math.cos(a)],X=w*S/2,Y=h*S/2;
 const y=OY+(o.y-h/2)*S-30<8?Y+28:-Y-28;return[...[[-X,-Y],[X,-Y],[X,Y],[-X,Y]].map(q=>['boy',...f(...q)]),['don',...f(0,y)]]}
function bul(mx,my){const x=(mx-OX)/S,y=(my-OY)/S;for(let i=p.items.length-1;i>=0;i--){const o=p.items[i],[w,h]=olcu(o),a=-o.r*Math.PI/180,dx=x-o.x,dy=y-o.y,b=6/S;
 if(Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<w/2+b&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<h/2+b)return i}return-1}
function boyla(o,b,k){const e=Math.max(b.t==='img'?b.w:b.size*3,1);k=Math.min(Math.max(k,8/e),p.w*3/e);if(o.t==='img'){o.w=b.w*k;o.h=b.h*k}else o.size=b.size*k}

/* ---- sürükleme, boyutlandırma, döndürme, iki parmak ---- */
const parmak=new Map;let is=null;
const yer=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const ikili=()=>{const[a,b]=[...parmak.values()];return{u:Math.hypot(b[0]-a[0],b[1]-a[1])||1,a:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
c.addEventListener('pointerdown',e=>{if(e.button)return;const m=yer(e);try{c.setPointerCapture(e.pointerId)}catch{}parmak.set(e.pointerId,m);
 if(parmak.size===2&&p.items[sec]){is={k:'iki',b:{...p.items[sec]},s:ikili()};return}if(parmak.size>1)return;
 const o=p.items[sec],t=o&&tutamac(o).find(t=>Math.hypot(t[1]-m[0],t[2]-m[1])<22);
 if(t)is={k:t[0],b:{...o},m};else{sec=bul(...m);const q=p.items[sec];is=q?{k:'tasi',b:{...q},m}:null;yenile();if(q)panel(q.t==='yazi'?'yazi':q.src.startsWith('u:')?'foto':'sticker')}});
c.addEventListener('pointermove',e=>{if(!parmak.has(e.pointerId))return;const m=yer(e);parmak.set(e.pointerId,m);const o=p.items[sec];if(!is||!o)return;const b=is.b,cx=OX+b.x*S,cy=OY+b.y*S;kilavuz=[];
 if(is.k==='tasi'){o.x=b.x+(m[0]-is.m[0])/S;o.y=b.y+(m[1]-is.m[1])/S;const y=6/S;if(Math.abs(o.x-p.w/2)<y){o.x=p.w/2;kilavuz.push(['x',o.x])}if(Math.abs(o.y-p.h/2)<y){o.y=p.h/2;kilavuz.push(['y',o.y])}o.x=Math.min(Math.max(o.x,0),p.w);o.y=Math.min(Math.max(o.y,0),p.h)}
 if(is.k==='boy')boyla(o,b,Math.hypot(m[0]-cx,m[1]-cy)/(Math.hypot(is.m[0]-cx,is.m[1]-cy)||1));
 if(is.k==='don'){let r=b.r+(Math.atan2(m[1]-cy,m[0]-cx)-Math.atan2(is.m[1]-cy,is.m[0]-cx))*180/Math.PI;const q=Math.round(r/45)*45;o.r=Math.abs(r-q)<4?q:r}
 if(is.k==='iki'&&parmak.size===2){const n=ikili();boyla(o,b,n.u/is.s.u);o.r=b.r+n.a-is.s.a;o.x=b.x+(n.x-is.s.x)/S;o.y=b.y+(n.y-is.s.y)/S}
 ciz()});
const birak=e=>{if(!parmak.delete(e.pointerId))return;is=null;kilavuz=[];bitti()};c.addEventListener('pointerup',birak);c.addEventListener('pointercancel',birak);
addEventListener('keydown',e=>{if(/TEXTAREA|INPUT/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')){e.preventDefault();return k==='y'||e.shiftKey?gec(sonra,son):gec(son,sonra)}
 const o=p.items[sec];if(!o)return;if(k==='delete'||k==='backspace'){e.preventDefault();return islem('sil')}if(k==='escape'){sec=-1;return yenile()}
 const y={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];if(y&&e.target===c){e.preventDefault();const a=e.shiftKey?10:1;o.x=Math.min(Math.max(o.x+y[0]*a,0),p.w);o.y=Math.min(Math.max(o.y+y[1]*a,0),p.h);bitti()}});
function islem(a){const o=p.items[sec];if(!o)return;if(a==='sil'){p.items.splice(sec,1);sec=-1}
 if(a==='kopya'){p.items.push({...o,x:Math.min(o.x+8,p.w),y:Math.min(o.y+8,p.h)});sec=p.items.length-1}
 if(a==='one'||a==='arkaya'){const n=sec+(a==='one'?1:-1);if(n<0||n>=p.items.length)return;p.items.splice(sec,1);p.items.splice(n,0,o);sec=n}bitti()}
$('arac').onclick=e=>islem(e.target.dataset.is);
function ekle(o){const n=p.items.length%5*6-12;o.x+=n;o.y+=n;p.items.push(o);sec=p.items.length-1;bitti()}

/* ---- paneller ---- */
function panel(a){document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.p===a));document.querySelectorAll('.p').forEach(d=>d.hidden=d.id!=='p-'+a)}
document.querySelector('nav').onclick=e=>e.target.dataset.p&&panel(e.target.dataset.p);
const dugme=(k,metin,is,st)=>{const b=document.createElement('button');b.type='button';b.textContent=metin;if(st)Object.assign(b.style,st);b.onclick=is;k.append(b);return b};
let kat='Hepsi';function liste(){const k=$('kategoriler'),l=$('liste');k.textContent=l.textContent='';
 for(const a of['Hepsi',...new Set(T.map(d=>d.kategori))])dugme(k,a,()=>{kat=a;liste()}).setAttribute('aria-pressed',a===kat);
 for(const d of T)if(kat==='Hepsi'||d.kategori===kat){const b=dugme(l,'',()=>{const m=Math.min(p.w,p.h)*.28,w=d.oran>1?m/d.oran:m;ekle({t:'img',src:'tasarimlar/'+d.dosya,x:p.w/2,y:p.h/2,w,h:w*d.oran,r:0,f:'yok'})}),i=new Image;b.setAttribute('aria-label',d.ad+' ekle');b.title=d.ad;i.alt='';i.loading='lazy';i.src='tasarimlar/'+d.dosya;b.append(i)}
 if(!T.length)l.textContent='Henüz tasarım eklenmemiş.'}
const seciliYazi=()=>p.items[sec]?.t==='yazi'?p.items[sec]:null;
function bic(k,v){bicim[k]=v;const o=seciliYazi();if(o){o[k]=v;bitti()}else yenile()}
FONT.forEach(([f,a])=>dugme($('fontlar'),a,()=>bic('font',f),{fontFamily:f}).dataset.f=f);
function renkler(id,al,ver,bos){const k=$(id);if(bos)dugme(k,'Yok',()=>ver('')).dataset.r='';for(const r of RENK){const b=dugme(k,'',()=>ver(r),{background:r});b.dataset.r=r;b.setAttribute('aria-label','Renk '+r)}
 const i=document.createElement('input');i.type='color';i.id=id+'-ozel';i.setAttribute('aria-label','Özel renk');i.onchange=()=>ver(i.value);k.append(i);return()=>k.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===al()))}
const tazele=[renkler('r-yazi',()=>(seciliYazi()||bicim).color,v=>bic('color',v)),renkler('r-zemin',()=>(seciliYazi()||bicim).bg,v=>bic('bg',v),true),renkler('r-sayfa',()=>p.bg,v=>{p.bg=v;bitti()})];
$('hiza').onclick=e=>e.target.dataset.h&&bic('align',e.target.dataset.h);
const yaziEkle=t=>{ekle(yazi(t,p.w/2,p.h/2,Math.min(p.w,p.h)*.065,{...bicim}));panel('yazi')};
$('yaziekle').onclick=()=>{const s=seciliYazi();yaziEkle(s?'Yeni yazı':$('metin').value.trim()||'Yeni yazı');$('metin').focus();$('metin').select()};
HAZIR.forEach(t=>dugme($('hazir'),t,()=>yaziEkle(t)));
$('metin').oninput=()=>{const o=seciliYazi();if(o){o.text=$('metin').value||' ';ciz()}};$('metin').onchange=()=>bitti();
$('cerceve').onclick=e=>{const o=p.items[sec],f=e.target.dataset.c;if(!f)return;if(o?.t!=='img'||!o.src.startsWith('u:'))return mesaj('Önce panodan bir fotoğraf seçin.');
 const i=onbellek[o.src]?.i,or=i?.naturalWidth?i.naturalHeight/i.naturalWidth:o.h/o.w;o.f=f;o.h=f==='daire'?o.w:o.w*or;bitti()};
$('dosya').onchange=async e=>{for(const f of[...e.target.files]){const u=URL.createObjectURL(f);try{const i=new Image;i.src=u;await i.decode();const k=Math.min(1,2600/Math.max(i.naturalWidth,i.naturalHeight)),t=document.createElement('canvas');t.width=i.naturalWidth*k;t.height=i.naturalHeight*k;t.getContext('2d').drawImage(i,0,0,t.width,t.height);
  const id='u:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);K[id]=f.type==='image/png'?t.toDataURL('image/png'):t.toDataURL('image/jpeg',.92);yaz(id,K[id]);const m=Math.min(p.w,p.h)*.4,or=t.height/t.width,w=or>1?m/or:m;ekle({t:'img',src:id,x:p.w/2,y:p.h/2,w,h:w*or,r:0,f:'beyaz'})}
  catch{mesaj(`“${f.name}” açılamadı. JPG veya PNG deneyin.`)}URL.revokeObjectURL(u)}e.target.value=''};
for(const[a,[w,h]]of Object.entries(BOYUT))dugme($('boyut'),a,()=>{const k=Math.min(w/p.w,h/p.h),dx=(w-p.w*k)/2,dy=(h-p.h*k)/2;p.items.forEach(o=>{o.x=o.x*k+dx;o.y=o.y*k+dy;if(o.t==='img'){o.w*=k;o.h*=k}else o.size*=k});p.w=w;p.h=h;bitti()}).dataset.b=w+'x'+h;
function yenile(){const o=p.items[sec],y=seciliYazi(),b=y||bicim;$('arac').hidden=!o;$('geri').disabled=!son.length;$('ileri').disabled=!sonra.length;
 if(y&&$('metin').value!==y.text)$('metin').value=y.text;if(!y&&document.activeElement!==$('metin'))$('metin').value='';
 const bas=(s,f)=>document.querySelectorAll(s).forEach(e=>e.setAttribute('aria-pressed',!!f(e.dataset)));
 bas('#fontlar button',d=>d.f===b.font);bas('#hiza button',d=>d.h===b.align);bas('#cerceve button',d=>o?.t==='img'&&o.src.startsWith('u:')&&d.c===o.f);bas('#boyut button',d=>d.b===p.w+'x'+p.h);tazele.forEach(f=>f());ciz()}

/* ---- dışa aktarma ---- */
async function cizdir(){const pay=$('tasma').checked?3:0,W=p.w+2*pay,H=p.h+2*pay;await Promise.all(p.items.filter(o=>o.t==='img').map(o=>img(o.src).hazir));
 // 300 DPI; iPad tuval sınırı (16,7 MP) aşılırsa çözünürlük biraz düşer
 const s=Math.min(300/25.4,Math.sqrt(16.5e6/(W*H))),t=document.createElement('canvas');t.width=Math.round(W*s);t.height=Math.round(H*s);const x=t.getContext('2d');x.fillStyle=p.bg;x.fillRect(0,0,t.width,t.height);x.scale(s,s);x.translate(pay,pay);p.items.forEach(o=>oge(x,o));return{t,W,H,pay}}
const blob=(t,m,q)=>new Promise((r,j)=>t.toBlob(b=>b?r(b):j(Error('blob')),m,q));
async function pdf({t,W,H,pay}){const j=new Uint8Array(await(await blob(t,'image/jpeg',.95)).arrayBuffer()),k=72/25.4,n=v=>(v*k).toFixed(3),par=[],yer=[];let u=0;const e=new TextEncoder,ek=v=>{const b=typeof v==='string'?e.encode(v):v;par.push(b);u+=b.length},ob=v=>{yer.push(u);ek(`${yer.length} 0 obj\n${v}`)};
 const ic=`q ${n(W)} 0 0 ${n(H)} 0 0 cm /I Do Q`;ek('%PDF-1.4\n');ob('<</Type/Catalog/Pages 2 0 R>>\nendobj\n');ob('<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
 ob(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(W)} ${n(H)}]/BleedBox[0 0 ${n(W)} ${n(H)}]/TrimBox[${n(pay)} ${n(pay)} ${n(W-pay)} ${n(H-pay)}]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>\nendobj\n`);
 ob(`<</Length ${ic.length}>>stream\n${ic}\nendstream\nendobj\n`);ob(`<</Type/XObject/Subtype/Image/Width ${t.width}/Height ${t.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`);ek(j);ek('\nendstream\nendobj\n');
 const b=u;ek(`xref\n0 6\n0000000000 65535 f \n${yer.map(y=>String(y).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${b}\n%%EOF`);return new Blob(par,{type:'application/pdf'})}
async function indir(tur){const d=[$('pdf'),$('png')];d.forEach(b=>b.disabled=true);mesaj('Hazırlanıyor…');try{const r=await cizdir(),b=tur==='pdf'?await pdf(r):await blob(r.t,'image/png'),ad='vision-board.'+tur;
  if(window.claude?.use){const q=await window.claude.use('downloads');if(!q)return mesaj('Bu görünümde indirme kullanılamıyor.');await q.save({filename:ad,data:b})}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=ad;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
  $('d-indir').close();mesaj('Dosya hazır.')}catch(h){console.error(h);mesaj('İndirilemedi, yeniden deneyin.')}finally{d.forEach(b=>b.disabled=false)}}
$('pdf').onclick=()=>indir('pdf');$('png').onclick=()=>indir('png');$('indir').onclick=()=>$('d-indir').showModal();
$('yeni').onclick=()=>$('d-yeni').showModal();$('yenievet').onclick=()=>{p={w:p.w,h:p.h,bg:'#ffffff',items:[]};sec=-1;$('d-yeni').close();bitti()};
document.querySelectorAll('[data-kapat]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('geri').onclick=()=>gec(son,sonra);$('ileri').onclick=()=>gec(sonra,son);

const izle=new ResizeObserver(ciz);izle.observe(c);panel('sticker');liste();yenile();
Promise.all(FONT.map(([f])=>document.fonts.load(`100px ${f}`,'ğş'))).then(ciz,ciz);
(async()=>{const k=await oku('pano');if(!k||son.length)return;for(const o of k.items)if(o.src?.startsWith('u:')&&!K[o.src])K[o.src]=await oku(o.src);p=k;kayit=JSON.stringify(p);yenile()})();
}
