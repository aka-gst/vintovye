(function(root){'use strict';
const seq=(prefix,count,pad=2)=>Array.from({length:count},(_,i)=>`${prefix}${String(i).padStart(pad,'0')}.png`);
const CAT={
  version:21,
  vfx:{
    smoke:{kind:'sequence',fps:22,frames:seq('assets/vfx/kenney-smoke/blackSmoke',25)},
    flash:{kind:'sequence',fps:30,frames:seq('assets/vfx/kenney-flash/flash',9)},
    explosion:{kind:'sheet',src:'assets/vfx/explosion-sheet/explosion-56.png',frameW:300,frameH:300,cols:8,rows:7,frames:56,fps:32}
  },
  classicPlaneAnimation:{
    friendly:{
      fly:['assets/animated/classic-player/Fly_0_Speed_20.png','assets/animated/classic-player/Fly_1.png','assets/animated/classic-player/Fly_2.png'],
      shoot:['assets/animated/classic-player/Shoot_0_Speed_20.png','assets/animated/classic-player/Shoot_1.png','assets/animated/classic-player/Shoot_2.png']
    },
    enemy:{
      fly:['assets/animated/classic-enemy/Fly_0_Speed_20.png','assets/animated/classic-enemy/Fly_1.png','assets/animated/classic-enemy/Fly_2.png'],
      shoot:['assets/animated/classic-enemy/Shoot_0_Speed_20.png','assets/animated/classic-enemy/Shoot_1.png','assets/animated/classic-enemy/Shoot_2.png']
    }
  },
  classicBackdrop:{
    clouds:'assets/reference/classic-clouds.png',
    hills1:'assets/reference/classic-hills-1.png',
    hills2:'assets/reference/classic-hills-2.png',
    hills3:'assets/reference/classic-hills-3.png'
  },
  provenance:{
    kenneySmoke:'Kenney Smoke Particles — CC0 (license bundled in assets/vfx/KENNEY_SMOKE_LICENSE.txt)',
    kenneyParticles:'Kenney Particle Pack — CC0 (license bundled in assets/vfx/KENNEY_PARTICLE_LICENSE.txt)',
    suppliedArchive:'Other animation sheets and plane frames supplied by the project owner in Архив 2.zip.'
  }
};
const cache=new Map();
function image(src){if(cache.has(src))return cache.get(src);const im=new Image();im.decoding='async';im.src=src;cache.set(src,im);return im}
function preloadList(list){return list.map(image)}
function preload(){preloadList(CAT.vfx.smoke.frames);preloadList(CAT.vfx.flash.frames);image(CAT.vfx.explosion.src);for(const side of Object.values(CAT.classicPlaneAnimation)){preloadList(side.fly);preloadList(side.shoot)}for(const src of Object.values(CAT.classicBackdrop))image(src);return cache}
root.BiplanesAssets={CAT,image,preload,cache};
})(globalThis);
