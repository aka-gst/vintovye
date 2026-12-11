// Свод п.29: перезагрузка посреди вылета не теряет очки. Без браузера: подложный localStorage, вылет со сбитием, «перезагрузка» = новый sozdat().
// node tools/rekord-perezagruzka.mjs [файл vylet.mjs] — код 1, если после перезагрузки рекорд пуст.
import path from 'node:path';import {pathToFileURL} from 'node:url';
const mem={};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};
const f=path.resolve(process.argv[2]||new URL('../client/vylet.mjs',import.meta.url).pathname);
const {sozdat}=await import(pathToFileURL(f).href+'?t='+Date.now());
const ctx={slot:0,rankOf:()=>'МУХА',aceId:null,t:0};
const v=sozdat();v.sobytie({type:'spawn',plane:0},{...ctx,t:1});v.sobytie({type:'kill',by:0,plane:5},{...ctx,t:9});
const v2=sozdat();/* вкладку перезагрузили, гибели не было */
const ok=(v2.rekord?.o||0)>0;console.log(`очки вылета до перезагрузки ${v.tek?.o}, рекорд после ${v2.rekord?.o??'нет'} — ${ok?'ОК':'ПОТЕРЯНО'}`);
/* гибель после этого — рекорд не задвоен, «новый рекорд» в разборе всё равно отмечен */
v.sobytie({type:'kill',by:5,plane:0,reason:'gun'},{...ctx,t:12});const ok2=v.itog?.novyi===true&&sozdat().rekord.o===v.itog.o;console.log(`разбор: новый рекорд ${v.itog?.novyi}, рекорд ${sozdat().rekord.o} = очки ${v.itog?.o} — ${ok2?'ОК':'БЕДА'}`);
process.exit(ok&&ok2?0:1);
