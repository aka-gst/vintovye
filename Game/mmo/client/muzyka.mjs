// Музыка и гул боя — чистые функции «рецепт → сэмплы» (навык zvuk: один рецепт, два исполнителя).
// Браузер кладёт эти же сэмплы в AudioBuffer (zvuk-boy.mjs), прогон tools/zvuk-zamer.mjs меряет их же — копии нет.
//
// Музыка — вертикальные слои (M. Sweet, «Writing Interactive Music for Video Games», гл. о вертикальной
// переоркестровке): два слоя одной длины и одной гармонии, играют всегда вместе и с одного мига, меняется только
// громкость слоя «бой» — поэтому переходов, обрывов и склеек нет. 128 уд/мин, 8 тактов = 15 с, ре минор,
// i–VI–III–VII (Dm–B♭–F–C) — героический ход в духе Ace Combat. Петля бесшовная: хвост последней ноты
// дописывается в начало буфера.
// Гул винта — по Farnell, «Designing Sound», практикум про пропеллер: импульсы лопастей (частота прохода лопасти)
// поверх гармоник мотора и шум обдува; петля 1 с из целых герц — склейки не слышно, высота — playbackRate.
export const SR=44100,BPM=128,TAKTOV=8;
export const DOLYA=60/BPM,TAKT=DOLYA*4,DLINA=TAKT*TAKTOV;

const hz=m=>440*2**((m-69)/12);
// аккорды по два такта: корень (midi), терция, квинта
const AKKORDY=[[50,53,57],[46,50,53],[53,57,60],[48,52,55]];
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

function pustoy(sek){const n=Math.ceil(sek*SR);return[new Float32Array(n),new Float32Array(n)]}
// нота в стерео-буфер: f(t) — сэмпл, env(t) — огибающая, pan −1…1
function nota(buf,t0,dl,f,env,g,pan=0){const [L,R]=buf,i0=Math.floor(t0*SR),n=Math.floor(dl*SR),gl=g*Math.min(1,1-pan),gr=g*Math.min(1,1+pan);
 for(let i=0;i<n&&i0+i<L.length;i++){const t=i/SR,v=f(t)*env(t);L[i0+i]+=v*gl;R[i0+i]+=v*gr}}
const saw=(fr,t)=>2*((t*fr)%1)-1,tri=(fr,t)=>1-4*Math.abs(((t*fr)%1)-.5),sq=(fr,t)=>((t*fr)%1)<.5?1:-1;
const adsr=(a,r,dl)=>t=>t<a?t/a:t>dl-r?Math.max(0,(dl-t)/r):1;
// однополюсный ФНЧ по месту (сглаживает пилу в «тёплую» струну)
function fnch(x,fc){const k=1-Math.exp(-2*Math.PI*fc/SR);let y=0;for(let i=0;i<x.length;i++){y+=k*(x[i]-y);x[i]=y}return x}
function fvch(x,fc){const k=Math.exp(-2*Math.PI*fc/SR);let px=0,y=0;for(let i=0;i<x.length;i++){y=k*(y+x[i]-px);px=x[i];x[i]=y}return x}
// бесшовность: всё, что вылезло за DLINA, — в начало
function petlya([L,R]){const n=Math.round(DLINA*SR),oL=L.slice(0,n),oR=R.slice(0,n);for(let i=n;i<L.length;i++){oL[i-n]+=L[i];oR[i-n]+=R[i]}return[oL,oR]}

// слой «полёт»: подушка аккордов, мягкий бас по сильным долям, тихий хэт на слабых
export function sloyPolet(){const b=pustoy(DLINA+2),r=rng(7);
 AKKORDY.forEach((ak,k)=>{const t0=k*2*TAKT,dl=2*TAKT;
  for(const [j,m] of[ak[0]+12,ak[1]+12,ak[2]+12,ak[1]+24].entries())for(const d of[-.11,.11]){const fr=hz(m)*(1+d/100);
   nota(b,t0,dl+.6,t=>saw(fr,t),t=>Math.min(1,t/.35)*(t>dl?Math.max(0,1-(t-dl)/.6):1),.034,(j-1.5)*.35+d*2)}
  for(let d=0;d<8;d+=2)nota(b,t0+d*DOLYA,DOLYA*2.25,t=>tri(hz(ak[0]-12),t)+.4*tri(hz(ak[0]),t),t=>Math.min(1,t/.01)*Math.max(.35,Math.exp(-t/.9))*(t>DOLYA*2?Math.max(0,1-(t-DOLYA*2)/(DOLYA*.25)):1),.13,0)});
 fnch(b[0],1500);fnch(b[1],1500);
 for(let i=0;i<TAKTOV*4;i++){const t0=(i+.5)*DOLYA,n=Math.floor(.05*SR),x=new Float32Array(n).map((_,k)=>(r()*2-1)*Math.exp(-k/SR/.012));fvch(x,7000);
  const i0=Math.floor(t0*SR);for(let k=0;k<n;k++){b[0][i0+k]+=x[k]*.05;b[1][i0+k]+=x[k]*.035}}
 return petlya(b)}

// слой «бой»: бочка на каждую долю, малый на 2 и 4, бас шестнадцатыми, арпеджио, сбивка в 8-м такте
export function sloyBoy(){const b=pustoy(DLINA+2),r=rng(11);
 for(let d=0;d<TAKTOV*4;d++){const t0=d*DOLYA;
  nota(b,t0,.32,t=>Math.sin(2*Math.PI*(45*t+75*(1-Math.exp(-t/.04))*.04)),t=>Math.exp(-t/.11),.55,0);
  if(d%2===1){const n=Math.floor(.22*SR),i0=Math.floor(t0*SR),x=new Float32Array(n).map((_,k)=>(r()*2-1)*Math.exp(-k/SR/.06));fvch(x,900);
   for(let k=0;k<n;k++){const t=k/SR,v=x[k]*.32+Math.sin(2*Math.PI*190*t)*Math.exp(-t/.05)*.25;b[0][i0+k]+=v;b[1][i0+k]+=v}}}
 AKKORDY.forEach((ak,k)=>{const t0=k*2*TAKT;
  for(let s=0;s<32;s++){const m=ak[0]-12+(s%8===6?7:s%4===3?12:0),fr=hz(m);nota(b,t0+s*DOLYA/4,DOLYA/4,t=>saw(fr,t),adsr(.003,.04,DOLYA/4),.13,0)}
  const arp=[ak[0]+24,ak[1]+24,ak[2]+24,ak[1]+24,ak[0]+36,ak[2]+24,ak[1]+24,ak[2]+24];
  for(let s=0;s<32;s++){const fr=hz(arp[s%8]);nota(b,t0+s*DOLYA/4,DOLYA/4*.9,t=>sq(fr,t)*.6+tri(fr,t)*.4,adsr(.004,.06,DOLYA/4*.9),.035,(s%2?.45:-.45))}});
 // сбивка томами в последнем такте — каждые 15 с слышно, что петля дышит, но шва нет
 for(let s=0;s<4;s++){const t0=7*TAKT+2*DOLYA+s*DOLYA/2,f0=[160,130,105,85][s];nota(b,t0,.3,t=>Math.sin(2*Math.PI*f0*t*(1-t*.6)),t=>Math.exp(-t/.12),.3,(s-1.5)*.3)}
 fnch(b[0],5200);fnch(b[1],5200);
 return petlya(b)}

// гул винта: 1 с, всё на целых герцах — петля сходится сама. Основной тон мотора 40 Гц, проход лопасти 120 Гц.
export function motor(){const n=SR,x=new Float32Array(n),r=rng(3);let sh=0;
 for(let i=0;i<n;i++){const t=i/SR;let v=0;for(let h=1;h<=10;h++)v+=Math.sin(2*Math.PI*40*h*t+h*1.7)/h**1.25;
  const lop=Math.pow(Math.max(0,Math.cos(2*Math.PI*120*t)),9);sh+=.18*((r()*2-1)-sh);
  x[i]=v*.32*(.75+.5*lop)+lop*.45+sh*.5}
 return fnch(x,1400)}
// шум обдува (громкость по скорости — в zvuk-boy): 2 с розоватого шума, края сведены крестом
export function veter(){const n=2*SR,x=new Float32Array(n),r=rng(5);let a=0,b=0;for(let i=0;i<n;i++){const w=r()*2-1;a=.97*a+.03*w;b=.8*b+.2*w;x[i]=a*2.2+b*.35}
 const f=Math.floor(.2*SR);for(let i=0;i<f;i++){const k=i/f;x[i]=x[i]*k+x[n-f+i]*(1-k)}return x.slice(0,n-f)}
