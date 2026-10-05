const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('app.js'),html=read('index.html'),css=read('style.css'),core=read('core.js'),renderer=read('renderer3d.js'),directorSrc=read('modules/spectator-camera.js'),bh=read('modules/bullet-hell.js'),diag=read('modules/diagnostics.js');
const {SpectatorDirector}=require('../modules/spectator-camera.js');

test('v31 director holds a real hero shot and preempts only for meaningful action',()=>{
  assert.match(directorSrc,/this\.minHold=2800/);
  assert.match(directorSrc,/this\.heroHold=4800/);
  assert.match(directorSrc,/this\.maxQuietHold=6500/);
  const state={ticks:100,planes:[
    {id:0,team:0,alive:true,x:100,y:100,a:0,hp:12,maxHp:12,cool:40,targetId:1,lastFireTick:-999},
    {id:1,team:1,alive:true,x:450,y:100,a:Math.PI,hp:12,maxHp:12,cool:40,targetId:0,lastFireTick:-999}
  ],events:[]};
  const d=new SpectatorDirector();d.reset(state);d.currentId=0;d.lastSwitch=1000;d.holdUntil=4500;
  assert.equal(d.focus(state,3000).id,0,'ordinary scene should stay on the same hero');
  state.planes[1].hp=2;state.events.push({type:'hit',tick:101,plane:1,team:1,by:0,damage:2,hp:2,x:450,y:100,z:.5});
  const f=d.focus(state,3050);assert.equal(f.id,1,'critical HP must interrupt');assert.equal(d.snapshot,null,'ordinary hit should follow live aircraft');assert.match(d.reason,/КРИТИЧЕСКИЙ/);
});

test('v31 terminal event becomes a short cinematic snapshot then follows the killer',()=>{
  const state={ticks:200,planes:[
    {id:0,team:0,alive:true,x:100,y:100,a:0,hp:12,maxHp:12,cool:4,targetId:1,lastFireTick:190},
    {id:1,team:1,alive:false,x:180,y:100,a:Math.PI,hp:0,maxHp:12,cool:40,targetId:0,lastFireTick:150}
  ],events:[{type:'down',tick:200,plane:1,team:1,by:0,x:180,y:100,z:.5}]};
  const d=new SpectatorDirector();d.reset(state);const shot=d.focus(state,5000);assert.ok(shot);assert.ok(d.snapshot);assert.match(d.reason,/СБИТ/);const follow=d.focus(state,6400);assert.equal(follow.id,0);assert.match(d.reason,/ПОСЛЕ АТАКИ/);
});

test('v31 top sprites have explicit per-asset nose orientation instead of class guessing',()=>{
  const meta=fs.readFileSync(path.join(root,'modules/sprite-orientation.js'),'utf8');
  assert.match(app,/SpriteMeta\?\.metaTop/);
  assert.match(app,/meta\.heading/);
  assert.match(meta,/plane-8\.png',heading:Math\.PI/);
  assert.match(meta,/plane-11\.png',heading:Math\.PI/);
  assert.match(meta,/plane-9\.png',heading:0,usableTop:false/);
});

test('v31 Classic never flips the side sprite upside down',()=>{
  assert.match(app,/facing=Math\.cos\(p\.a\)>=0\?1:-1/);
  assert.match(app,/pitch=clampLocal\(basePitch,-\.46,\.46\)/);
  assert.match(app,/ctx\.scale\(\(meta\.faces==='left'\?-1:1\)\*facing,1\)/);
  assert.doesNotMatch(app,/ctx\.rotate\(p\.a\+\(isSide/);
});

test('v31 passive team glow is subtle and image smoothing is high quality',()=>{
  assert.match(app,/imageSmoothingQuality='high'/);
  assert.match(app,/shadowBlur=p\.hitFlash\?16:0/);
  assert.match(app,/rgba\(69,195,119,\.08\)/);
});

test('v31 Classic ground contact recovers instead of killing the aircraft',()=>{
  assert.match(core,/type:'groundRecover'/);
  assert.match(core,/p\.y=state\.groundY-22/);
  assert.match(core,/p\.airSpeed=Math\.max\(\.9,p\.airSpeed\*\.80\)/);
});

test('v31 observer reticle points toward the watched bot target',()=>{
  assert.match(app,/ret\.classList\.add\('bot-aim'\)/);
  assert.match(app,/left=50\+clampLocal\(delta\/1\.15/);
  assert.match(app,/top=44-clampLocal\(alt\/\.34/);
  assert.match(css,/\.hud-reticle\.bot-aim/);
});

test('v31 3D has a denser city and faster projectiles',()=>{
  assert.match(renderer,/for\(let gz=-6;gz<=6;gz\+\+\)for\(let gx=-7;gx<=7;gx\+\+\)/);
  assert.match(renderer,/streetX=\[-\.50,-\.18,\.16,\.49\]/);
  assert.match(renderer,/treeN=\[/);
  assert.match(core,/state\.mode==='arena3d'\?2\.18:1/);
});

test('v31 Bullet Hell begins gentler, dodges bullets and excludes reversed source art',()=>{
  assert.match(bh,/bulletHellPool/);
  assert.match(bh,/this\.nextWave=this\.tick\+760/);
  assert.match(bh,/e\.cool=Math\.max\(48,108/);
  assert.match(bh,/s=1\.85\+missionPressure\*\.70/);
  assert.match(bh,/dodgeX\*120\*dodgeStrength/);
});

test('v31 right panel is mode-first with compact brain state under it',()=>{
  assert.match(html,/class="mode-switch"/);assert.match(html,/class="quick-brain-strip"/);assert.match(html,/class="info-tabs utility-tabs"/);
  assert.match(css,/\.mode-switch\{order:-4!important\}/);
  assert.match(css,/\.quick-brain-strip\{order:-3/);
  assert.match(app,/quickBrainButton/);
});

test('v31 passive observation banner is hidden and top notices use separate slots',()=>{
  assert.match(app,/els\.controlBanner\.hidden=!manual/);
  assert.match(css,/\.control-banner\[hidden\]\{display:none!important\}/);
  assert.match(css,/\.kill-score\{top:54px!important\}/);
  assert.match(css,/\.weapon-toast\{top:88px!important/);
});

test('v31 log save has picker, download fallback and clipboard fallback',()=>{
  assert.match(diag,/showSaveFilePicker/);
  assert.match(diag,/a\.download=name/);
  assert.match(app,/СКАЧИВАНИЕ ЗАБЛОКИРОВАНО · ЛОГ СКОПИРОВАН/);
  assert.match(app,/Vintovye_v32_LOG_/);
});
