(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.BiplanesAIController=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function wrappedDelta(from,to,size){let d=to-from;if(Math.abs(d)>size/2)d-=Math.sign(d)*size;return d}
function vecAngle(x,y){return Math.atan2(y,x)}

function choose({state,p,target,bonus,weapons,width,height}){
  if(!target)return null;

  if(--p.tacticTicks<=0){
    p.tactic=Math.floor(state.rng()*7);
    p.tacticTicks=260+Math.floor(state.rng()*300);
    p.attackSide=state.rng()<.5?-1:1;
  }

  const q=target.q;
  const planar=Math.hypot(target.dx,target.dy),hpRatio=Number.isFinite(p.hp)?p.hp/Math.max(1,p.maxHp||14):1,role=p.airframe?.role||'fighter';
  let maneuver='заход на хвост',goal='enemy';
  const w=weapons[p.weapon]||weapons.normal;
  const lead=clamp(planar/(w.speed||9.5)*.90,8,88);
  let px=q.x+Math.cos(q.a)*(q.airSpeed||q.g.speed)*lead;
  let py=q.y+Math.sin(q.a)*(q.airSpeed||q.g.speed)*lead;
  if(state.mode==='watch'){px=(px+width)%width;py=(py+height)%height}

  let dx=(state.mode==='watch'||state.mode==='classic')?wrappedDelta(p.x,px,width):px-p.x;
  let dy=state.mode==='watch'?wrappedDelta(p.y,py,height):py-p.y;
  const fireAim=vecAngle(dx,dy);
  const initialDirect=Math.abs(angleDiff(fireAim,p.a));
  const attackWindow=planar>105&&planar<760&&initialDirect<.48;

  let aim=fireAim;
  let goalZ=target.dz||0;
  let speedFactor=1.0;
  const side=p.attackSide||1;
  const phase=(state.ticks+p.id*97)%720;

  if(planar>520){
    const lane=Math.min(300,100+planar*.20);
    aim=vecAngle(dx-Math.sin(fireAim)*lane*side,dy+Math.cos(fireAim)*lane*side);
    speedFactor=1.09; maneuver='фланговый заход';
  }else if(planar>300){
    const weave=Math.sin((state.ticks+p.id*53)*.009)*(.025+.045*(1-p.g.team));
    aim=fireAim+weave;
    speedFactor=1.03; maneuver='high yo-yo';
  }else if(planar>175){
    const weave=Math.sin((state.ticks+p.id*53)*.013)*(.035+.055*(1-p.g.team));
    aim=fireAim+weave;
    speedFactor=1.02; maneuver='low yo-yo';
  }else{
    if(initialDirect<.62&&planar>88){aim=fireAim;speedFactor=.98;maneuver='заход на хвост'}
    else{aim=vecAngle(-target.dx,-target.dy)+side*(.52+.18*Math.sin(phase*.02));speedFactor=1.12;maneuver='break turn'}
  }

  // Airframe personality: helicopters circle and re-acquire, heavy aircraft make
  // wider committed passes, while light/interceptor types reposition aggressively.
  const headingGap=Math.abs(angleDiff(q.a,p.a));
  if(role==='helicopter'&&planar>135&&planar<520&&hpRatio>.34){
    const orbit=side*(planar<230?.42:.28);aim=fireAim+orbit;speedFactor=.72;maneuver='боевой круг вертолёта';goalZ=clamp((q.z??.5)-(p.z??.5),-.18,.18);
  }else if(role==='heavy'&&planar>190&&planar<620){
    aim=fireAim+Math.sin((state.ticks+p.id*41)*.006)*.025;speedFactor=.96;maneuver='тяжёлый боевой заход';
  }else if((role==='light'||role==='interceptor')&&planar>260&&planar<620&&initialDirect>.34){
    aim=fireAim+side*(role==='interceptor'?.13:.18);speedFactor=1.10;maneuver='энергичный перезаход';
  }
  // If two opponents have been flying almost parallel without a firing solution,
  // force a cross/reposition instead of an endless side-by-side procession.
  if(planar<420&&headingGap<.24&&initialDirect>.42&&hpRatio>.34){aim=fireAim-side*.46;speedFactor=Math.max(speedFactor,1.13);maneuver='перестроение для атаки'}
  const silentTicks=Number.isFinite(p.lastFireTick)?state.ticks-p.lastFireTick:state.ticks;
  const staleCircle=planar<520&&(initialDirect>.55||headingGap<.22);
  p.deadlockTicks=staleCircle?(p.deadlockTicks||0)+1:Math.max(0,(p.deadlockTicks||0)-3);
  if((p.deadlockTicks>155||silentTicks>310)&&planar<620&&hpRatio>.24){
    const breakSide=((p.id+q.id)%2?1:-1)*(p.team===0?1:-1);
    aim=fireAim+breakSide*(.88+.12*Math.sin((state.ticks+p.id*31)*.021));
    speedFactor=Math.max(speedFactor,1.20);maneuver='РАЗРЫВ КРУГА · НОВЫЙ ЗАХОД';
    p.deadlockTicks=0;p.tacticTicks=Math.min(p.tacticTicks,75);
  }

  if(!attackWindow&&p.tactic===1&&planar>330&&role!=='heavy'&&role!=='helicopter'){aim+=side*.15;maneuver='barrel roll'}
  else if(!attackWindow&&p.tactic===2&&planar<310&&role!=='heavy'){aim+=side*.24;speedFactor=1.09;maneuver='scissors'}
  else if(!attackWindow&&p.tactic===3){aim+=Math.sin((state.ticks+p.id*101)*.007)*.15;maneuver='high-G turn'}
  else if(!attackWindow&&p.tactic===4){goalZ=clamp((q.z??.5)-(p.z??.5)+side*.08,-.34,.34);maneuver=side>0?'Immelmann':'split-S'}
  else if(p.tactic===5&&bonus){
    const chance=clamp(p.g.bonus,.02,.95);
    if((bonus.u?.kind==='repair'&&hpRatio<.72)||state.rng()<.018+chance*.025){
      aim=vecAngle(bonus.dx,bonus.dy);
      goalZ=bonus.dz||0;
      speedFactor=1.06; goal=bonus.u?.kind==='repair'?'repair':'bonus'; maneuver=goal==='repair'?'выход к ремонту':'заход на бонус';
    }
  }

  if(planar>430){
    const teammates=state.planes.filter(o=>o.team===p.team);
    const teamIndex=Math.max(0,teammates.findIndex(o=>o.id===p.id));
    const teamCount=Math.max(1,teammates.length);
    const sectorY=(teamIndex+.5)/teamCount*height;
    let sy=sectorY-p.y;
    if(state.mode==='watch')sy=wrappedDelta(p.y,sectorY,height);
    const sectorX=(p.team===0?.28:.72)*width;
    let sx=sectorX-p.x;
    if(state.mode==='watch'||state.mode==='classic')sx=wrappedDelta(p.x,sectorX,width);
    const patrol=vecAngle(sx,sy);
    const blend=.12+.18*(1-p.g.team);
    const vx=Math.cos(aim)*(1-blend)+Math.cos(patrol)*blend;
    const vy=Math.sin(aim)*(1-blend)+Math.sin(patrol)*blend;
    aim=vecAngle(vx,vy);
  }

  // Low HP aircraft stops trading hits and creates separation; repair pickups
  // become a tactical goal instead of a random detour.
  if(hpRatio<.34){
    if(bonus?.u?.kind==='repair'){
      aim=vecAngle(bonus.dx,bonus.dy);goalZ=bonus.dz||0;speedFactor=1.10;goal='repair';maneuver='отрыв к ремонту';
    }else{
      aim=vecAngle(-target.dx,-target.dy)+side*.78;speedFactor=1.18;maneuver='defensive spiral';
    }
  }

  // Predictive collision avoidance. Aircraft start separating before they are
  // visually on top of one another, including head-on closing pairs.
  let ax=0,ay=0,near=0,emergency=0;
  const pvx=Math.cos(p.a)*(p.airSpeed||p.g.speed),pvy=Math.sin(p.a)*(p.airSpeed||p.g.speed);
  for(const other of state.planes){
    if(!other.alive||other===p)continue;
    let sx=other.x-p.x,sy=other.y-p.y;
    if(state.mode==='watch'||state.mode==='classic')sx=wrappedDelta(p.x,other.x,width);
    if(state.mode==='watch')sy=wrappedDelta(p.y,other.y,height);
    const d=Math.hypot(sx,sy);
    const ovx=Math.cos(other.a)*(other.airSpeed||other.g.speed),ovy=Math.sin(other.a)*(other.airSpeed||other.g.speed);
    const rvx=ovx-pvx,rvy=ovy-pvy,rv2=rvx*rvx+rvy*rvy;
    const t=rv2>.02?clamp(-(sx*rvx+sy*rvy)/rv2,0,95):0;
    const cx=sx+rvx*t,cy=sy+rvy*t,closest=Math.hypot(cx,cy);
    const closing=sx*rvx+sy*rvy<0;
    let weight=0;
    if(other.team===p.team&&d<430&&d>0)weight+=Math.pow((430-d)/430,1.22)*1.72;
    else if(other.team!==p.team&&d<118&&d>0)weight+=Math.pow((118-d)/118,1.25)*.82;
    if(closing&&closest<(other.team===p.team?230:165)){const safe=other.team===p.team?230:165;weight+=Math.pow((safe-closest)/safe,1.08)*(1-t/135)*(other.team===p.team?3.1:2.55);emergency=Math.max(emergency,1-closest/safe)}
    if(weight>0){
      const bx=Math.abs(cx)+Math.abs(cy)>1?cx:sx,by=Math.abs(cx)+Math.abs(cy)>1?cy:sy,bd=Math.max(1,Math.hypot(bx,by));
      // Deterministic passing side prevents mirrored opponents choosing the same dodge.
      const pass=((p.id+other.id)%2?1:-1)*(p.team===0?1:-1);
      ax+=(-bx/bd*.72 + -by/bd*.55*pass)*weight;
      ay+=(-by/bd*.72 +  bx/bd*.55*pass)*weight;
      near+=weight;
    }
  }
  if(near>.05){
    const avoid=vecAngle(ax,ay);
    const k=clamp(.32+near*.46+emergency*.28,.32,.97);
    aim=vecAngle(Math.cos(aim)*(1-k)+Math.cos(avoid)*k,Math.sin(aim)*(1-k)+Math.sin(avoid)*k);
    speedFactor=emergency>.28?.86:Math.max(speedFactor,1.04);if(emergency>.28)maneuver='аварийный break';
  }

  if(state.mode==='classic'){
    const ground=state.groundY||height-120;
    if(p.y>ground-190)aim=-Math.PI/2+side*.08;
    else if(p.y<90)aim=Math.PI/2+side*.05;
  }

  if(state.mode==='arena3d'){
    if((p.z??.5)<.24){goalZ=Math.max(goalZ,.22);maneuver='набор безопасной высоты'}
    const m=Math.min(170,width*.08);
    if(p.x<m)aim=0;
    if(p.x>width-m)aim=Math.PI;
    if(p.y<m)aim=Math.PI/2;
    if(p.y>height-m)aim=-Math.PI/2;
    goalZ=clamp(goalZ,-.28,.28);
  }

  const direct=Math.abs(angleDiff(fireAim,p.a));
  const altOK=state.mode!=='arena3d'||Math.abs((q.z??.5)-(p.z??.5))<.11;
  const reaction=clamp(p.g.fire/.70,0,1);
  const roleAim=role==='heavy'?.03:role==='helicopter'?.05:role==='light'?.08:.06;
  const fireCone=.24+reaction*.27+roleAim;
  const minRange=p.weapon==='bomb'?170:82;
  const maxRange=p.weapon==='heavy'?900:840;
  const fire=planar>minRange&&planar<maxRange&&direct<fireCone&&altOK&&emergency<.38&&!(hpRatio<.28&&goal!=='enemy');

  return{aim,fire,climb:clamp(goalZ*1.7,-.65,.65),speedFactor,goal,planar,maneuver,emergency};
}
return{choose};
});
