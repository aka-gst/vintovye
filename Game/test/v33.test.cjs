const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..');
global.Image=global.Image||class{};require('../modules/sprite-orientation.js');require('../modules/bullet-hell.js');
const {BulletHell}=globalThis.VintovyeBulletHell;
// Behaviour checks measure what a viewer sees: wing planes drawn on top of each
// other, seconds of empty sky, missions the max wing cannot finish.
function run(mission,{scale=3,skill=90,seed=7919,maxSec=240}={}){
  let x=seed;const rng=()=>((x=(1664525*x+1013904223)>>>0)/4294967296);
  const bh=new BulletHell({width:960,height:600});bh.rng=rng;let res=null;
  bh.start({mission,scale,control:'watch',ourSkill:skill,enemySkill:skill,onFinish:r=>res=r});
  let overlap=0,emptyRun=0,maxEmpty=0,ticks=0;
  while(bh.running&&bh.tick<60*maxSec){bh.step(new Set());ticks++;
    const a=bh.planes.filter(p=>p.alive);let o=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(Math.abs(a[i].x-a[j].x)<30&&Math.abs(a[i].y-a[j].y)<30)o=1;overlap+=o;
    if(bh.wave>0&&!bh.enemies.some(e=>e.alive&&e.y>0)){emptyRun++;maxEmpty=Math.max(maxEmpty,emptyRun)}else emptyRun=0}
  return{bh,res,overlapShare:overlap/ticks,maxEmptySec:maxEmpty/60,sec:bh.tick/60};
}

test('v33 Bullet Hell wing never collapses into one sprite',()=>{
  for(const scale of [3,6,10]){const r=run(5,{scale,maxSec:40});assert.ok(r.overlapShare<0.02,`scale ${scale}: wing overlapped ${(r.overlapShare*100).toFixed(1)}% of ticks`)}
});

test('v33 Bullet Hell has no long empty sky between waves',()=>{
  for(const m of [1,2,3]){const r=run(m);assert.ok(r.maxEmptySec<3.5,`M${m}: ${r.maxEmptySec.toFixed(1)}s of empty sky`)}
});

test('v33 Bullet Hell early missions are won by the max wing within about a minute',()=>{
  for(const m of [1,2,3,4,5]){for(const seed of [11,7919]){const r=run(m,{seed});assert.equal(r.res?.winner,0,`M${m} seed ${seed} not won`);assert.ok(r.sec<75,`M${m} took ${r.sec.toFixed(0)}s`)}}
});

test('v33 2D canvas keeps stage aspect instead of CSS stretching',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(app,/function fitArenaCanvas\(\)/);assert.match(app,/addEventListener\('resize',fitArenaCanvas\)/);
});
