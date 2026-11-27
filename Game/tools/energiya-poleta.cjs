// Энергия полёта режима 3: что делают пике, горка и рывок со скоростью.
// node tools/energiya-poleta.cjs — печатает км/ч до/после, высоту; без графики.
const S=require('../modules/air3d-sim.js');const {Air3D,qLook,qrot,FWD,P}=S;
// подбор: ENERGIYA='{"thrust":{...},"wing":{...}}' перекрывает P без правки файла
if(process.env.ENERGIYA){const o=JSON.parse(process.env.ENERGIYA);for(const k in o)P[k]=typeof o[k]==='object'?{...P[k],...o[k]}:o[k]}
function trial(name,pitchDeg,secs,cmd){const sim=new Air3D();sim.start({seed:1,scale:1,control:'watch'});sim.ground=[];
 const pl=sim.planes[0];sim.planes=[pl];const a=pitchDeg*Math.PI/180;pl.p=[0,1800,-2000];pl.q=qLook([0,Math.sin(a),Math.cos(a)]);pl.speed=P.cruise;pl.av=[0,0,0];
 const v0=pl.speed,h0=pl.p[1];let minV=1e9;
 for(let i=0;i<secs*60;i++){const c={pitch:0,roll:0,yaw:0,throttle:null,...cmd};
  // держим заданный тангаж: чистая доводка носа без крена
  if(cmd.hold!==false){const f=qrot(pl.q,FWD),err=a-Math.asin(Math.max(-1,Math.min(1,f[1])));c.pitch=Math.max(-1,Math.min(1,err*6))}
  sim.fly(pl,c,1/60);minV=Math.min(minV,pl.speed)}
 const r={name,kmh0:Math.round(v0*3.6),kmh1:Math.round(pl.speed*3.6),dKmh:Math.round((pl.speed-v0)*3.6),dH:Math.round(pl.p[1]-h0),minKmh:Math.round(minV*3.6)};
 console.log(`${name.padEnd(34)} ${r.kmh0}→${r.kmh1} км/ч (${r.dKmh>=0?'+':''}${r.dKmh}), высота ${r.dH>=0?'+':''}${r.dH} м, минимум ${r.minKmh}`);return r}
const out=[trial('горизонт, крейсер, 10 с',0,10,{}),trial('пике 30°, крейсер, 5 с',-30,5,{}),trial('горка 30°, крейсер, 5 с',30,5,{}),
 trial('горка 60°, форсаж, 6 с',60,6,{throttle:'boost'}),trial('рывок на себя 2 с (полная ручка)',0,2,{pitch:1,hold:false}),
 trial('вираж с тормозом 3 с',0,3,{pitch:1,throttle:'brake',hold:false})];
if(process.argv.includes('--json'))console.log(JSON.stringify(out));
