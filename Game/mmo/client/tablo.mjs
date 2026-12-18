// Табло «кто кого» для зрителя (08.12, Рот: «табло с понятным кто кого»). Две вещи на HUD:
//  - лента сбитий справа: портрет охотника → портрет жертвы и чем (пушка, ракета, метеорит, башня) — 4 последних, 9 с;
//  - дуэль кадра снизу: герой камеры и его цель — портреты, имена, форма мухи, дистанция.
// Образец — лента убийств шутеров и Ace Combat (имя сбитого с чем сбит); Schell «The Art of Game Design», линза понятности:
// зритель за секунду понимает, кто с кем дерётся и кто ведёт.
const CHEM={gun:'ПУШКА',missile:'РАКЕТА',meteor:'МЕТЕОРИТ',building:'О БАШНЮ',ground:'О ЗЕМЛЮ',collision:'ТАРАН'};
const KOM=['#6fe08a','#ff6a4e'],lenta=[];
export function tablo(view,{portret,forma,zritel}){
 const rn=view.render.bind(view);
 view.render=(sim,o={})=>{const r=rn(sim,o);if(!view.ready||!o.arena)return r;const c=view.hctx,W=view.w,H=view.h,mal=Math.min(W,H)<500,t=sim.t;
  const ris=(id,x,y,R)=>{const p=sim.planes[id],im=p?portret(id,p.team):null;c.save();c.beginPath();c.arc(x+R,y+R,R,0,Math.PI*2);c.fillStyle='#14231b';c.fill();c.strokeStyle=KOM[p?.team??1];c.lineWidth=1.5;c.stroke();c.clip();if(im)c.drawImage(im,x,y,R*2,R*2);c.restore()};
  const imya=id=>(sim.planes[id]?.callsign||'').replace(' ★','');
  /* лента сбитий */
  while(lenta.length&&t-lenta[0].t>9)lenta.shift();
  const R=mal?10:13,rh=R*2+6,w=mal?190:250;/* узкий экран: под табло счёта (приёмка 08.12: на 390 лента налезала на строку зрителя) */let y=mal?64:86;if(W<600){y=96;const b=document.getElementById('board')?.getBoundingClientRect();if(b?.height)y=Math.round(b.bottom-(document.getElementById('stage')?.getBoundingClientRect().top||0)+6)}const x=W-w-10,y0=y;view.tabloRect=null;c.textBaseline='middle';
  for(const e of lenta.slice(-4)){c.fillStyle='rgba(6,14,10,.72)';c.fillRect(x,y,w,rh);let cx=x+4;
   if(e.by!=null){ris(e.by,cx,y+3,R);c.fillStyle=KOM[sim.planes[e.by]?.team??1];c.font=`800 ${mal?10:11}px ui-monospace,Menlo,monospace`;c.textAlign='left';c.fillText(imya(e.by),cx+R*2+4,y+rh/2);cx+=R*2+4+c.measureText(imya(e.by)).width+6;
    c.fillStyle='#e8f5ea';c.fillText('▶',cx,y+rh/2);cx+=14}
   ris(e.plane,cx,y+3,R);c.fillStyle=KOM[sim.planes[e.plane]?.team??1];c.font=`800 ${mal?10:11}px ui-monospace,Menlo,monospace`;c.textAlign='left';c.fillText(imya(e.plane),cx+R*2+4,y+rh/2);
   c.fillStyle=e.reason==='meteor'?'#ffb347':'#c9d8cf';c.font=`700 ${mal?9:10}px ui-monospace,Menlo,monospace`;c.textAlign='right';{const pr=CHEM[e.reason]||'',kon=cx+R*2+4+(c.font=`800 ${mal?10:11}px ui-monospace,Menlo,monospace`,c.measureText(imya(e.plane)).width);c.font=`700 ${mal?9:10}px ui-monospace,Menlo,monospace`;if(kon+6<x+w-5-c.measureText(pr).width)c.fillText(pr,x+w-5,y+rh/2)}/* узкая лента: причина не налезает на имя — не влезла, не пишется (18.12) */y+=rh+3;view.tabloRect=[x-4,y0-4,w+8,y-y0+8]}
  /* дуэль кадра — только зрителю */
  if(zritel()){const h=view.hero,tg=h?.alive&&h.targetId!=null?sim.planes[h.targetId]:null;
   if(h&&tg&&tg.alive&&tg.team!==h.team){const d=Math.hypot(tg.p[0]-h.p[0],tg.p[1]-h.p[1],tg.p[2]-h.p[2]);if(d<2500){const R2=mal?13:17,bw=mal?300:380,bx=W/2-bw/2,by=W<600?H-176-(R2*2+8):H-(mal?44:58)-(mal?0:28);/* узкий экран: над радаром (приёмка 08.12: радар налезал) */
    c.fillStyle='rgba(6,14,10,.72)';c.fillRect(bx,by,bw,R2*2+8);ris(h.id,bx+4,by+4,R2);ris(tg.id,bx+bw-4-R2*2,by+4,R2);
    c.font=`900 ${mal?11:13}px ui-monospace,Menlo,monospace`;c.textAlign='left';c.fillStyle=KOM[h.team];c.fillText(imya(h.id),bx+R2*2+10,by+R2-1);c.font=`700 ${mal?9:10}px ui-monospace,Menlo,monospace`;c.fillStyle='#c9d8cf';c.fillText(forma(h.id),bx+R2*2+10,by+R2+12);
    c.textAlign='right';c.font=`900 ${mal?11:13}px ui-monospace,Menlo,monospace`;c.fillStyle=KOM[tg.team];c.fillText(imya(tg.id),bx+bw-R2*2-10,by+R2-1);c.font=`700 ${mal?9:10}px ui-monospace,Menlo,monospace`;c.fillStyle='#c9d8cf';c.fillText(forma(tg.id),bx+bw-R2*2-10,by+R2+12);
    c.textAlign='center';c.fillStyle='#e8f5ea';c.font=`900 ${mal?11:13}px ui-monospace,Menlo,monospace`;c.fillText('⟷',W/2,by+R2-1);c.font=`700 ${mal?9:10}px ui-monospace,Menlo,monospace`;c.fillText(d<1000?`${Math.round(d)} м`:`${(d/1000).toFixed(1)} км`,W/2,by+R2+12)}}}
  return r};
 return{sbit:e=>{if(e.type==='kill')lenta.push({t:e.t,by:e.by,plane:e.plane,reason:e.reason})}}}
