const C=require('../core.js');
function formation(count,W,H){
  const left=[],right=[];
  for(let i=0;i<count;i++){
    const lane=(i+.5)/count,baseY=.10*H+lane*.80*H,jitter=((i%3)-1)*42,z=.18+(i%6)*.12;
    left.push({x:W*(.10+.08*(i%4)),y:baseY+jitter,a:.05*((i%2)?1:-1),z,team:0,callsign:`GREEN-${i+1}`});
    right.push({x:W*(.90-.08*(i%4)),y:H-baseY-jitter,a:Math.PI+.05*((i%2)?1:-1),z:.82-(i%6)*.12,team:1,callsign:`RED-${i+1}`});
  }
  return left.concat(right);
}
const matches=18,rows=[];
for(let m=0;m<matches;m++){
  const count=3,W=1200+count*250,H=720+count*115;
  const state=C.makeState(Array(count*2).fill(C.BASELINE),`v26-release:${m}`,formation(count,W,H),{worldW:W,worldH:H});
  state.mode='watch'; state.maxPickups=6;
  while(state.ticks<3600&&C.teamsAlive(state)>1) C.stepState(state);
  const out=C.teamOutcome(state,0,1);
  rows.push({
    match:m+1,seconds:+(state.ticks/60).toFixed(2),
    collisions:state.events.filter(e=>e.type==='collision').length,
    shotDowns:state.events.filter(e=>e.type==='down'&&e.reason==='shot').length,
    hits:state.events.filter(e=>e.type==='hit').length,
    shots:state.events.filter(e=>e.type==='fire').length,
    alive:`${out.a.alive}:${out.b.alive}`,hp:`${out.a.hp}:${out.b.hp}`
  });
}
const avg=k=>rows.reduce((n,r)=>n+r[k],0)/rows.length;
const summary={
  build:'v26',matches,teamSize:'3v3',targetSeconds:60,
  averageSeconds:+avg('seconds').toFixed(2),minimumSeconds:Math.min(...rows.map(r=>r.seconds)),maximumSeconds:Math.max(...rows.map(r=>r.seconds)),
  averageCollisions:+avg('collisions').toFixed(3),averageShotDowns:+avg('shotDowns').toFixed(3),averageHits:+avg('hits').toFixed(3),averageShots:+avg('shots').toFixed(3),
  collisionMatches:rows.filter(r=>r.collisions>0).length,shotKillMatches:rows.filter(r=>r.shotDowns>0).length
};
console.log('Biplanes v26 release benchmark');
console.log(JSON.stringify(summary,null,2));
console.log('\nPer match');
for(const r of rows) console.log(`${String(r.match).padStart(2,'0')}  ${r.seconds.toFixed(2)}s  coll=${r.collisions} shotDown=${r.shotDowns} hits=${r.hits} shots=${r.shots} alive=${r.alive} hp=${r.hp}`);
