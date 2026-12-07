// Громкости звуков событий боя — одна таблица на игру и на замер (tools/zvuk-zamer.mjs импортирует её же).
// Роли по навыку zvuk: тихие (интерфейс) < обычные (очередь, моё попадание) < важные (по мне, ракета, клин) < громкие (взрывы).
// DO — как было до 05.12 (с общим запасом ×0,5) — только для замера «до/после».
export const SOB={
 vBoy:['confirm',.5],
 ochered:['gunshot',.8],popal:['hitLight',.75],poMne:['hitHeavy',.9],raketa:['missile',.8],zakhvat:['locked',.55],trevoga:['warning',.85],
 zaklin:['metalClang',.9],zadanie:['achievement',.8],greetsya:['fireCrackle',.5],
 sbil:['explosion',1],sbilAsa:['powerup',.9],sbitMenya:['explosionBig',1],vzryvRyadom:['explosion',.9],vzryvDaleko:['explosionDistant',.45],
 zritelVzryv:['explosion',.9],zritelRaketa:['missile',.7],zritelPopal:['hitLight',.6],zritelOchered:['gunshot',.45]};
export const DO={vBoy:.25,ochered:.09,popal:.175,poMne:.225,raketa:.275,zakhvat:.2,trevoga:.25,sbil:.35,sbilAsa:.35,sbitMenya:.4,vzryvRyadom:.3,vzryvDaleko:.2,zritelVzryv:.225,zritelRaketa:.175,zritelPopal:.1};
// шины музыки, гула и обдува (zvuk-boy.mjs) — подобраны замером: эффекты не тише музыки больше чем на 6 дБ
export const GROMK={muzyka:.38,polet:1.5,boy:1,motor:.12,veter:.18};
