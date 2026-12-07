// Задание вылета — у каждой жизни своя цель с ценой (Ace Combat: условия S-ранга и медали за способ, а не за счёт;
// Schell «The Art of Game Design», линза целей: цель ясная, короткая, разная от раза к разу и требует решения).
// Каждое задание толкает в одну из механик арены: бреющий у скал, бой без ракет, короткие очереди, дуэль с асом,
// склад, двойное сбитие. Выполнил — +150 очков в ранг вылета и отметка в коллекции (6 заданий, хранит браузер).
// Чистый модуль: его же гоняет прогон tools/zadanie-boty.mjs (рецепт один, исполнителя два).
export const BONUS=150;
export const ZADANIYA=[
 {id:'nizko',kratko:'НА БРЕЮЩЕМ',tekst:'сбей муху ниже 100 м над землёй — у скал и крыш'},
 {id:'bezraket',kratko:'БЕЗ РАКЕТ',tekst:'сбей пушкой, не пустив ни одной ракеты за вылет — ракеты береги'},
 {id:'kholod',kratko:'ХОЛОДНЫМ СТВОЛОМ',tekst:'сбей пушкой, пока шкала нагрева зелёная (ниже 40%) — только короткие очереди'},
 {id:'dubl',kratko:'ДУБЛЬ',tekst:'сбей двух за 15 с'},
 {id:'as',kratko:'ЗА АСОМ',tekst:'попади по асу ★ три раза'},
 {id:'sklad',kratko:'СО СКЛАДА',tekst:'пролети склад (жёлтый луч) и сбей кого-нибудь за 20 с после'}];
const KLYUCH='muha-arena-zadaniya-v1';
export const kollekciya=()=>{try{const v=JSON.parse(localStorage.getItem(KLYUCH));return Array.isArray(v)?v.filter(x=>ZADANIYA.some(z=>z.id===x)):[]}catch{return[]}};
const zapisat=id=>{try{const k=kollekciya();if(!k.includes(id)){k.push(id);localStorage.setItem(KLYUCH,JSON.stringify(k))}}catch{}};

// выбрать задание: сперва невыполненные из коллекции, не повторяя прошлое; rnd — для прогона
/* asEst=false — аса в небе нет (пауза 40 с после ухода или сбития): «ЗА АСОМ» не выдавать, иначе задание невыполнимо (приёмка 07.12) */
export function vybrat(proshloe,sdelano=kollekciya(),rnd=Math.random,asEst=true){const mozhno=ZADANIYA.filter(z=>asEst||z.id!=='as');let a=mozhno.filter(z=>!sdelano.includes(z.id)&&z.id!==proshloe);if(!a.length)a=mozhno.filter(z=>z.id!==proshloe);return{...a[Math.floor(rnd()*a.length)],ok:false,schet:0,t:[]}}

// событие сервера → true, если задание выполнено этим событием.
// c: {slot, t, aceId, vysotaNad(p) — высота точки над рельефом, nagrev — нагрев моего ствола 0…1}
export function proverit(z,e,c){if(!z||z.ok)return false;const moe=e.by===c.slot&&e.plane>=4&&e.type==='kill';
 if(z.id==='as'&&e.type==='hit'&&e.by===c.slot&&e.plane===c.aceId)z.schet++;
 if(z.id==='bezraket'&&e.type==='missile'&&e.plane===c.slot&&!z.proval){z.isp=z.proval=true;z.novyiProval=true}
 if(z.id==='sklad'&&e.type==='sklad'&&e.plane===c.slot)z.skladT=c.t;
 if(moe){if(z.id==='nizko'&&e.p&&c.vysotaNad(e.p)<100)z.ok=true;
  else if(z.id==='bezraket'&&e.reason==='gun'&&!z.isp)z.ok=true;
  else if(z.id==='kholod'&&e.reason==='gun'&&c.nagrev<.4)z.ok=true;
  else if(z.id==='dubl'){z.t=[...z.t.filter(x=>c.t-x<=15),c.t];if(z.t.length>=2)z.ok=true}
  else if(z.id==='sklad'&&z.skladT!=null&&c.t-z.skladT<=20)z.ok=true}
 if(z.id==='as'&&z.schet>=3)z.ok=true;
 if(z.ok&&c.zapomnit!==false)zapisat(z.id);return z.ok}
