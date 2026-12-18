// Карточки целей: у ближних врагов героя в кадре — портрет, тип и дистанция рядом с меткой.
// Принцип «цель читается до выстрела»: игрок решает, кого бить, до того как различит модель (Ace Combat — метка с именем
// и дистанцией; Star Wars Squadrons — рамка цели с типом корабля). Дальняя цель видна рамкой с портретом, а не точкой.
// Рисуется поверх HUD (view.hctx) после view.render; общий вид v34 не трогается.
const LOKALNO=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname),KOREN=LOKALNO?'muha-web/art/':'../art/';
const FAYL={yayco:'muha-novorozhdennaya.png',muha:'muha-avatar.png',korona:'muha-obuchennaya.png',chelovek:'igrok-avatar.png'};
const KART={};for(const [k,f] of Object.entries(FAYL)){const im=new Image();im.src=KOREN+f+'?v=2';KART[k]=im}
/* тип цели → портрет и подпись; разные типы — разные портреты */
const TIP={'ЛИЧИНКА':['yayco','ЛИЧИНКА'],'МУХА':['muha','МУХА'],'БОЕЦ':['muha','БОЕЦ'],'ОХОТНИК':['korona','ОХОТНИК'],'АС':['korona','АС']};
/* знак ранга на портрете: МУХА и ОХОТНИК без знака, БОЕЦ — одна галка, АС — две; именной ас — звезда (приёмка 07.12: МУХА и БОЕЦ были неразличимы) */
const ZNAK={'БОЕЦ':1,'АС':2};
function znak(c,n,zv,x,y,col){if(!n&&!zv)return;c.save();c.fillStyle='#071410';c.strokeStyle=zv?'#ffd25a':col;c.lineWidth=1.5;c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();c.stroke();c.lineWidth=2;
 if(zv){c.fillStyle='#ffd25a';c.beginPath();for(let i=0;i<10;i++){const r=i%2?2.6:6.2,a=-Math.PI/2+i*Math.PI/5;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.fill()}
 else for(let i=0;i<n;i++){const yy=y-1+(i-(n-1)/2)*4;c.beginPath();c.moveTo(x-4,yy-2);c.lineTo(x,yy+2);c.lineTo(x+4,yy-2);c.stroke()}c.restore()}
const KOMANDA=['#6fe08a','#ff6a4e'],ZOLOTO='#ffd25a',MAKS=4;
/* табло счёта (DOM #board) и лента сбитий — занятые места для карточек (приёмка 08.12: карточки уходили под табло) */
const doska=()=>{const out=[];for(const id of['board','dead']){const el=document.getElementById(id);if(!el||el.hidden||el.offsetParent===null)continue;const r=el.getBoundingClientRect(),c=document.getElementById('stage')?.getBoundingClientRect()||{left:0,top:0};if(r.width)out.push([r.left-c.left-4,r.top-c.top-4,r.width+8,r.height+8])}return out};
export function metki(view,{tip}){const rn=view.render.bind(view);let est=new Set();
 window.__metki={est:id=>est.has(id),skolko:()=>est.size};
 view.render=(sim,o={})=>{const r=rn(sim,o);est=new Set();const h=view.hero;if(!view.ready||!h||!h.alive||!o.arena)return r;
  const c=view.hctx,W=view.w,H=view.h,m=Math.min(W,H),k=m<500?.8:1;
  const spisok=[];for(const p of sim.planes){if(!p.alive||p.team===h.team)continue;const s=view.project(p.p);if(!s.front||s.x<0||s.x>W||s.y<0||s.y>H)continue;
   if(view.vSolnce?.(p.p))continue;if(h.targetKind==='plane'&&h.targetId===p.id){est.add(p.id);continue}/* выбранная цель — рамка и дистанция у вида (18.12: у цели только рамка + дистанция) */spisok.push({p,s,d:Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2])})}
  spisok.sort((a,b)=>a.d-b.d);
  /* занятое HUD: полоса прицела со скоростью и высотой (приёмка 07.12: карточки закрывали высотомер и прицел) */
  const sx=Math.min(210,W*.5-34),zanyato=[[W/2-sx-6,H/2-44,sx*2+12,84],...doska(),...(view.zanyato||[]),...(view._selRect?[view._selRect]:[]),...(view.tabloRect?[view.tabloRect]:[]),[W*.2,50,W*.6,24]],/* баннеры, выбранная цель, лента сбитий (кадр назад), верхняя строка счёта — 18.12 */per=(a,q)=>a[0]<q[0]+q[2]&&q[0]<a[0]+a[2]&&a[1]<q[1]+q[3]&&q[1]<a[1]+a[3];
  for(const {p,s,d} of spisok.slice(0,m<500?2:MAKS)){const t=tip(p.id),zv=t.as,[kl,nazv]=t.chelovek?['chelovek','ПИЛОТ']:TIP[t.rank]||TIP['МУХА'];
   const col=zv?ZOLOTO:KOMANDA[p.team]||KOMANDA[1],R=Math.round((d<700?22:d<1600?18:16)*k),w=Math.round(108*k),cw=R*2+w,ch=R*2;
   c.save();
   /* рамка вокруг самой цели: дальняя цель — тоже рамка, не точка */
   const b=Math.max(10,Math.round(14*k));c.strokeStyle=col;c.lineWidth=2;c.beginPath();
   for(const [sx2,sy] of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.moveTo(s.x+sx2*b,s.y+sy*(b-6));c.lineTo(s.x+sx2*b,s.y+sy*b);c.lineTo(s.x+sx2*(b-6),s.y+sy*b)}c.stroke();
   /* место карточки: справа или слева от цели, со сдвигом вверх/вниз, мимо занятого и в пределах экрана */
   let mesto=null;for(const dy of[0,-1,1,-2,2,-3,3])for(const strana of[1,-1]){if(mesto)break;const x=Math.round(strana>0?s.x+b+8:s.x-b-8-cw),y=Math.round(s.y-ch/2+dy*(ch+4)),q=[x,y,cw,ch];
    if(x<4||y<4||x+cw>W-4||y+ch>H-4||zanyato.some(z=>per(q,z)))continue;mesto=q}
   est.add(p.id);if(!mesto){c.restore();continue}const [x,y]=mesto;zanyato.push(mesto);
   /* выноска к карточке */
   c.globalAlpha=.75;c.beginPath();c.moveTo(s.x+(x>s.x?b:-b),s.y);c.lineTo(x>s.x?x:x+cw,y+R);c.stroke();c.globalAlpha=1;
   /* карточка: портрет-круг + позывной + тип и дистанция; позывной в карточке — штатная подпись под ней не теряется */
   c.fillStyle='rgba(6,14,10,.82)';c.fillRect(x,y,cw,ch);c.strokeStyle=col;c.lineWidth=1.5;c.strokeRect(x+.5,y+.5,cw-1,ch-1);
   const im=t.portret||KART[kl];c.save();c.beginPath();c.arc(x+R,y+R,R-3,0,Math.PI*2);c.clip();c.fillStyle='#1b2a20';c.fill();
   if(t.portret)c.drawImage(im,x+1,y+1,R*2-2,R*2-2);else if(im.complete&&im.naturalWidth){if(p.team===0&&kl!=='chelovek')c.filter='hue-rotate(160deg)';c.drawImage(im,x+3,y+3,R*2-6,R*2-6)}c.restore();
   znak(c,t.chelovek?0:ZNAK[t.rank]||0,zv,x+R*2-4,y+ch-4,col);
   const f=Math.max(10,Math.round(11*k));c.textAlign='left';c.textBaseline='alphabetic';
   c.fillStyle=col;c.font=`900 ${f}px ui-monospace,Menlo,monospace`;c.fillText((p.callsign||nazv).slice(0,15),x+R*2+5,y+R-2);
   c.fillStyle='#e8f5ea';c.font=`700 ${f}px ui-monospace,Menlo,monospace`;c.fillText(`${nazv} ${d<1000?Math.round(d)+' м':(d/1000).toFixed(1)+' км'}`,x+R*2+5,y+R+f+1);
   c.restore()}
  return r}}
