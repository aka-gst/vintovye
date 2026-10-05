(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.BiplanesFlightModel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const frame=(p,k,def=1)=>Number.isFinite(p?.airframe?.[k])?p.airframe[k]:def;
function stepManual(p,manual,mode){
  const turn=clamp(Number(manual.turn)||0,-1,1),climb=clamp(Number(manual.climb)||0,-1,1),speedMul=frame(p,'speed',1),turnMul=frame(p,'turn',1),base=p.g.speed*speedMul;
  if(mode==='arena3d'){
    const throttle=manual.boost?1.30:.96,pitchDrag=1-Math.min(.13,Math.abs(p.pitch||0)*.12),bankDrag=1-Math.min(.10,Math.abs(p.roll||0)*.08),targetSpeed=base*throttle*pitchDrag*bankDrag;
    p.airSpeed+=(targetSpeed-p.airSpeed)*.024;
    const rollTarget=-turn*.66*turnMul;p.roll+=(rollTarget-p.roll)*(.032*turnMul);p.roll=clamp(p.roll,-.72,.72);
    const turnAuthority=clamp((p.airSpeed/base),.55,1.18),yawFromBank=(-p.roll)*.00175*turnAuthority*turnMul;
    p.turnVel=p.turnVel*.975+yawFromBank;p.turnVel=clamp(p.turnVel,-.0125*turnMul,.0125*turnMul);p.a+=p.turnVel;
    const climbTarget=climb*.0020*clamp(speedMul,.75,1.25);p.climbVel+=(climbTarget-p.climbVel)*.052;p.climbVel=clamp(p.climbVel,-.00235,.00235);p.z=clamp(p.z+p.climbVel,.24,.92);if(p.z<.285&&p.climbVel<.0008)p.climbVel+=(.0008-p.climbVel)*.32;
    const pitchTarget=climb*.29;p.pitch+=(pitchTarget-p.pitch)*.030;p.pitch=clamp(p.pitch,-.38,.38);
  }else{
    const dive=Math.sin(p.a),targetSpeed=base*(manual.boost?1.24:.93)+dive*.38;p.airSpeed+=(targetSpeed-p.airSpeed)*.034;
    const authority=clamp(p.airSpeed/base,.56,1.24),turnTarget=turn*.0065*authority*turnMul;p.turnVel+=(turnTarget-p.turnVel)*.085;p.turnVel*=.979;p.turnVel=clamp(p.turnVel,-.0115*turnMul,.0115*turnMul);p.a+=p.turnVel;
    p.roll+=(clamp(-p.turnVel*14,-.68,.68)-p.roll)*.065;p.pitch*=.94;
  }
}
function stepAI(p,decision,mode){
  if(!decision)return;const speedMul=frame(p,'speed',1),turnMul=frame(p,'turn',1),role=p?.airframe?.role||'fighter';
  const diff=Math.atan2(Math.sin(decision.aim-p.a),Math.cos(decision.aim-p.a));
  const turnLimit=p.g.turn*turnMul*clamp(2.35/Math.max(1.5,p.airSpeed||p.g.speed),.62,1.12),desired=clamp(diff,-turnLimit,turnLimit);
  p.turnVel=p.turnVel*.93+desired*.07;p.turnVel=clamp(p.turnVel,-.0145*turnMul,.0145*turnMul);p.a+=p.turnVel;
  const rollCap=role==='helicopter'?.34:.62;p.roll=p.roll*.935+clamp(-p.turnVel*(role==='heavy'?8.5:11.5),-rollCap,rollCap)*.065;p.roll=clamp(p.roll,-rollCap,rollCap);
  if(mode==='arena3d'){
    const targetClimb=clamp(decision.climb||0,-.65,.65)*.0015*clamp(speedMul,.75,1.25);p.climbVel+=(targetClimb-p.climbVel)*.048;p.climbVel=clamp(p.climbVel,-.00205,.00205);p.z=clamp(p.z+p.climbVel,.24,.90);if(p.z<.29){p.climbVel=Math.max(p.climbVel,.00075);p.pitch+=(.16-p.pitch)*.08}
    const pitchTarget=clamp(decision.climb||0,-.65,.65)*(role==='heavy'?.22:.28);p.pitch+=(pitchTarget-p.pitch)*.027;p.pitch=clamp(p.pitch,-.34,.34);
  }
  const dive=mode==='classic'?Math.sin(p.a)*.27:0,energyLoss=1-Math.min(.13,Math.abs(p.roll||0)*.10+Math.abs(p.pitch||0)*.07),target=p.g.speed*speedMul*(decision.speedFactor||1)*energyLoss+dive;
  p.airSpeed+=(target-p.airSpeed)*.028;
}
function aiEnergySpeed(p,tactic=0){const dive=Math.sin(p.a),mult=tactic===2?1.12:tactic===1?.97:1;return p.g.speed*frame(p,'speed',1)*mult+dive*.27}
return{stepManual,stepAI,aiEnergySpeed};
});
