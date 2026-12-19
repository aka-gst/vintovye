// Ракета «как в Ace Combat 7»: держишь F (или кнопку РАКЕТА) — круг поиска у прицела, рамка цели сжимается, писк учащается;
// захват — рамка красная, ровный тон, «ОТПУСТИ»; отпустил — ракета ушла. Без захвата отпустил — подсказка, ракета цела (client.mjs).
// Сергей 18.12: «непонятно как пускать ракеты» — справка-слайд не учит, учит отклик на удержание.
export function zahvat(view,dannye){const SIM=globalThis.VintovyeAir3D;const r0=view.render.bind(view);let sled=0,ton=null;
 const pisk=(ctx,f,dl)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dl);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dl+.02)};
 const tonStop=()=>{if(ton){try{ton.o.stop()}catch{}ton=null}};
 view.render=function(m,opts){r0(m,opts);const me=m.player,d=dannye(),c=view.hctx,W=view.w,H=view.h,ctx=d.audio;
  if(!d.derzhu||!me?.alive||opts?.zritel){tonStop();return}
  const txt=(t,x,y,col,f='900 15px system-ui')=>{c.font=f;c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(0,20,10,.6)';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
  const sr=view._selRect,ty=sr?sr[1]-10:H*.5-60,tx=sr?sr[0]+sr[2]/2:W/2;
  if(me.locked){txt(d.touch?'ЗАХВАТ — ОТПУСТИ РАКЕТУ':'ЗАХВАТ — ОТПУСТИ F',tx,ty,'#ff4b3e');
   if(ctx&&!ton){const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=1320;g.gain.value=.035;o.connect(g).connect(ctx.destination);o.start();ton={o}}return}
  tonStop();const k=Math.min(1,(me.lockT||0)/SIM.P.lockTime);
  if(k>0){txt('ЗАХВАТ…',tx,ty,'#ffd25a','900 13px system-ui')}
  else{const cel=me.targetId!=null?m.planes[me.targetId]:null,dal=cel?.alive?Math.hypot(cel.p[0]-me.p[0],cel.p[1]-me.p[1],cel.p[2]-me.p[2]):0;
   /* цель дальше дальности захвата — круг не поможет: догнать (приёмка 19.12: новичок держал F 59 с при цели в 4,8 км) */
   if(dal>SIM.P.lockRange){txt(d.touch?`ДАЛЕКО (${(dal/1000).toFixed(1)} км) — ДЕРЖИ ФОРСАЖ`:`ДАЛЕКО (${(dal/1000).toFixed(1)} км) — SHIFT, ФОРСАЖ`,W/2,H/2-70,'#ffd25a','900 14px system-ui')}else{
   /* цели в конусе нет: круг, куда вести цель (конус захвата в пикселях экрана, не больше трети экрана) */const R=Math.min(Math.min(W,H)*.3,(H/2)/Math.tan((view.camera.fov||60)*Math.PI/360)*Math.tan(SIM.P.lockCone));
   c.save();c.strokeStyle='rgba(255,210,90,.7)';c.lineWidth=2;c.setLineDash([8,8]);c.beginPath();c.arc(W/2,H/2,R,0,Math.PI*2);c.stroke();c.restore();txt('ВЕДИ ЦЕЛЬ В КРУГ',W/2,H/2-R+20,'#ffd25a','900 13px system-ui')}}
  sled-=opts?.dt||1/60;if(ctx&&sled<=0){pisk(ctx,k>0?880:660,.05);sled=k>0?.32-.24*k:.5}};
 return{stop:tonStop}}
