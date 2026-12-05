// Замер звука арены по тем же рецептам, что играет браузер (muzyka.mjs, zvuk-tablica.mjs, plinkfx.render).
// Громкость эффекта — максимум RMS в окне 50 мс (то, что слышно в миг события), медиана по 4 дублям.
// Музыка — RMS всей петли; провал — минимум RMS в окне 50 мс по кругу петли (со швом) против медианы окон.
// node tools/zvuk-zamer.mjs  → таблица до/после и итоговые числа. Падает (код 1), если правило не выполнено.
import * as P from '../../vendor/zvuk-igry@v1.0.0/plinkfx/index.js';
import * as M from '../client/muzyka.mjs';
import {SOB,DO,GROMK} from '../client/zvuk-tablica.mjs';
const db=x=>20*Math.log10(Math.max(1e-9,x)),med=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
function okna(x,sr,w=.05,krug=false){const n=Math.round(w*sr),out=[];for(let i=0;i+(krug?0:n)<=x.length;i+=n>>1){let s=0;for(let k=0;k<n;k++){const v=x[(i+k)%x.length];s+=v*v}out.push(Math.sqrt(s/n))}return out}
const rmsAll=x=>{let s=0;for(const v of x)s+=v*v;return Math.sqrt(s/x.length)};
function effekt(imya,g){const v=[];for(let d=0;d<4;d++){const x=P.render(imya,{seed:d});v.push(Math.max(...okna(x,44100))*g)}return med(v)}
const stroki=[],posle=[],dol=[];
for(const [k,[imya,g]] of Object.entries(SOB)){const a=effekt(imya,g),b=DO[k]!=null?effekt(imya,DO[k]):null;posle.push(db(a));if(b!=null)dol.push(db(b));stroki.push(`${k.padEnd(13)} ${imya.padEnd(17)} до ${b!=null?db(b).toFixed(1).padStart(6):'   нет'}  после ${db(a).toFixed(1).padStart(6)} дБ`)}
const pol=M.sloyPolet(),boy=M.sloyBoy(),mix=pol[0].map((v,i)=>v*.65*GROMK.polet+boy[0][i]*GROMK.boy);
const mPol=db(rmsAll(pol[0].map(v=>v*GROMK.muzyka*GROMK.polet))),mBoy=db(rmsAll(mix.map(v=>v*GROMK.muzyka)));
const ok=okna(pol[0],M.SR,.05,true),prov=db(ok.reduce((a,v)=>Math.min(a,v),9))-db(med(ok));
const okB=okna(mix,M.SR,.05,true),provB=db(okB.reduce((a,v)=>Math.min(a,v),9))-db(med(okB));
const pik=mix.reduce((a,v)=>Math.max(a,Math.abs(v)),0)*GROMK.muzyka;
const motor=db(rmsAll(M.motor())*GROMK.motor*1.3);
console.log(stroki.join('\n'));
const mE=med(posle),mD=med(dol);
console.log(`\nмедиана эффектов: до ${mD.toFixed(1)} → после ${mE.toFixed(1)} дБ; разброс после ${(Math.max(...posle)-Math.min(...posle)).toFixed(1)} дБ`);
console.log(`музыка: полёт ${mPol.toFixed(1)} дБ, бой ${mBoy.toFixed(1)} дБ, пик ${db(pik).toFixed(1)} дБ; гул винта (форсаж) ${motor.toFixed(1)} дБ`);
console.log(`эффекты над музыкой боя: ${(mE-mBoy).toFixed(1)} дБ (правило: не ниже −6); провал музыки по кругу петли: полёт ${prov.toFixed(1)}, бой ${provB.toFixed(1)} дБ от медианы окон (правило: не глубже −12)`);
console.log(`длина петли ${(pol[0].length/M.SR).toFixed(3)} с`);
const plokho=mE-mBoy<-6||prov<-12||provB<-12;if(plokho){console.error('ПРАВИЛО НЕ ВЫПОЛНЕНО');process.exit(1)}
