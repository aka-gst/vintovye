// mozg-muhi — грибовидное тело мухи из коннектома как «голова» игрового бота.
// Схема PN→KC→MBON, числа синапсов и валентность MBON — MaleCNS v1.0 (HHMI Janelia FlyEM /
// Cambridge LMB / Google, CC BY 4.0), собрана в ~/dev/_games/muha (brain/konnektom/mb.mjs) → src/mb-circuit.json.
// Вычисление MBFly — побайтно по логике muha web/muha/mb-fly.mjs@f52dea6 (схема по 20fly8, dtecx, MIT).
// Ручное: «нос» (каналы → PN), верхние 10% KC (замена APL), ошибка предсказания (TD).
//
// Голова (Golova) — общий интерфейс для любой игры:
//   const g = new MozgMuhi.Golova(skhema, {kanaly: 41, zerno: 1});
//   const i = g.vybrat([[каналы варианта 0], [каналы варианта 1], ...]);  // «нюхает» каждый вариант
//   g.nagrada(r, konec);  // награда с прошлого выбора; konec — конец эпизода (гибель, конец боя)
// Каналы варианта — номера «запахов» предсказанного после-состояния (признак × уровень).
// Учится только KC→MBON дофаминовым TD(0); learn:false — наивная муха; eps:1 — случайный игрок.
// Работает классическим скриптом (globalThis.MozgMuhi) и в node (require).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MozgMuhi = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  // схема из JSON {pn:{0:[ids],1:[ids]}, pnEdges:{id:[kc,w,...]}, nKC, kcSide, kOff, tgt, w0, c, nMBON}
  function fromData(d){const pnEdges=new Map();for(const [k,v] of Object.entries(d.pnEdges))pnEdges.set(+k,Int32Array.from(v));
    return {pn:{0:d.pn[0],1:d.pn[1]},pnEdges,nKC:d.nKC,kcSide:Uint8Array.from(d.kcSide),kOff:Uint32Array.from(d.kOff),tgt:Uint16Array.from(d.tgt),w0:Float32Array.from(d.w0),c:Float32Array.from(d.c),nMBON:d.nMBON,counts:d.counts}}
  const b64=typeof btoa==='function'?btoa:s=>Buffer.from(s,'binary').toString('base64'),unb64=typeof atob==='function'?atob:s=>Buffer.from(s,'base64').toString('binary');
  function wToB64(w){const u=new Uint8Array(w.buffer,w.byteOffset,w.byteLength);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return b64(s)}
  function wFromB64(b){const s=unb64(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Float32Array(u.buffer)}

  class MBFly{
    constructor(mb,{channels,lr=0.05,gamma=0.95,sparsity=0.10,seed=1,noseSeed=0}={}){
      this.mb=mb;this.lr=lr;this.gamma=gamma;this.sp=sparsity;this.R=rng(seed);this.w=mb.w0.slice();this.block=false;
      this.drive=new Float32Array(mb.nKC);this.act=new Float32Array(mb.nKC);
      const need=channels;if(need>mb.pn[0].length||need>mb.pn[1].length)throw new Error('нос: каналов больше, чем PN');
      this.nose=[0,1].map(s=>{const ix=mb.pn[s].slice(0,need);if(noseSeed){const R=rng(noseSeed+s);const all=mb.pn[s].slice();for(let i=all.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[all[i],all[j]]=[all[j],all[i]]}return all.slice(0,need)}return ix});
      let tot=0;for(let k=0;k<mb.nKC;k++)for(let e=mb.kOff[k];e<mb.kOff[k+1];e++)tot+=mb.w0[e];this.Z=tot/mb.nKC*mb.nKC*sparsity;
    }
    rewireNose(seed){const R=rng(seed);this.nose=this.nose.map(arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a})}
    shuffleLearned(seed){const R=rng(seed),w=this.w,mb=this.mb;
      const by=Array.from({length:mb.nMBON},()=>[]);for(let e=0;e<w.length;e++)by[mb.tgt[e]].push(e);
      for(const es of by){const vals=es.map(e=>w[e]);for(let i=vals.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[vals[i],vals[j]]=[vals[j],vals[i]]}es.forEach((e,q)=>w[e]=vals[q])}}
    code(chs,out=new Float32Array(this.mb.nKC)){
      const mb=this.mb,d=this.drive;d.fill(0);
      for(const ch of chs)for(const s of [0,1]){const ed=mb.pnEdges.get(this.nose[s][ch]);for(let q=0;q<ed.length;q+=2)d[ed[q]]+=ed[q+1]}
      out.fill(0);
      if(!this.side)this.side=[0,1].map(s=>{const ix=[];for(let k=0;k<mb.nKC;k++)if(mb.kcSide[k]===s)ix.push(k);return Uint32Array.from(ix)});
      if(!this.vbuf)this.vbuf=new Float64Array(mb.nKC);
      for(const s of [0,1]){const ix=this.side[s],buf=this.vbuf;let n=0;for(let q=0;q<ix.length;q++){const v=d[ix[q]];if(v>0)buf[n++]=v}
        const K=Math.max(1,Math.floor(ix.length*this.sp));if(!n)continue;
        const asc=buf.subarray(0,n).sort(),at=i=>asc[n-1-i];
        const thr=at(Math.min(K,n)-1)*0.999,top=at(0),lo=n>Math.min(K,n-1)?at(Math.min(K,n-1)):0;
        for(let q=0;q<ix.length;q++){const k=ix[q];if(d[k]>=thr)out[k]=(d[k]-lo)/(top-lo+1e-9)}}
      return out;
    }
    value(a){const mb=this.mb,w=this.w;let v=0;for(let k=0;k<mb.nKC;k++){const x=a[k];if(!x)continue;for(let e=mb.kOff[k];e<mb.kOff[k+1];e++)v+=mb.c[mb.tgt[e]]*w[e]*x}return v/this.Z}
    learn(a,delta){if(this.block||!delta)return;const mb=this.mb,w=this.w;let nn=0;
      for(let k=0;k<mb.nKC;k++){const x=a[k];if(!x)continue;for(let e=mb.kOff[k];e<mb.kOff[k+1];e++)if(mb.c[mb.tgt[e]])nn+=x*x}
      if(!nn)return;const step=this.lr*delta*this.Z/nn;
      for(let k=0;k<mb.nKC;k++){const x=a[k];if(!x)continue;for(let e=mb.kOff[k];e<mb.kOff[k+1];e++){const cc=mb.c[mb.tgt[e]];if(!cc)continue;const nw=w[e]+step*x*cc;w[e]=nw>0?nw:0}}}
  }

  // Голова: выбор из вариантов по валентности + TD(0) между выборами.
  class Golova{
    constructor(skhema,{kanaly,zerno=1,lr=.05,gamma=.95,eps=.08,uchitsya=true,obnovleniy=0}={}){
      this.fly=new MBFly(skhema,{channels:kanaly,lr,gamma,seed:zerno});this.eps=eps;this.uchitsya=uchitsya;this.prev=null;this.obnovleniy=obnovleniy}
    vybrat(varianty){const fly=this.fly,codes=varianty.map(c=>fly.code(c)),vs=codes.map(a=>fly.value(a));let i;
      if(this.uchitsya&&fly.R()<this.eps)i=Math.floor(fly.R()*vs.length);
      else{let b=-Infinity,ix=[];vs.forEach((v,j)=>{if(v>b+1e-12){b=v;ix=[j]}else if(Math.abs(v-b)<=1e-12)ix.push(j)});i=ix[Math.floor(fly.R()*ix.length)]}
      if(this.uchitsya&&this.prev){fly.learn(this.prev.code,this.prev.r+fly.gamma*vs[i]-this.prev.v);this.obnovleniy++}
      this.prev={code:codes[i],v:vs[i],r:0};return i}
    nagrada(r,konec){if(!this.prev)return;this.prev.r+=r;if(konec){if(this.uchitsya){this.fly.learn(this.prev.code,this.prev.r-this.prev.v);this.obnovleniy++}this.prev=null}}
    sokhranit(){return wToB64(this.fly.w)}
    zagruzit(b){const w=wFromB64(b);if(w.length===this.fly.w.length)this.fly.w=w}
    // отрицательный контроль: выученное перемешано внутри каждого MBON — знание должно пропасть
    peremeshat(zerno){this.fly.shuffleLearned(zerno)}
  }
  // уровень признака: номер первой границы, которую x не превысил (0…edges.length)
  const uroven=(x,edges)=>{let i=0;while(i<edges.length&&x>=edges[i])i++;return i};

  let kesh=null;
  // node: схема из файла рядом; браузер — skhemaIzDannykh(await (await fetch(url)).json())
  function skhema(){if(kesh)return kesh;if(typeof require!=='function')throw new Error('в браузере: MozgMuhi.skhemaIzDannykh(json)');
    const fs=require('fs'),path=require('path');kesh=fromData(JSON.parse(fs.readFileSync(path.join(__dirname,'mb-circuit.json'),'utf8')).circuit);return kesh}
  function skhemaIzDannykh(json){kesh=fromData(json.circuit||json);return kesh}
  return {MBFly,Golova,fromData,wToB64,wFromB64,rng,uroven,skhema,skhemaIzDannykh,versiya:'1.0.0'};
});
