(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function wrappedDelta(from,to,size){let d=to-from;if(Math.abs(d)>size/2)d-=Math.sign(d)*size;return d}
function nearestPeriodic(value,reference,size){if(!Number.isFinite(size)||size<=0)return value;return value+Math.round((reference-value)/size)*size}
class FollowCamera2D{
  constructor(){this.x=0;this.y=0;this.vx=0;this.vy=0;this.ready=false;this.targetX=0;this.targetY=0}
  reset(x=0,y=0){this.x=x;this.y=y;this.vx=this.vy=0;this.targetX=x;this.targetY=y;this.ready=false}
  focus(state,mode,viewportW,viewportH,worldW,worldH,override=null){
    if(override&&Number.isFinite(override.x)&&Number.isFinite(override.y))return{x:override.x,y:override.y};
    const live=state?.planes?.filter(p=>p.alive)||[];if(!live.length)return{x:worldW/2,y:worldH/2};
    if(mode==='classic'){
      const me=state.planes[0]?.alive?state.planes[0]:(live.find(p=>p.team===0)||live[0]);
      const enemy=live.filter(p=>p.team!==me.team).sort((a,b)=>Math.abs(wrappedDelta(me.x,a.x,worldW))-Math.abs(wrappedDelta(me.x,b.x,worldW)))[0];
      const look=Math.cos(me.a)*viewportW*.20;if(enemy){const dx=wrappedDelta(me.x,enemy.x,worldW);return{x:me.x+dx*.16+look,y:me.y*.82+enemy.y*.18}}return{x:me.x+look,y:me.y}
    }
    let sx=0,sy=0,n=0;for(const p of live){sx+=p.x;sy+=p.y;n++}return{x:sx/n,y:sy/n}
  }
  update(state,mode,viewportW,viewportH,worldW,worldH,override=null){
    if(!state)return this;const raw=this.focus(state,mode,viewportW,viewportH,worldW,worldH,override),wrapX=mode==='duel'||mode==='classic',wrapY=mode==='duel';
    const refX=this.ready?this.x+viewportW*.5:raw.x,refY=this.ready?this.y+viewportH*.5:raw.y;
    const fx=wrapX?nearestPeriodic(raw.x,refX,worldW):raw.x,fy=wrapY?nearestPeriodic(raw.y,refY,worldH):raw.y;
    let tx=fx-viewportW*.5,ty=fy-viewportH*(mode==='classic'?.43:.5);
    if(!wrapX)tx=clamp(tx,0,Math.max(0,worldW-viewportW));if(!wrapY)ty=clamp(ty,0,Math.max(0,worldH-viewportH));this.targetX=tx;this.targetY=ty;
    if(!this.ready){this.x=tx;this.y=ty;this.ready=true;return this}
    const stiffness=mode==='classic'?.0080:.0068,damping=mode==='classic'?.85:.87;this.vx=(this.vx+(tx-this.x)*stiffness)*damping;this.vy=(this.vy+(ty-this.y)*stiffness)*damping;
    const maxX=mode==='classic'?24:21,maxY=mode==='classic'?18:18;this.vx=clamp(this.vx,-maxX,maxX);this.vy=clamp(this.vy,-maxY,maxY);this.x+=this.vx;this.y+=this.vy;
    if(!wrapX)this.x=clamp(this.x,0,Math.max(0,worldW-viewportW));if(!wrapY)this.y=clamp(this.y,0,Math.max(0,worldH-viewportH));return this
  }
  apply(ctx){ctx.translate(-this.x,-this.y)}
}
root.BiplanesCamera2D={FollowCamera2D,wrappedDelta,nearestPeriodic};
})(globalThis);
