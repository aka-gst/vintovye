const C=require('../core.js');
const MAX={turn:.078,fire:.58,speed:2.72,bonus:.46,team:.78};
const AIRFRAMES={
  light:{role:'light',hp:.86,speed:1.13,turn:1.18,damage:.86,fireCool:.78,bulletSpeed:1.03},
  fighter:{role:'fighter',hp:1,speed:1,turn:1,damage:1,fireCool:1,bulletSpeed:1},
  heavy:{role:'heavy',hp:1.30,speed:.82,turn:.72,damage:1.45,fireCool:1.25,bulletSpeed:.92},
  helicopter:{role:'helicopter',hp:1.14,speed:.72,turn:1.30,damage:1.05,fireCool:.88,bulletSpeed:.98},
  interceptor:{role:'interceptor',hp:.93,speed:1.25,turn:.92,damage:.92,fireCool:.82,bulletSpeed:1.12}
};
const roles=['light','heavy','helicopter','interceptor','fighter','heavy'];
function formation(count,W,H){
  const out=[];
  for(let i=0;i<count;i++)out.push({x:W*(.14+.035*(i%2)),y:H*(.22+.27*i),a:.04*(i-1),z:.34+i*.12,team:0,callsign:`GREEN-${i+1}`});
  for(let i=0;i<count;i++)out.push({x:W*(.86-.035*(i%2)),y:H*(.78-.27*i),a:Math.PI+.04*(i-1),z:.66-i*.12,team:1,callsign:`RED-${i+1}`});
  return out;
}
function applyAirframes(state){state.planes.forEach((p,i)=>{const f=AIRFRAMES[roles[i%roles.length]];p.airframe={...f};p.maxHp=Math.max(10,Math.round(C.MAX_HP*f.hp));p.hp=p.maxHp;p.airSpeed=(p.airSpeed||p.g.speed)*f.speed;});}
const matches=18,rows=[];
for(let m=0;m<matches;m++){
  const count=3,W=1950,H=1065;
  const state=C.makeState(Array(count*2).fill(MAX),`v29-release:${m}`,formation(count,W,H),{worldW:W,worldH:H});
  state.mode='watch';state.maxPickups=6;applyAirframes(state);
  while(state.ticks<3900&&C.teamsAlive(state)>1)C.stepState(state);
  const out=C.teamOutcome(state,0,1),shots=state.events.filter(e=>e.type==='fire').length,hits=state.events.filter(e=>e.type==='hit').length;
  rows.push({match:m+1,seconds:+(state.ticks/60).toFixed(2),shots,hits,accuracy:shots?hits/shots:0,collisions:state.events.filter(e=>e.type==='collision').length,separations:state.events.filter(e=>e.type==='separation').length,alive:`${out.a.alive}:${out.b.alive}`,hp:`${out.a.hp}:${out.b.hp}`});
}
const avg=k=>rows.reduce((n,r)=>n+r[k],0)/rows.length;
const shots=rows.reduce((n,r)=>n+r.shots,0),hits=rows.reduce((n,r)=>n+r.hits,0);
const summary={build:'v29',name:'Винтовые',matches,teamSize:'3v3',targetSeconds:65,averageSeconds:+avg('seconds').toFixed(2),minimumSeconds:Math.min(...rows.map(r=>r.seconds)),maximumSeconds:Math.max(...rows.map(r=>r.seconds)),shots,hits,accuracy:+(hits/Math.max(1,shots)).toFixed(4),averageHits:+avg('hits').toFixed(2),averageCollisions:+avg('collisions').toFixed(3),collisionMatches:rows.filter(r=>r.collisions>0).length,averageSeparations:+avg('separations').toFixed(2)};
console.log(JSON.stringify({summary,rows},null,2));
