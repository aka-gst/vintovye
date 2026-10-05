(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.VintovyeSpriteMeta=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
// Orientation was verified asset-by-asset against the original PNGs. Most top-view
// art is authored nose-up, but plane-8 and plane-11 are authored nose-down. Two
// helicopter images (9/12) are frontal/promotional views, so they stay available
// for portraits but are not used as moving top-view sprites or Bullet Hell enemies.
const top=[
 {file:'plane-1.png',heading:0,usableTop:true},{file:'plane-2.png',heading:0,usableTop:true},
 {file:'plane-3.png',heading:0,usableTop:true},{file:'plane-4.png',heading:0,usableTop:true},
 {file:'plane-5.png',heading:0,usableTop:true},{file:'plane-6.png',heading:0,usableTop:true},
 {file:'plane-7.png',heading:0,usableTop:true},{file:'plane-8.png',heading:Math.PI,usableTop:true},
 {file:'plane-9.png',heading:0,usableTop:false,view:'front-helicopter'},
 {file:'plane-10.png',heading:0,usableTop:true},{file:'plane-11.png',heading:Math.PI,usableTop:true},
 {file:'plane-12.png',heading:0,usableTop:false,view:'front-helicopter'}
];
// Every side-view source is drawn nose-right. Direction changes are done by
// mirroring on X only; we never rotate a whole side sprite by 180 degrees.
const side=Array.from({length:14},(_,i)=>({file:`plane-side-${i+1}.png`,faces:'right',heading:0,usableSide:true,helicopter:[9,11].includes(i)}));
const topPool=top.map((m,i)=>m.usableTop?i:-1).filter(i=>i>=0);
return{top,side,topPool,bulletHellPool:topPool.slice(),metaTop:i=>top[(i%top.length+top.length)%top.length],metaSide:i=>side[(i%side.length+side.length)%side.length]};
});
