// Опасные места арены (08.12, Сергей: «расставить места — ловушки, потоки воздушные, падающие метеориты»).
// Чистый модуль: сервер считает по нему правила, клиент рисует те же места. Город — из симуляции (ARENA_GOROD).
// Каждое место видно издалека и меняет исход боя:
//  - ПОТОК — восходящий столб пыли на площади: подбрасывает (+45 м/с вверх) и закрывает обзор — ракета теряет захват.
//    Муха с ракетой на хвосте уходит в ближайший поток (Ace Combat: уход за рельеф; здесь укрытие — пыль).
//  - ПАУТИНА — сеть поперёк улицы между башнями: влетел — скорость 55 м/с и 1,4 с барахтаешься, лёгкая цель; сеть рвётся и
//    нарастает через 25 с.
//  - МЕТЕОРИТ — каждые 10–16 с камень падает туда, где дерутся; за 3,5 с до удара — тень и красный круг на земле/крыше.
export const POTOK={r:55,top:520,v:45,razgon:90},PAUTINA={vys:90,zalip:1.4,skorost:55,narost:25},
 METEOR={chasto:[10,16],preduprezhdenie:3.5,vysota:1300,R:30,Rudar:45,Rvys:90,Hvys:50};
const svobodno=(city,x,z,r)=>!city.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
// потоки — на свободных перекрёстках ближе к центру, не ближе 600 м друг к другу
export function potoki(city){const out=[],S=230,c=[];
 for(let gx=-920;gx<=920;gx+=S)for(let gz=-690;gz<=690;gz+=S)c.push([gx,gz]);
 c.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
 for(const [x,z] of c){if(out.length>=4)break;if(Math.hypot(x,z)<200||!svobodno(city,x,z,POTOK.r+10))continue;if(out.some(p=>Math.hypot(p.x-x,p.z-z)<600))continue;out.push({x,z,r:POTOK.r,top:POTOK.top})}
 return out}
// паутины — поперёк улицы вдоль z между соседними башнями (через одну улицу), полоса 90 м на высоте 240–450 м (там, где мухи дерутся между башнями)
export function pautiny(city){const out=[],B=city.filter(b=>b.kind==='nebo'&&b.h>200);
 for(const a of B)for(const b of B){if(out.length>=5)break;if(b.z<=a.z||Math.abs(b.x-a.x)>35||b.z-a.z>300)continue;
  const z0=a.z+a.d/2,z1=b.z-b.d/2;if(z1-z0<60||!svobodno(city.filter(c=>c!==a&&c!==b),(a.x+b.x)/2,(z0+z1)/2,10))continue;
  if(out.some(p=>Math.hypot(p.ax-a.x,p.az-z0)<500))continue;
  const y0=240+((out.length*53)%120);out.push({ax:(a.x+b.x)/2,az:z0,bx:(a.x+b.x)/2,bz:z1,y0,y1:y0+PAUTINA.vys})}
 return out}
// пересёк ли отрезок пути (p0→p1) сеть: по плоскости x=ax между az..bz и по высоте
export function vPautine(w,p0,p1){const s0=p0[0]-w.ax,s1=p1[0]-w.ax;if(s0===0&&s1===0||s0*s1>0)return false;const k=s0/(s0-s1),z=p0[2]+(p1[2]-p0[2])*k,y=p0[1]+(p1[1]-p0[1])*k;
 return z>=w.az&&z<=w.bz&&y>=w.y0&&y<=w.y1}
// поток закрывает обзор: отрезок a→b проходит сквозь столб ниже его верха
export function skvozPotok(pt,a,b){const dx=b[0]-a[0],dz=b[2]-a[2],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((pt.x-a[0])*dx+(pt.z-a[2])*dz)/L)),x=a[0]+dx*t,z=a[2]+dz*t,y=a[1]+(b[1]-a[1])*t;
 return Math.hypot(x-pt.x,z-pt.z)<pt.r&&y<pt.top}
// где камень сейчас (линейно от p0 к p1 за время предупреждения)
export function kamenSeychas(m,t){const k=Math.max(0,Math.min(1,1-(m.tUdar-t)/METEOR.preduprezhdenie));return[0,1,2].map(i=>m.p0[i]+(m.p1[i]-m.p0[i])*k)}
