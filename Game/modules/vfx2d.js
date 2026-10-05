(function(root){'use strict';
const A=root.BiplanesAssets,Anim=root.BiplanesAnimation;
const rand=(a,b)=>a+Math.random()*(b-a);
class Vfx2DManager{
 constructor(){this.fx=[];this.state=null;this.cursor=0;this.tick=-1;this.shake=0;this.assets=A.preload();this.smoke=A.CAT.vfx.smoke.frames.map(A.image);this.flash=A.CAT.vfx.flash.frames.map(A.image);this.explosion=A.image(A.CAT.vfx.explosion.src)}
 reset(state=null){this.fx=[];this.state=state;this.cursor=0;this.tick=-1;this.shake=0}
 spawn(type,x,y,opt={}){if(type==='comic')this.fx=this.fx.filter(f=>f.type!=='comic');if(type==='explosion')this.shake=Math.max(this.shake,opt.size>130?11:7);else if(type==='hit')this.shake=Math.max(this.shake,2.5);this.fx.push({type,x,y,age:0,life:opt.life||30,size:opt.size||48,rotation:opt.rotation||0,vx:opt.vx||0,vy:opt.vy||0,alpha:opt.alpha??1,team:opt.team??-1,text:opt.text||''})}
 sync(state){if(!state)return;if(this.state!==state)this.reset(state);for(;this.cursor<(state.events?.length||0);this.cursor++){const e=state.events[this.cursor],p=state.planes?.find(q=>q.id===e.plane),x=e.x??p?.x??0,y=e.y??p?.y??0;
   if(e.type==='fire'){const a=e.a??p?.a??0;this.spawn('muzzle',x+Math.cos(a)*34,y+Math.sin(a)*34,{life:10,size:e.weapon==='heavy'?44:30,rotation:a,team:e.team})}
   else if(e.type==='hit')this.spawn('hit',x,y,{life:13,size:38,team:e.team});
   else if(e.type==='bombArmed'){this.spawn('shockwave',x,y,{life:60,size:54,alpha:.42,text:'FUSE'})}else if(e.type==='blast'){const big=(e.radius||0)>=150;this.spawn('explosion',x,y,{life:big?66:48,size:big?210:132,rotation:rand(-.2,.2)});this.spawn('shockwave',x,y,{life:big?55:38,size:big?245:155,alpha:.78});this.spawn('comic',x+rand(-18,18),y+rand(-18,14),{life:32,size:big?42:34,rotation:rand(-.15,.15),text:'БОМБА!'})}else if(e.type==='bombKnockback'){for(let i=0;i<5;i++)this.spawn('spark',x,y,{life:20,size:rand(7,15),vx:rand(-3,3),vy:rand(-3,3),team:e.team})}
   else if(e.type==='down'||e.type==='crash'){this.spawn('explosion',x,y,{life:58,size:118,rotation:rand(-.3,.3)});this.spawn('comic',x+rand(-28,28),y+rand(-24,18),{life:32,size:36,rotation:rand(-.20,.20),text:['БУМ!','БАБАХ!','POW!'][Math.floor(rand(0,3))]});for(let i=0;i<5;i++)this.spawn('debris',x,y,{life:40+Math.random()*28,size:rand(4,10),vx:rand(-3.2,3.2),vy:rand(-3.2,3.2),rotation:rand(0,6.2),team:e.team})}
   else if(e.type==='collision'){const a=state.planes?.find(q=>q.id===e.a),b=state.planes?.find(q=>q.id===e.b),cx=e.x??((a?.x||0)+(b?.x||0))/2,cy=e.y??((a?.y||0)+(b?.y||0))/2;this.spawn('explosion',cx,cy,{life:70,size:158});this.spawn('comic',cx+rand(-22,22),cy+rand(-20,20),{life:38,size:46,rotation:rand(-.18,.18),text:['КРАШ!','БДЫЩ!','БАБАХ!'][Math.floor(rand(0,3))]});for(let i=0;i<10;i++)this.spawn('debris',cx,cy,{life:55+Math.random()*35,size:rand(4,12),vx:rand(-4.5,4.5),vy:rand(-4.5,4.5),rotation:rand(0,6.2)})}
   else if(e.type==='pickup'){for(let i=0;i<8;i++)this.spawn('spark',x,y,{life:22,size:rand(8,18),vx:rand(-2.5,2.5),vy:rand(-2.5,2.5),team:e.team});if(e.weapon==='repair'&&(e.heal||0)>0)this.spawn('comic',x,y-28,{life:30,size:25,rotation:0,text:`+${e.heal} HP`})}
   else if(e.type==='weatherStrike'){this.spawn('hit',x,y,{life:18,size:58,team:e.team});this.spawn('comic',x,y-30,{life:24,size:24,rotation:0,text:'⚡'})}
 }
 if(state.ticks!==this.tick){this.tick=state.ticks;for(const p of state.planes||[]){if(!p.alive)continue;const ratio=p.hp/Math.max(1,p.maxHp),damaged=ratio<.72,back=25;if(damaged&&state.ticks%6===p.id%6){const severe=ratio<.38;this.spawn('smoke',p.x-Math.cos(p.a)*back,p.y-Math.sin(p.a)*back,{life:severe?46:34,size:severe?38:28,vx:-Math.cos(p.a)*(p.airSpeed||2)*.18,vy:-Math.sin(p.a)*(p.airSpeed||2)*.18,alpha:severe?.72:.48,team:p.team})}else if(!damaged&&state.ticks%16===p.id%16){this.spawn('smoke',p.x-Math.cos(p.a)*back,p.y-Math.sin(p.a)*back,{life:22,size:13,vx:-Math.cos(p.a)*(p.airSpeed||2)*.10,vy:-Math.sin(p.a)*(p.airSpeed||2)*.10,alpha:.10,team:p.team})}}}
 }
 draw(ctx,state){this.sync(state);for(const f of this.fx){const t=f.age/Math.max(1,f.life),fade=Math.max(0,1-t);f.x+=f.vx;f.y+=f.vy;f.vx*=.985;f.vy*=.985;ctx.save();ctx.globalAlpha=fade*f.alpha;
   if(f.type==='explosion'){Anim.drawSheet(ctx,this.explosion,A.CAT.vfx.explosion,f.age,{x:f.x,y:f.y,size:f.size*(.72+t*.55),rotation:f.rotation,alpha:fade})}
   else if(f.type==='muzzle'||f.type==='hit'){Anim.drawSequence(ctx,this.flash,f.age,{fps:30,x:f.x,y:f.y,w:f.size,h:f.size,rotation:f.rotation,alpha:fade})}
   else if(f.type==='smoke'){const idx=Math.min(this.smoke.length-1,Math.floor(t*this.smoke.length)),im=this.smoke[idx];if(im?.complete){ctx.translate(f.x,f.y);ctx.rotate(f.rotation+t*.8);ctx.drawImage(im,-f.size/2,-f.size/2,f.size,f.size)}}
   else if(f.type==='shockwave'){ctx.translate(f.x,f.y);ctx.strokeStyle='#ffe986';ctx.lineWidth=Math.max(2,5*fade);ctx.shadowColor='#ffbc4a';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(0,0,f.size*(.10+t*.90),0,Math.PI*2);ctx.stroke()}
   else if(f.type==='debris'){ctx.translate(f.x,f.y);ctx.rotate(f.rotation+f.age*.12);ctx.fillStyle=f.team===0?'#70ef98':'#ff766f';ctx.fillRect(-f.size*.55,-f.size*.18,f.size,f.size*.36)}
   else if(f.type==='spark'){ctx.translate(f.x,f.y);ctx.fillStyle=f.team===0?'#79ffa0':'#ff9b72';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(0,0,f.size*(.15+.28*fade),0,Math.PI*2);ctx.fill()}else if(f.type==='comic'){ctx.translate(f.x,f.y);ctx.rotate(f.rotation);const pop=.72+Math.sin(Math.min(1,t)*Math.PI)*.42;ctx.scale(pop,pop);ctx.font=`950 ${Math.round(f.size)}px system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=Math.max(3,f.size*.10);ctx.strokeStyle='#101010';ctx.fillStyle='#ffe45c';ctx.strokeText(f.text,0,0);ctx.fillText(f.text,0,0)}
   ctx.restore();f.age++}
 this.fx=this.fx.filter(f=>f.age<f.life);this.shake*=.86
 }
 shakeOffset(){const t=performance.now()*.041,a=this.shake;return{x:Math.sin(t*1.7)*a,y:Math.cos(t*1.23)*a*.72}}
}
root.BiplanesVfx2D={Vfx2DManager};
})(globalThis);
