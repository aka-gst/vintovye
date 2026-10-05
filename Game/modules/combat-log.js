(function(root){'use strict';
class CombatLog{
 constructor(el,{labelPlane,weaponName,max=36}={}){this.el=el;this.labelPlane=labelPlane||((id)=>`#${id}`);this.weaponName=weaponName||((x)=>x);this.max=max;this.lines=[];this.cursor=0;this.state=null}
 reset(state=null){this.state=state;this.cursor=0;this.lines=[];this.render('Новый бой начался.','muted')}
 add(text,tone=''){const t=(performance.now()/1000).toFixed(1);this.lines.unshift({text:`${t}с · ${text}`,tone});this.lines=this.lines.slice(0,this.max);this.render()}
 render(seedText=null,seedTone=''){if(seedText&&!this.lines.length)this.lines=[{text:seedText,tone:seedTone}];if(this.el)this.el.innerHTML=this.lines.map(x=>`<div class="log-line ${x.tone||''}">${x.text}</div>`).join('')}
 process(state){if(!state)return[];if(this.state!==state){this.state=state;this.cursor=0}const emitted=[];for(;this.cursor<(state.events?.length||0);this.cursor++){const e=state.events[this.cursor],name=this.labelPlane(e.plane),by=e.by==null?'':this.labelPlane(e.by);let row=null;
   if(e.type==='fire'&&e.weapon!=='normal')row=[`${name} открыл огонь: ${this.weaponName(e.weapon)}`,''];
   else if(e.type==='pickup')row=[e.weapon==='repair'?`${name} взял +HP${e.heal?` (+${e.heal})`:''}`:`${name} взял ${this.weaponName(e.weapon)}`,'warn'];
   else if(e.type==='maneuver')row=[`${name} · манёвр: ${e.maneuver}`,'muted'];
   else if(e.type==='healDecision')row=[`${name} · низкий HP → цель: ремонт`,'muted'];
   else if(e.type==='hit')row=[`${name} получил −${e.damage} HP${by?` от ${by}`:''}`,e.team===0?'bad':'good'];
   else if(e.type==='down')row=[`💥 ${name} сбит${by?` · ${by}`:''}`,e.team===0?'bad':'good'];
   else if(e.type==='crash')row=[`💥 ${name} разбился о землю`,'bad'];
   else if(e.type==='collision')row=[`💥 СТОЛКНОВЕНИЕ: ${this.labelPlane(e.a)} × ${this.labelPlane(e.b)} — оба уничтожены`,'bad'];
   if(row){this.add(...row);emitted.push({event:e,row})}
 }return emitted}
}
root.BiplanesCombatLog={CombatLog};
})(globalThis);
