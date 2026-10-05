(function(root){'use strict';
class Vfx3DTracker{
 constructor(){this.state=null;this.cursor=0;this.fx=[];this.tick=-1}
 reset(state=null){this.state=state;this.cursor=0;this.fx=[];this.tick=-1}
 spawn(type,pos,opt={}){this.fx.push({type,pos:pos.slice(),age:0,life:opt.life||30,size:opt.size||.3,color:opt.color||[1,.65,.2,1],vel:opt.vel||[0,0,0]})}
 sync(state,world){if(!state)return;if(this.state!==state)this.reset(state);for(;this.cursor<(state.events?.length||0);this.cursor++){const e=state.events[this.cursor],p=state.planes?.find(q=>q.id===e.plane),pos=world({x:e.x??p?.x??0,y:e.y??p?.y??0,z:e.z??p?.z??.5});if(e.type==='fire')this.spawn('flash',pos,{life:8,size:.24,color:[1,.8,.24,1]});else if(e.type==='hit')this.spawn('hit',pos,{life:12,size:.36,color:[1,.35,.15,1]});else if(e.type==='bombArmed')this.spawn('fuse',pos,{life:58,size:.28,color:[1,.82,.25,.62]});else if(e.type==='blast')this.spawn('boom',pos,{life:42,size:(e.radius||0)>150?1.65:.95,color:[1,.50,.08,1]});else if(e.type==='bombKnockback')this.spawn('hit',pos,{life:16,size:.42,color:[1,.75,.20,.72]});else if(e.type==='down'||e.type==='crash')this.spawn('boom',pos,{life:34,size:.8,color:[1,.28,.08,1]});else if(e.type==='collision')this.spawn('boom',pos,{life:42,size:1.15,color:[1,.18,.05,1]});else if(e.type==='pickup'&&e.weapon==='repair')this.spawn('heal',pos,{life:24,size:.42,color:[.18,1,.62,.8]})}
 if(state.ticks!==this.tick){this.tick=state.ticks;for(const p of state.planes||[]){if(!p.alive)continue;if(p.hp/p.maxHp<.55&&state.ticks%5===p.id%5){const w=world(p);this.spawn('smoke',[w[0]-Math.cos(p.a)*.6,w[1],w[2]-Math.sin(p.a)*.6],{life:34,size:.3,color:[.16,.17,.18,.45],vel:[0,.015,0]})}}}
 }
 update(){for(const f of this.fx){f.age++;f.pos[0]+=f.vel[0];f.pos[1]+=f.vel[1];f.pos[2]+=f.vel[2]}this.fx=this.fx.filter(f=>f.age<f.life)}
 each(fn){for(const f of this.fx){const fade=Math.max(0,1-f.age/f.life),grow=f.type==='boom'?.5+f.age/f.life:1;fn(f,fade,grow)}this.update()}
}
root.BiplanesVfx3D={Vfx3DTracker};
})(globalThis);
